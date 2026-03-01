import rateLimit from 'express-rate-limit';

/**
 * Returns a consistent "rate limit exceeded" response.
 */
const rateLimitHandler = (req, res) => {
    res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.',
    });
};

/**
 * loginLimiter – protects POST /auth/login
 * Max 10 attempts per 15 minutes per IP
 */
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: rateLimitHandler,
    message: 'Too many login attempts. Please wait 15 minutes before trying again.',
});

/**
 * otpLimiter – protects OTP submission and resend endpoints
 * Max 5 attempts per 15 minutes per IP
 */
export const otpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    handler: rateLimitHandler,
    message: 'Too many OTP requests. Please wait 15 minutes before trying again.',
});

/**
 * signupLimiter – protects POST /auth/signup
 * Max 10 registrations per hour per IP
 */
export const signupLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: rateLimitHandler,
});
