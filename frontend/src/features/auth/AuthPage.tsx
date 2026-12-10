import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Lock, Mail, User, AlertCircle, ArrowRight, Sparkles } from 'lucide-react';
import { PublicNavbar } from '../home/PublicNavbar';
import { AmbientBackdrop } from '../../components/ui/AmbientBackdrop';
import { Button } from '../../components/ui/Button';
import { api } from '../../lib/apiClient';
import { useAuthStore } from '../../stores/useAuthStore';
import { panelSpring } from '../../lib/motionPresets';

interface AuthPageProps {
  initialMode: 'login' | 'signup';
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth, isAuthenticated } = useAuthStore();

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const redirectTo = (location.state as { from?: { pathname: string } } | null)?.from?.pathname || '/dashboard';

  const switchMode = (nextMode: 'login' | 'signup') => {
    setMode(nextMode);
    setError(null);
    navigate(nextMode === 'login' ? '/login' : '/signup');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'signup') {
      if (name.trim().length < 2) {
        setError('Name must be at least 2 characters long.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      const res =
        mode === 'signup'
          ? await api.signup({ name: name.trim(), email: trimmedEmail, password })
          : await api.login({ email: trimmedEmail, password });

      setAuth(res.access_token, res.user);
      navigate(redirectTo, { replace: true });
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      setError(
        typeof detail === 'string'
          ? detail
          : 'Authentication failed. Please check your details and try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#FFFBF7] text-[#1C1917] overflow-x-hidden">
      <AmbientBackdrop />
      <PublicNavbar />

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={panelSpring}
          className="w-full max-w-md rounded-3xl bg-white border border-[#F3E6DC] p-6 sm:p-8 shadow-[0_20px_50px_rgba(249,115,22,0.12)]"
        >
          {/* Mode Toggle Segmented Pill */}
          <div className="grid grid-cols-2 gap-1 p-1.5 rounded-2xl bg-[#FFF1E6] border border-[#F3E6DC] mb-6">
            {(['login', 'signup'] as const).map((tab) => {
              const active = mode === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => switchMode(tab)}
                  className={`relative min-h-10 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer z-10 ${
                    active ? 'text-[#EA580C]' : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={panelSpring}
                      className="absolute inset-0 rounded-xl bg-white border border-[#F3E6DC] shadow-[0_2px_10px_rgba(249,115,22,0.14)] -z-10"
                    />
                  )}
                  {tab === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <div className="mb-6">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFF1E6] text-[#EA580C] text-[11px] font-bold mb-2">
                  <Sparkles className="w-3 h-3" />
                  ExamLoom Cloud Account
                </div>
                <h1 className="text-2xl font-black text-[#1C1917] tracking-tight">
                  {mode === 'login' ? 'Welcome back' : 'Start your free workspace'}
                </h1>
                <p className="text-xs sm:text-sm text-[#57534E] mt-1">
                  {mode === 'login'
                    ? 'Sign in to access your uploaded question banks and reports.'
                    : 'Create an account to save exams, timers, and analytics in the cloud.'}
                </p>
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-5 p-3.5 rounded-2xl bg-[#FFE4E6] border border-rose-200 text-[#E11D48] text-xs font-semibold flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-semibold text-[#1C1917]"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-name"
                        type="text"
                        required
                        autoComplete="name"
                        placeholder="Alex Sharma"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full pl-10 pr-4 min-h-11 rounded-xl border border-[#F3E6DC] bg-[#FFFBF7] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDBA74] focus:border-[#FF6B00] transition-colors"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold text-[#1C1917]"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 min-h-11 rounded-xl border border-[#F3E6DC] bg-[#FFFBF7] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDBA74] focus:border-[#FF6B00] transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-semibold text-[#1C1917]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      placeholder={mode === 'signup' ? 'Minimum 6 characters' : 'Enter password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-11 min-h-11 rounded-xl border border-[#F3E6DC] bg-[#FFFBF7] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDBA74] focus:border-[#FF6B00] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#78716C] hover:text-[#1C1917] hover:bg-[#FFF1E6] cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  isLoading={isLoading}
                  className="w-full rounded-full min-h-11 mt-2 gap-2"
                >
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>

              <p className="mt-5 text-center text-xs text-[#78716C]">
                {mode === 'login' ? (
                  <>
                    New to ExamLoom?{' '}
                    <Link
                      to="/signup"
                      className="font-bold text-[#EA580C] hover:underline"
                    >
                      Create an account
                    </Link>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <Link
                      to="/login"
                      className="font-bold text-[#EA580C] hover:underline"
                    >
                      Sign in
                    </Link>
                  </>
                )}
              </p>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </main>
    </div>
  );
};
