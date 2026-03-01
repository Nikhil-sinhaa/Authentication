import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/**
 * isAuthenticated middleware
 *
 * - Reads JWT from HttpOnly cookie (process.env.COOKIE_NAME)
 * - Verifies signature and expiry
 * - Attaches req.user = { id, name, email, isVerified } for downstream use
 */
const isAuthenticated = async (req, res, next) => {
    try {
        const cookieName = process.env.COOKIE_NAME || 'auth_token';
        const token = req.cookies?.[cookieName];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required. Please log in.',
            });
        }

        // Throws JsonWebTokenError / TokenExpiredError on failure → caught by errorHandler
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findById(decoded.id).select('name email isVerified');

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User no longer exists. Please sign up again.',
            });
        }

        if (!user.isVerified) {
            return res.status(403).json({
                success: false,
                message: 'Account not verified. Please complete email verification.',
            });
        }

        req.user = { id: user._id, name: user.name, email: user.email };
        next();
    } catch (error) {
        next(error);
    }
};

export default isAuthenticated;
