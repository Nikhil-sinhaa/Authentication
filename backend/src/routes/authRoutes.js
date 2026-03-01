import express from 'express';
import { body } from 'express-validator';
import {
    signup,
    verifySignupOtp,
    resendSignupOtp,
    login,
    verifyLoginOtp,
    logout,
    getMe,
    forgotPassword,
    verifyForgotPasswordOtp,
    resetPassword,
} from '../controllers/authController.js';
import isAuthenticated from '../middleware/isAuthenticated.js';
import { loginLimiter, otpLimiter, signupLimiter } from '../middleware/rateLimiter.js';
import asyncHandler from '../middleware/asyncHandler.js';

const router = express.Router();

// ─── Validation Rules ─────────────────────────────────────────────────────────

const signupValidation = [
    body('name')
        .trim()
        .isLength({ min: 2, max: 60 })
        .withMessage('Name must be between 2 and 60 characters'),
    body('email')
        .trim()
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address'),
    body('password')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters')
        .matches(/[A-Z]/)
        .withMessage('Password must contain at least one uppercase letter')
        .matches(/[0-9]/)
        .withMessage('Password must contain at least one number'),
];

const emailValidation = [
    body('email')
        .trim()
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address'),
];

const otpValidation = [
    ...emailValidation,
    body('otp')
        .trim()
        .isLength({ min: 6, max: 6 })
        .isNumeric()
        .withMessage('OTP must be a 6-digit number'),
];

const loginValidation = [
    ...emailValidation,
    body('password').notEmpty().withMessage('Password is required'),
];

// ─── Routes ───────────────────────────────────────────────────────────────────

// Signup
router.post('/signup', signupLimiter, signupValidation, asyncHandler(signup));

// Signup OTP verification
router.post('/verify-signup-otp', otpLimiter, otpValidation, asyncHandler(verifySignupOtp));

// Resend signup OTP
router.post('/resend-signup-otp', otpLimiter, emailValidation, asyncHandler(resendSignupOtp));

// Login (Step 1 of MFA)
router.post('/login', loginLimiter, loginValidation, asyncHandler(login));

// Verify login OTP (Step 2 of MFA – issues JWT cookie)
router.post('/verify-login-otp', otpLimiter, otpValidation, asyncHandler(verifyLoginOtp));

// Logout
router.post('/logout', asyncHandler(logout));

// Get authenticated user profile
router.get('/me', isAuthenticated, asyncHandler(getMe));

// ─── Forgot Password ──────────────────────────────────────────────────────────

// Step 1 – Request reset OTP
router.post('/forgot-password', otpLimiter, emailValidation, asyncHandler(forgotPassword));

// Step 2 – Verify reset OTP → get resetToken
router.post('/verify-forgot-otp', otpLimiter, otpValidation, asyncHandler(verifyForgotPasswordOtp));

// Step 3 – Submit new password with resetToken
router.post(
    '/reset-password',
    [
        body('resetToken').notEmpty().withMessage('Reset token is required'),
        body('newPassword')
            .isLength({ min: 8 })
            .withMessage('Password must be at least 8 characters')
            .matches(/[A-Z]/)
            .withMessage('Must contain an uppercase letter')
            .matches(/[0-9]/)
            .withMessage('Must contain a number'),
    ],
    asyncHandler(resetPassword)
);

export default router;
