import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';

export default function VerifySignupOtp() {
    const location = useLocation();
    const navigate = useNavigate();
    const email = location.state?.email;

    const [otp, setOtp] = useState(Array(6).fill(''));
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const inputRefs = useRef([]);

    // Redirect if no email in state
    useEffect(() => {
        if (!email) navigate('/signup');
    }, [email, navigate]);

    // Countdown timer
    useEffect(() => {
        if (cooldown <= 0) return;
        const id = setInterval(() => setCooldown((c) => c - 1), 1000);
        return () => clearInterval(id);
    }, [cooldown]);

    const handleChange = (value, index) => {
        if (!/^\d?$/.test(value)) return; // digits only
        const next = [...otp];
        next[index] = value;
        setOtp(next);
        if (value && index < 5) inputRefs.current[index + 1]?.focus();
    };

    const handleKeyDown = (e, index) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handlePaste = (e) => {
        const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
        if (pasted.length === 6) {
            setOtp(pasted.split(''));
            inputRefs.current[5]?.focus();
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const code = otp.join('');
        if (code.length < 6) return toast.error('Please enter all 6 digits');

        setLoading(true);
        try {
            const res = await api.post('/auth/verify-signup-otp', { email, otp: code });
            toast.success(res.data.message);
            navigate('/login');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (cooldown > 0) return;
        setResending(true);
        try {
            const res = await api.post('/auth/resend-signup-otp', { email });
            toast.success(res.data.message);
            setCooldown(60);
            setOtp(Array(6).fill(''));
            inputRefs.current[0]?.focus();
        } catch (err) {
            const remaining = err.message.match(/(\d+) seconds/)?.[1];
            if (remaining) setCooldown(Number(remaining));
            toast.error(err.message);
        } finally {
            setResending(false);
        }
    };

    return (
        <div className="min-h-dvh flex items-center justify-center px-4 py-12 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-violet-600/20 blur-[120px] rounded-full pointer-events-none" />

            <div className="relative w-full max-w-md animate-slide-up">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-600 to-violet-600 shadow-lg shadow-brand-900/50 mb-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" />
                        </svg>
                    </div>
                    <h1 className="text-2xl font-bold text-white">Verify your email</h1>
                    <p className="text-slate-400 text-sm mt-1">
                        We sent a 6-digit code to{' '}
                        <span className="text-brand-400 font-medium">{email}</span>
                    </p>
                </div>

                <div className="glass-card p-8">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* OTP boxes */}
                        <div className="flex justify-center gap-3" onPaste={handlePaste}>
                            {otp.map((digit, i) => (
                                <input
                                    key={i}
                                    ref={(el) => (inputRefs.current[i] = el)}
                                    id={`otp-${i}`}
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={1}
                                    value={digit}
                                    onChange={(e) => handleChange(e.target.value, i)}
                                    onKeyDown={(e) => handleKeyDown(e, i)}
                                    className="otp-input"
                                    aria-label={`OTP digit ${i + 1}`}
                                    autoFocus={i === 0}
                                />
                            ))}
                        </div>

                        <button type="submit" disabled={loading} className="btn-primary">
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                                    Verifying…
                                </span>
                            ) : 'Verify Email'}
                        </button>
                    </form>

                    <div className="divider" />

                    <p className="text-center text-sm text-slate-400">
                        {"Didn't receive the code? "}
                        <button
                            onClick={handleResend}
                            disabled={resending || cooldown > 0}
                            className="text-brand-400 hover:text-brand-300 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {cooldown > 0 ? `Resend in ${cooldown}s` : resending ? 'Sending…' : 'Resend OTP'}
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
}
