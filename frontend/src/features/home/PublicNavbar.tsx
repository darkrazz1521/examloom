import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, ChevronDown, LayoutDashboard, LogOut, User } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { panelSpring } from '../../lib/motionPresets';

export const PublicNavbar: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuthStore();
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

  return (
    <header className="sticky top-0 z-40 glass-header safe-area-top">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-16 py-2 flex items-center justify-between gap-2">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group min-w-0 shrink">
          <motion.div
            whileHover={{ scale: 1.05, rotate: -2 }}
            whileTap={{ scale: 0.96 }}
            transition={panelSpring}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-linear-to-br from-[#FF7A18] to-[#F95A00] flex items-center justify-center text-white shadow-[0_6px_18px_rgba(249,115,22,0.28)] shrink-0"
          >
            <BookOpen className="w-5 h-5" />
          </motion.div>
          <span className="font-bold text-base sm:text-lg text-[#1C1917] tracking-tight truncate">
            ExamLoom
          </span>
        </Link>

        {/* Center Section Links (tablet/desktop) */}
        <nav className="hidden md:flex items-center gap-1">
          <a
            href="/#top"
            className="px-3.5 py-2 rounded-full text-sm font-semibold text-[#57534E] hover:text-[#1C1917] hover:bg-[#FFF1E6]/70 transition-colors"
          >
            Home
          </a>
          <a
            href="/#features"
            className="px-3.5 py-2 rounded-full text-sm font-semibold text-[#57534E] hover:text-[#1C1917] hover:bg-[#FFF1E6]/70 transition-colors"
          >
            Features
          </a>
          <a
            href="/#how-it-works"
            className="px-3.5 py-2 rounded-full text-sm font-semibold text-[#57534E] hover:text-[#1C1917] hover:bg-[#FFF1E6]/70 transition-colors"
          >
            How It Works
          </a>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {isAuthenticated && user ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-3 sm:px-4 min-h-10 rounded-full text-xs sm:text-sm font-semibold bg-linear-to-r from-[#FF7A18] to-[#F95A00] text-white shadow-[0_6px_18px_rgba(249,115,22,0.25)] hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Dashboard
              </Link>

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-2.5 min-h-10 rounded-full bg-white border border-[#F3E6DC] hover:border-[#FDBA74] text-xs font-semibold text-[#1C1917] transition-colors cursor-pointer"
                  aria-label="User profile menu"
                >
                  <span className="w-6 h-6 rounded-full bg-[#FFF1E6] text-[#EA580C] font-bold flex items-center justify-center uppercase">
                    {user.name.charAt(0)}
                  </span>
                  <span className="hidden sm:inline max-w-[100px] truncate">
                    {user.name}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#78716C]" />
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
                      <Link
                        to="/dashboard"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 px-3 min-h-9 rounded-xl text-xs font-semibold text-[#57534E] hover:text-[#1C1917] hover:bg-[#FFF1E6] transition-colors"
                      >
                        <User className="w-3.5 h-3.5 text-[#FF6B00]" />
                        Exam Library
                      </Link>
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
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center px-3 sm:px-4 min-h-10 rounded-full text-xs sm:text-sm font-semibold text-[#57534E] hover:text-[#1C1917] bg-white border border-[#F3E6DC] hover:border-[#FDBA74] transition-colors whitespace-nowrap"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center px-3.5 sm:px-5 min-h-10 rounded-full text-xs sm:text-sm font-semibold bg-linear-to-r from-[#FF7A18] to-[#F95A00] text-white shadow-[0_6px_18px_rgba(249,115,22,0.28)] hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
