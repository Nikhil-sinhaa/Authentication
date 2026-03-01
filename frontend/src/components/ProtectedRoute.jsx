import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * ProtectedRoute – renders children only if the user is authenticated.
 * Shows a loading spinner while the initial session check is in progress.
 * Redirects to /login otherwise.
 */
export default function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="min-h-dvh flex items-center justify-center bg-slate-950">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-10 h-10 rounded-full border-4 border-brand-500/30 border-t-brand-500 animate-spin" />
                    <p className="text-slate-500 text-sm">Checking session…</p>
                </div>
            </div>
        );
    }

    if (!user) return <Navigate to="/login" replace />;

    return children;
}
