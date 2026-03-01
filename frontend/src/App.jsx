import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Signup from './pages/Signup';
import VerifySignupOtp from './pages/VerifySignupOtp';
import Login from './pages/Login';
import VerifyLoginOtp from './pages/VerifyLoginOtp';
import Dashboard from './pages/Dashboard';
import ForgotPassword from './pages/ForgotPassword';
import VerifyForgotPasswordOtp from './pages/VerifyForgotPasswordOtp';
import ResetPassword from './pages/ResetPassword';

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                {/* Toast notifications */}
                <Toaster
                    position="top-right"
                    toastOptions={{
                        duration: 4000,
                        style: {
                            background: '#1e293b',
                            color: '#f1f5f9',
                            border: '1px solid rgba(255,255,255,0.08)',
                            borderRadius: '12px',
                            fontSize: '14px',
                        },
                        success: { iconTheme: { primary: '#8b5cf6', secondary: '#ffffff' } },
                        error: { iconTheme: { primary: '#ef4444', secondary: '#ffffff' } },
                    }}
                />

                <Routes>
                    {/* Public routes */}
                    <Route path="/signup" element={<Signup />} />
                    <Route path="/verify-signup-otp" element={<VerifySignupOtp />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/verify-login-otp" element={<VerifyLoginOtp />} />

                    {/* Forgot password routes */}
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/verify-forgot-otp" element={<VerifyForgotPasswordOtp />} />
                    <Route path="/reset-password" element={<ResetPassword />} />

                    {/* Protected routes */}
                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute>
                                <Dashboard />
                            </ProtectedRoute>
                        }
                    />

                    {/* Default */}
                    <Route path="*" element={<Navigate to="/login" replace />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
