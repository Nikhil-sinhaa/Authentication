import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../api/axios';

export default function ResetPassword() {
    const location = useLocation();
    const navigate = useNavigate();
    const resetToken = location.state?.resetToken;
    const email = location.state?.email;

    const [showPw, setShowPw] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const {
        register,
        handleSubmit,
        watch,
        formState: { errors, isSubmitting },
    } = useForm();

    // Redirect if accessed without a reset token
    if (!resetToken) {
        navigate('/forgot-password');
        return null;
    }

    const onSubmit = async ({ newPassword }) => {
        try {
            const res = await api.post('/auth/reset-password', { resetToken, newPassword });
            toast.success(res.data.message);
            navigate('/login');
        } catch (err) {
            toast.error(err.message);
            // If token expired, send back to start
            if (err.message.toLowerCase().includes('expired') || err.message.toLowerCase().includes('invalid')) {
                setTimeout(() => navigate('/forgot-password'), 2000);
            }
        }
    };

    const EyeToggle = ({ open, onToggle }) => (
        <button type="button" onClick={onToggle}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300 transition-colors"
            aria-label={open ? 'Hide' : 'Show'}>
            {open ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
                </svg>
            ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
            )}
        </button>
    );

    return (
        <div className="min-h-dvh flex items-center justify-center px-4 py-12 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-emerald-600/15 blur-[120px] rounded-full pointer-events-none" />

            <div className="relative w-full max-w-md animate-slide-up">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-lg shadow-emerald-900/40 mb-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
                        </svg>
                    </div>
                    <h1 className="text-2xl font-bold text-white">Set new password</h1>
                    <p className="text-slate-400 text-sm mt-1">
                        For <span className="text-emerald-400 font-medium">{email}</span>
                    </p>
                </div>

                <div className="glass-card p-8">
                    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
                        {/* New Password */}
                        <div>
                            <label htmlFor="newPassword" className="form-label">New Password</label>
                            <div className="relative">
                                <input
                                    id="newPassword"
                                    type={showPw ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    placeholder="Min 8 chars, 1 uppercase, 1 number"
                                    className="input-field pr-10"
                                    {...register('newPassword', {
                                        required: 'New password is required',
                                        minLength: { value: 8, message: 'At least 8 characters required' },
                                        validate: {
                                            hasUpper: (v) => /[A-Z]/.test(v) || 'Must contain an uppercase letter',
                                            hasNumber: (v) => /[0-9]/.test(v) || 'Must contain a number',
                                        },
                                    })}
                                />
                                <EyeToggle open={showPw} onToggle={() => setShowPw((p) => !p)} />
                            </div>
                            {errors.newPassword && <p className="mt-1.5 text-xs text-red-400">{errors.newPassword.message}</p>}
                        </div>

                        {/* Confirm Password */}
                        <div>
                            <label htmlFor="confirmPassword" className="form-label">Confirm Password</label>
                            <div className="relative">
                                <input
                                    id="confirmPassword"
                                    type={showConfirm ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    placeholder="Re-enter new password"
                                    className="input-field pr-10"
                                    {...register('confirmPassword', {
                                        required: 'Please confirm your password',
                                        validate: (v) => v === watch('newPassword') || 'Passwords do not match',
                                    })}
                                />
                                <EyeToggle open={showConfirm} onToggle={() => setShowConfirm((p) => !p)} />
                            </div>
                            {errors.confirmPassword && <p className="mt-1.5 text-xs text-red-400">{errors.confirmPassword.message}</p>}
                        </div>

                        {/* Reset token expiry notice */}
                        <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-amber-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
                            </svg>
                            <p className="text-xs text-amber-300">This reset link expires in 15 minutes</p>
                        </div>

                        <button type="submit" disabled={isSubmitting} className="btn-primary mt-2"
                            style={{ background: 'linear-gradient(to right, #10b981, #0d9488)' }}>
                            {isSubmitting ? (
                                <span className="flex items-center justify-center gap-2">
                                    <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                                    Resetting…
                                </span>
                            ) : 'Reset Password'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
