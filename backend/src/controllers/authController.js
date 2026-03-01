import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
import User from '../models/User.js';
import transporter from '../config/email.js';
import {
    generateOtp,
    hashOtp,
    verifyOtp,
    checkOtpCooldown,
} from '../utils/otpUtils.js';
import {
    signupOtpTemplate,
    loginOtpTemplate,
    forgotPasswordOtpTemplate,
} from '../utils/emailTemplates.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Send OTP email using the appropriate template.
 * @param {string} type    - 'signup' | 'login'
 * @param {string} to      - Recipient email
 * @param {string} name    - Recipient name
 * @param {string} otp     - Plain OTP (never stored)
 */
const sendOtpEmail = async (type, to, name, otp) => {
    let template;
    if (type === 'signup') template = signupOtpTemplate(name, otp);
    else if (type === 'forgot') template = forgotPasswordOtpTemplate(name, otp);
    else template = loginOtpTemplate(name, otp);

    await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to,
        subject: template.subject,
        html: template.html,
    });
};

/**
 * Issue JWT and set it as an HttpOnly cookie on the response.
 * @param {object} res    - Express response object
 * @param {object} user   - Mongoose user document
 */
const issueJwt = (res, user) => {
    const token = jwt.sign(
        { id: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const isProduction = process.env.NODE_ENV === 'production';

    res.cookie(process.env.COOKIE_NAME || 'auth_token', token, {
        httpOnly: true,
        secure: isProduction,           // HTTPS only in production
        sameSite: isProduction ? 'strict' : 'lax', // lax allows cross-port on localhost
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
    });

    return token;
};

/**
 * Handle express-validator result – throws 422 if invalid.
 */
const validateRequest = (req) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        const err = new Error('Validation failed');
        err.statusCode = 422;
        err.array = errors.array.bind(errors); // attach for errorHandler
        throw err;
    }
};

// ─── Controllers ──────────────────────────────────────────────────────────────

/**
 * POST /api/auth/signup
 * Body: { name, email, password }
 */
