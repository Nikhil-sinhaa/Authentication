import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const StatCard = ({ label, value, icon }) => (
    <div className="glass-card p-5 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-brand-500/15 text-brand-400">{icon}</div>
        <div>
            <p className="text-xs text-slate-500 uppercase tracking-wide">{label}</p>
            <p className="text-white font-semibold mt-0.5">{value}</p>
        </div>
    </div>
);

export default function Dashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        toast.success('Logged out successfully');
        navigate('/login');
    };

    // Avatar initials
    const initials = user?.name
        ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
        : '?';

    const memberSince = user?.createdAt
        ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
        : '—';

    return (
        <div className="min-h-dvh bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-4 py-8">
            <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-brand-600/10 blur-[150px] rounded-full pointer-events-none" />

            <div className="relative max-w-2xl mx-auto animate-fade-in">
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 flex items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                        </div>
                        <span className="font-bold text-white text-lg">Auth System</span>
                    </div>
                    <button
                        id="logout-button"
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:text-white
                       bg-white/5 hover:bg-white/10 border border-white/10 transition-all duration-200"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        Logout
                    </button>
                </div>

                {/* Welcome card */}
                <div className="glass-card p-8 mb-6">
                    <div className="flex items-center gap-5">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-600 to-violet-600 flex items-center justify-center text-2xl font-bold text-white shadow-lg flex-shrink-0">
                            {initials}
                        </div>
                        <div>
                            <p className="text-slate-400 text-sm">Welcome back 👋</p>
                            <h1 className="text-2xl font-bold text-white mt-0.5">{user?.name}</h1>
                            <p className="text-brand-400 text-sm mt-1">{user?.email}</p>
                        </div>
                    </div>
                </div>

                {/* Stat cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                    <StatCard
                        label="Account Status"
                        value="Verified ✓"
                        icon={
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <polyline points="20 6 9 17 4 12" />
                            </svg>
                        }
                    />
                    <StatCard
                        label="MFA"
                        value="Enabled 🛡️"
                        icon={
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            </svg>
                        }
                    />
                    <StatCard
                        label="Member Since"
                        value={memberSince}
                        icon={
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
                            </svg>
                        }
                    />
                </div>

                {/* Security badges */}
                <div className="glass-card p-6">
                    <h2 className="text-sm font-semibold text-slate-300 mb-4">Security Profile</h2>
                    <div className="space-y-3">
                        {[
                            { label: 'Password', detail: 'Hashed with bcrypt (12 rounds)', ok: true },
                            { label: 'Session', detail: 'JWT in HttpOnly secure cookie', ok: true },
                            { label: 'Login MFA', detail: 'Email OTP required on every sign-in', ok: true },
                            { label: 'Brute Force', detail: 'Account locks after 5 failed attempts', ok: true },
                            { label: 'Rate Limiting', detail: 'Login & OTP endpoints rate-limited', ok: true },
                        ].map(({ label, detail, ok }) => (
                            <div key={label} className="flex items-center gap-3">
                                <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${ok ? 'bg-emerald-500/20' : 'bg-red-500/20'}`}>
                                    <svg xmlns="http://www.w3.org/2000/svg" className={`w-3 h-3 ${ok ? 'text-emerald-400' : 'text-red-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <span className="text-sm font-medium text-white">{label}</span>
                                    <span className="text-slate-500 text-sm"> — {detail}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
