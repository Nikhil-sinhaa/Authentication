import axios from 'axios';

/**
 * Axios instance pre-configured for the auth API.
 *
 * - baseURL points to /api (proxied to :5000 in dev via vite.config.js)
 * - withCredentials: true sends HttpOnly cookies on every request
 * - Interceptor converts non-2xx responses to throw { message } errors
 */
const api = axios.create({
    baseURL: '/api',
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' },
    timeout: 15000,
});

// Response interceptor – normalize error messages
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const message =
            error.response?.data?.message ||
            error.response?.data?.errors?.[0]?.message ||
            error.message ||
            'Something went wrong. Please try again.';
        return Promise.reject(new Error(message));
    }
);

export default api;