export const signup = async (req, res, next) => {
    try {
        validateRequest(req);

        const { name, email, password } = req.body;

        // Check duplicate email
        const existing = await User.findOne({ email });
        if (existing) {
            return res.status(409).json({ success: false, message: 'Email already registered.' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Generate & hash OTP
        const otp = generateOtp();
        const hashedOtp = await hashOtp(otp);
        const otpExpires = new Date(
            Date.now() + (Number(process.env.OTP_EXPIRES_MINUTES) || 10) * 60 * 1000
        );

        // Create user (unverified)
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            otp: hashedOtp,
            otpExpires,
            otpType: 'signup',
            otpLastSentAt: new Date(),
            isVerified: false,
        });

        // Send OTP email
        await sendOtpEmail('signup', email, name, otp);

        return res.status(201).json({
            success: true,
            message: 'Account created. Please check your email for the verification OTP.',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/auth/verify-signup-otp
 * Body: { email, otp }
 */
export const verifySignupOtp = async (req, res, next) => {
    try {
        validateRequest(req);

        const { email, otp } = req.body;

        const user = await User.findOne({ email }).select(
            '+otp +otpExpires +otpType'
        );

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }

        if (user.isVerified) {
            return res
                .status(400)
                .json({ success: false, message: 'Account is already verified. Please log in.' });
        }

        if (user.otpType !== 'signup') {
            return res.status(400).json({ success: false, message: 'Invalid OTP type.' });
        }

        if (!user.otp || !user.otpExpires) {
            return res.status(400).json({ success: false, message: 'No OTP found. Please request a new one.' });
        }

        if (user.otpExpires < new Date()) {
            return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new one.' });
        }

        const isMatch = await verifyOtp(otp, user.otp);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Invalid OTP. Please try again.' });
        }

        // Mark verified and clear OTP fields
        user.isVerified = true;
        user.otp = undefined;
        user.otpExpires = undefined;
        user.otpType = undefined;
        user.otpLastSentAt = undefined;
        await user.save();

        return res.status(200).json({
            success: true,
            message: 'Email verified successfully. You can now log in.',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/auth/resend-signup-otp
 * Body: { email }
 */
export const resendSignupOtp = async (req, res, next) => {
    try {
        validateRequest(req);

        const { email } = req.body;

        const user = await User.findOne({ email }).select(
            '+otp +otpExpires +otpType +otpLastSentAt'
        );

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }

        if (user.isVerified) {
            return res.status(400).json({ success: false, message: 'Account is already verified.' });
        }

        // Check cooldown
        const { allowed, remainingSeconds } = checkOtpCooldown(user.otpLastSentAt);
        if (!allowed) {
            return res.status(429).json({
                success: false,
                message: `Please wait ${remainingSeconds} seconds before requesting another OTP.`,
                remainingSeconds,
            });
        }

        const otp = generateOtp();
        const hashedOtp = await hashOtp(otp);

        user.otp = hashedOtp;
        user.otpExpires = new Date(
            Date.now() + (Number(process.env.OTP_EXPIRES_MINUTES) || 10) * 60 * 1000
        );
        user.otpType = 'signup';
        user.otpLastSentAt = new Date();
        await user.save();

        await sendOtpEmail('signup', email, user.name, otp);

        return res.status(200).json({ success: true, message: 'New OTP sent to your email.' });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
export const login = async (req, res, next) => {
    try {
        validateRequest(req);

        const { email, password } = req.body;

        const user = await User.findOne({ email }).select(
            '+password +otp +otpExpires +otpType +otpLastSentAt +failedLoginAttempts +lockUntil'
        );

        // Generic message to prevent email enumeration
        const invalidMsg = 'Invalid email or password.';

        if (!user) {
            return res.status(401).json({ success: false, message: invalidMsg });
        }

        // Check account lock
        if (user.lockUntil && user.lockUntil > Date.now()) {
            const minutesLeft = Math.ceil((user.lockUntil - Date.now()) / 60000);
            return res.status(423).json({
                success: false,
                message: `Account locked due to too many failed attempts. Try again in ${minutesLeft} minute(s).`,
            });
        }

        // Verify password
        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
            await user.incrementFailedAttempts();
            const attemptsLeft =
                (Number(process.env.MAX_FAILED_ATTEMPTS) || 5) - user.failedLoginAttempts;
            return res.status(401).json({
                success: false,
                message:
                    attemptsLeft > 0
                        ? `${invalidMsg} ${attemptsLeft} attempt(s) remaining before account lock.`
                        : 'Account locked. Too many failed attempts.',
            });
        }

        // Check email verified
        if (!user.isVerified) {
            return res.status(403).json({
                success: false,
                message: 'Account not verified. Please verify your email first.',
            });
        }

        // Check OTP cooldown
        const { allowed, remainingSeconds } = checkOtpCooldown(user.otpLastSentAt);
        if (!allowed) {
            return res.status(429).json({
                success: false,
                message: `Login OTP already sent. Please wait ${remainingSeconds} seconds.`,
                remainingSeconds,
            });
        }

        // Reset failed attempts on successful password check
        if (user.failedLoginAttempts > 0) {
            user.failedLoginAttempts = 0;
            user.lockUntil = null;
        }

        // Generate login OTP
        const otp = generateOtp();
        const hashedOtp = await hashOtp(otp);

        user.otp = hashedOtp;
        user.otpExpires = new Date(
            Date.now() + (Number(process.env.OTP_EXPIRES_MINUTES) || 10) * 60 * 1000
        );
        user.otpType = 'login';
        user.otpLastSentAt = new Date();
        await user.save();

        await sendOtpEmail('login', email, user.name, otp);

        return res.status(200).json({
            success: true,
            message: 'Login OTP sent to your email. Please verify to complete sign-in.',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/auth/verify-login-otp
 * Body: { email, otp }
 */
export const verifyLoginOtp = async (req, res, next) => {
    try {
        validateRequest(req);

        const { email, otp } = req.body;

        const user = await User.findOne({ email }).select(
            '+otp +otpExpires +otpType'
        );

        if (!user || !user.isVerified) {
            return res.status(404).json({ success: false, message: 'User not found or not verified.' });
        }

        if (user.otpType !== 'login') {
            return res.status(400).json({ success: false, message: 'Invalid OTP type. Please log in again.' });
        }

        if (!user.otp || !user.otpExpires) {
            return res.status(400).json({ success: false, message: 'No login OTP found. Please log in again.' });
        }

        if (user.otpExpires < new Date()) {
            return res.status(400).json({ success: false, message: 'OTP has expired. Please log in again.' });
        }

        const isMatch = await verifyOtp(otp, user.otp);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Invalid OTP. Please try again.' });
        }

        // Clear OTP fields
        user.otp = undefined;
        user.otpExpires = undefined;
        user.otpType = undefined;
        user.otpLastSentAt = undefined;
        await user.save();

        // Issue JWT in HttpOnly cookie
        issueJwt(res, user);

        return res.status(200).json({
            success: true,
            message: 'Logged in successfully.',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/auth/logout
 * Clears the auth cookie.
 */
export const logout = (req, res) => {
    res.clearCookie(process.env.COOKIE_NAME || 'auth_token', {
        httpOnly: true,
        sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
        secure: process.env.NODE_ENV === 'production',
    });

    return res.status(200).json({ success: true, message: 'Logged out successfully.' });
};

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile.
 * Protected by isAuthenticated middleware.
 */
export const getMe = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id).select('name email isVerified createdAt');

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }

        return res.status(200).json({ success: true, user });
    } catch (error) {
        next(error);
    }
};

// ─── Forgot Password ──────────────────────────────────────────────────────────

/**
 * POST /api/auth/forgot-password
 * Body: { email }
 * Sends a reset OTP to the user's email.
 */
export const forgotPassword = async (req, res, next) => {
    try {
        validateRequest(req);

        const { email } = req.body;

        const user = await User.findOne({ email }).select('+otpLastSentAt');

        // Always respond the same way to prevent email enumeration
        if (!user || !user.isVerified) {
            return res.status(200).json({
                success: true,
                message: 'If that email is registered, a reset OTP has been sent.',
            });
        }

        // Cooldown check
        const { allowed, remainingSeconds } = checkOtpCooldown(user.otpLastSentAt);
        if (!allowed) {
            return res.status(429).json({
                success: false,
                message: `Please wait ${remainingSeconds} seconds before requesting another OTP.`,
                remainingSeconds,
            });
        }

        const otp = generateOtp();
        const hashedOtp = await hashOtp(otp);

        user.otp = hashedOtp;
        user.otpExpires = new Date(
            Date.now() + (Number(process.env.OTP_EXPIRES_MINUTES) || 10) * 60 * 1000
        );
        user.otpType = 'forgot';
        user.otpLastSentAt = new Date();
        await user.save();

        await sendOtpEmail('forgot', email, user.name, otp);

        return res.status(200).json({
            success: true,
            message: 'If that email is registered, a reset OTP has been sent.',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/auth/verify-forgot-otp
 * Body: { email, otp }
 * Verifies the reset OTP and returns a short-lived resetToken (JWT, 15min).
 */
export const verifyForgotPasswordOtp = async (req, res, next) => {
    try {
        validateRequest(req);

        const { email, otp } = req.body;

        const user = await User.findOne({ email }).select('+otp +otpExpires +otpType');

        if (!user || !user.isVerified) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }

        if (user.otpType !== 'forgot') {
            return res.status(400).json({ success: false, message: 'No password reset OTP found. Please request one.' });
        }

        if (!user.otp || !user.otpExpires) {
            return res.status(400).json({ success: false, message: 'No OTP found. Please request a new one.' });
        }

        if (user.otpExpires < new Date()) {
            return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new one.' });
        }

        const isMatch = await verifyOtp(otp, user.otp);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Invalid OTP. Please try again.' });
        }

        // Clear OTP fields
        user.otp = undefined;
        user.otpExpires = undefined;
        user.otpType = undefined;
        user.otpLastSentAt = undefined;
        await user.save();

        // Issue a short-lived reset token (15 min, purpose-bound)
        const resetToken = jwt.sign(
            { id: user._id, purpose: 'password-reset' },
            process.env.JWT_SECRET,
            { expiresIn: '15m' }
        );

        return res.status(200).json({
            success: true,
            message: 'OTP verified. You may now reset your password.',
            resetToken,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/auth/reset-password
 * Body: { resetToken, newPassword }
 * Validates the reset token then updates the user's password.
 */
export const resetPassword = async (req, res, next) => {
    try {
        validateRequest(req);

        const { resetToken, newPassword } = req.body;

        let decoded;
        try {
            decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
        } catch {
            return res.status(401).json({ success: false, message: 'Reset token is invalid or has expired. Please request a new OTP.' });
        }

        if (decoded.purpose !== 'password-reset') {
            return res.status(401).json({ success: false, message: 'Invalid reset token.' });
        }

        const user = await User.findById(decoded.id).select('+password');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }

        // Prevent reuse of same password
        const isSame = await bcrypt.compare(newPassword, user.password);
        if (isSame) {
            return res.status(400).json({ success: false, message: 'New password must be different from your current password.' });
        }

        user.password = await bcrypt.hash(newPassword, 12);
        // Reset any leftover lock state
        user.failedLoginAttempts = 0;
        user.lockUntil = null;
        await user.save();

        return res.status(200).json({
            success: true,
            message: 'Password reset successfully. You can now log in with your new password.',
        });
    } catch (error) {
        next(error);
    }
};
