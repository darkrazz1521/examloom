import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Upload,
  User,
  LogOut,
  Download,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { usePwaStore } from '../../stores/usePwaStore';
import { panelSpring } from '../../lib/motionPresets';

export const MobileBottomNav: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { deferredPrompt, isStandalone, promptInstall } = usePwaStore();
  const [profileOpen, setProfileOpen] = useState(false);

  // Never show during live distraction-free timed exam
  if (location.pathname.endsWith('/take')) return null;

  const isDashboardActive = location.pathname === '/dashboard';
  const isUploadActive = location.pathname === '/upload';

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate('/');
  };

  return (
    <>
      {/* Mobile Profile Bottom Sheet */}
      <AnimatePresence>
        {profileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setProfileOpen(false)}
            className="fixed inset-0 z-40 md:hidden bg-[#1C1917]/25 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={panelSpring}
              onClick={(e) => e.stopPropagation()}
              className="fixed bottom-20 left-3 right-3 rounded-3xl bg-white border border-[#F3E6DC] p-4 shadow-[0_20px_48px_rgba(28,25,23,0.18)] space-y-3"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F3E6DC]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#FFF1E6] text-[#EA580C] font-bold flex items-center justify-center uppercase shrink-0">
                    {user?.name?.charAt(0) || 'U'}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#1C1917] truncate">
                      {user?.name || 'Account'}
                    </div>
                    <div className="text-xs text-[#78716C] truncate">
                      {user?.email || ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  aria-label="Close profile drawer"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#78716C] hover:bg-[#FFF1E6] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {deferredPrompt && !isStandalone && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    void promptInstall();
                  }}
                  className="w-full flex items-center justify-center gap-2 min-h-11 rounded-2xl bg-[#FFF1E6] text-[#EA580C] border border-[#FDBA74]/70 text-sm font-semibold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Install App
                </button>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 min-h-11 rounded-2xl bg-[#FFE4E6] text-[#E11D48] text-sm font-semibold cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky Frosted-White Bottom Tab Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/92 backdrop-blur-xl border-t border-[#F3E6DC] shadow-[0_-6px_24px_rgba(249,115,22,0.08)] safe-area-bottom no-print"
      >
        <div className="grid grid-cols-3 h-16 px-2 items-center">
          {/* Dashboard Tab */}
          <Link
            to="/dashboard"
            onClick={() => setProfileOpen(false)}
            className={`relative flex flex-col items-center justify-center gap-0.5 min-h-12 rounded-2xl text-[11px] font-semibold transition-colors ${
              isDashboardActive && !profileOpen
                ? 'text-[#EA580C]'
                : 'text-[#57534E]'
            }`}
          >
            {isDashboardActive && !profileOpen && (
              <motion.span
                layoutId="mobile-bottom-pill"
                transition={panelSpring}
                className="absolute inset-x-2 inset-y-1 rounded-2xl bg-[#FFF1E6] border border-[#FDBA74]/60 -z-10"
              />
            )}
            <LayoutDashboard className="w-4.5 h-4.5" />
            <span>Dashboard</span>
          </Link>

          {/* Upload Tab */}
          <Link
            to="/upload"
            onClick={() => setProfileOpen(false)}
            className={`relative flex flex-col items-center justify-center gap-0.5 min-h-12 rounded-2xl text-[11px] font-semibold transition-colors ${
              isUploadActive && !profileOpen
                ? 'text-[#EA580C]'
                : 'text-[#57534E]'
            }`}
          >
            {isUploadActive && !profileOpen && (
              <motion.span
                layoutId="mobile-bottom-pill"
                transition={panelSpring}
                className="absolute inset-x-2 inset-y-1 rounded-2xl bg-[#FFF1E6] border border-[#FDBA74]/60 -z-10"
              />
            )}
            <Upload className="w-4.5 h-4.5" />
            <span>Upload</span>
          </Link>

          {/* Profile Tab */}
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className={`relative flex flex-col items-center justify-center gap-0.5 min-h-12 rounded-2xl text-[11px] font-semibold transition-colors cursor-pointer ${
              profileOpen ? 'text-[#EA580C]' : 'text-[#57534E]'
            }`}
          >
            {profileOpen && (
              <motion.span
                layoutId="mobile-bottom-pill"
                transition={panelSpring}
                className="absolute inset-x-2 inset-y-1 rounded-2xl bg-[#FFF1E6] border border-[#FDBA74]/60 -z-10"
              />
            )}
            <User className="w-4.5 h-4.5" />
            <span>Profile</span>
          </button>
        </div>
      </nav>
    </>
  );
};
