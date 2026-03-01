/**
 * asyncHandler - wraps async route handlers so that any rejected
 * promise or thrown error is forwarded to Express's next() error handler
 * instead of crashing the server.
 *
 * Usage:
 *   router.post('/route', asyncHandler(async (req, res) => { ... }));
 *
 * @param {Function} fn - Async Express route handler
 * @returns {Function} Express middleware
 */
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;
