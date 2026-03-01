/**
 * Centralized Error Handler Middleware
 *
 * - Handles operational errors (validation, cast, duplicate key, JWT)
 * - Hides stack traces in production
 * - Returns consistent JSON error shape: { success, message, [errors] }
 */

const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal Server Error';
    let errors = null;

    // ─── Mongoose Validation Error ────────────────────────────────────────────
    if (err.name === 'ValidationError') {
        statusCode = 422;
        message = 'Validation failed';
        errors = Object.values(err.errors).map((e) => ({
            field: e.path,
            message: e.message,
        }));
    }

    // ─── Mongoose Cast Error (bad ObjectId) ───────────────────────────────────
    if (err.name === 'CastError') {
        statusCode = 400;
        message = `Invalid value for field: ${err.path}`;
    }

    // ─── Mongoose Duplicate Key ───────────────────────────────────────────────
    if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyValue)[0];
        message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
    }

    // ─── JWT Errors ───────────────────────────────────────────────────────────
    if (err.name === 'JsonWebTokenError') {
        statusCode = 401;
        message = 'Invalid authentication token';
    }
    if (err.name === 'TokenExpiredError') {
        statusCode = 401;
        message = 'Authentication token has expired. Please log in again.';
    }

    // ─── express-validator errors (array) ─────────────────────────────────────
    if (err.array && typeof err.array === 'function') {
        statusCode = 422;
        message = 'Validation failed';
        errors = err.array().map((e) => ({ field: e.path, message: e.msg }));
    }

    const responseBody = {
        success: false,
        message,
        ...(errors && { errors }),
    };

    // Expose stack trace only in development
    if (process.env.NODE_ENV === 'development') {
        responseBody.stack = err.stack;
    }

    res.status(statusCode).json(responseBody);
};

export default errorHandler;
