import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Upload,
  LayoutDashboard,
  Sparkles,
  LogOut,
  ChevronDown,
  Home,
} from 'lucide-react';
import { AmbientBackdrop } from '../../components/ui/AmbientBackdrop';
import { MobileBottomNav } from '../../components/pwa/MobileBottomNav';
import { useAuthStore } from '../../stores/useAuthStore';
import { panelSpring } from '../../lib/motionPresets';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/');
  };

  const navItems = [
    { label: 'Home', mobileLabel: 'Home', path: '/', icon: Home, hideOnMobile: true },
    { label: 'Dashboard', mobileLabel: 'Library', path: '/dashboard', icon: LayoutDashboard, hideOnMobile: false },
    { label: 'Upload Studio', mobileLabel: 'Upload', path: '/upload', icon: Upload, hideOnMobile: false },
  ];

  return (
    <div className="relative min-h-screen flex flex-col bg-[#FFFBF7] text-[#1C1917] overflow-x-hidden">
      <AmbientBackdrop />

      {/* Sticky Sunset Frosted Navbar */}
      <header className="sticky top-0 z-40 glass-header safe-area-top no-print">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 min-h-16 py-2 flex items-center justify-between gap-1.5 sm:gap-2">
          <Link to="/" className="flex items-center gap-1.5 sm:gap-3 group min-w-0 shrink-0">
            <motion.div
              whileHover={{ scale: 1.05, rotate: -2 }}
              whileTap={{ scale: 0.96 }}
              transition={panelSpring}
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-linear-to-br from-[#FF7A18] to-[#F95A00] flex items-center justify-center text-white shadow-[0_6px_18px_rgba(249,115,22,0.28)] shrink-0"
            >
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
            </motion.div>
            <div className="min-w-0">
              <span className="font-bold text-sm sm:text-lg text-[#1C1917] tracking-tight flex items-center gap-1.5 whitespace-nowrap">
                <span>ExamLoom</span>
                <span className="hidden sm:inline-flex text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[#FFF1E6] text-[#EA580C] border border-[#FDBA74]/70 shrink-0">
                  Studio
                </span>
              </span>
              <p className="hidden sm:block text-xs text-[#78716C] truncate">
                Smart MCQ Exam Engine &amp; Diagnostic Reports
              </p>
            </div>
          </Link>

          {/* Navigation Links + User Profile */}
          <nav className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`relative ${item.hideOnMobile ? 'hidden md:inline-flex' : 'inline-flex'} items-center gap-1 sm:gap-2 px-2 sm:px-3.5 min-h-10 rounded-full text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'text-[#EA580C]'
                      : 'text-[#57534E] hover:text-[#1C1917] hover:bg-[#FFF1E6]/60'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={panelSpring}
                      className="absolute inset-0 rounded-full bg-[#FFF1E6] border border-[#FDBA74]/80 shadow-[0_2px_10px_rgba(249,115,22,0.12)] -z-10"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="sm:hidden">{item.mobileLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}

            <Link
              to="/upload"
              className="ml-1 hidden lg:inline-flex items-center gap-1.5 px-4 min-h-10 rounded-full text-sm font-semibold bg-linear-to-r from-[#FF7A18] to-[#F95A00] text-white hover:opacity-95 transition-all shadow-[0_6px_18px_rgba(249,115,22,0.24)] hover:-translate-y-0.5 active:scale-[0.98] whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              New Exam
            </Link>

            {user && (
              <div className="relative ml-0.5 sm:ml-1" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-1.5 sm:px-3 min-h-10 rounded-full bg-white border border-[#F3E6DC] hover:border-[#FDBA74] text-xs font-semibold text-[#1C1917] transition-colors cursor-pointer"
                  aria-label="Account menu"
                >
                  <span className="w-6 h-6 rounded-full bg-[#FFF1E6] text-[#EA580C] font-bold flex items-center justify-center uppercase shrink-0">
                    {user.name.charAt(0)}
                  </span>
                  <span className="hidden md:inline max-w-[96px] truncate">
                    {user.name}
                  </span>
                  <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-[#78716C]" />
                </button>

                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={panelSpring}
                      className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-[#F3E6DC] shadow-[0_18px_40px_rgba(28,25,23,0.14)] p-2 z-50"
                    >
                      <div className="px-3 py-2 border-b border-[#F3E6DC] mb-1">
                        <div className="text-xs font-bold text-[#1C1917] truncate">
                          {user.name}
                        </div>
                        <div className="text-[11px] text-[#78716C] truncate">
                          {user.email}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 min-h-9 rounded-xl text-xs font-semibold text-[#E11D48] hover:bg-[#FFE4E6] transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Logout
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:py-8 md:pb-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="relative z-10 bg-white border-t border-[#F3E6DC] pt-5 pb-24 md:pb-5 text-center text-xs text-[#78716C] no-print">
        <div className="max-w-7xl mx-auto px-4">
          ExamLoom • Sunset Orange Edition • 4-Tier Answer Detection
        </div>
      </footer>

      {/* Native Mobile Bottom Navigation Bar */}
      <MobileBottomNav />
    </div>
  );
};
