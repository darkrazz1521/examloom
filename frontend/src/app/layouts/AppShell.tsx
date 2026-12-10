import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Upload, Home, Sparkles } from 'lucide-react';
import { AmbientBackdrop } from '../../components/ui/AmbientBackdrop';
import { panelSpring } from '../../lib/motionPresets';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const location = useLocation();

  const navItems = [
    { label: 'Dashboard', mobileLabel: 'Home', path: '/', icon: Home },
    { label: 'Upload Studio', mobileLabel: 'Upload', path: '/upload', icon: Upload },
  ];

  return (
    <div className="relative min-h-screen flex flex-col bg-[#FDF7F9] text-[#1F1722] overflow-x-hidden">
      <AmbientBackdrop />

      {/* Sticky Frosted Glass Navbar */}
      <header className="sticky top-0 z-40 glass-header no-print">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-16 py-2 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group min-w-0 shrink">
            <motion.div
              whileHover={{ scale: 1.05, rotate: -2 }}
              whileTap={{ scale: 0.96 }}
              transition={panelSpring}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-linear-to-br from-[#C24178] to-[#D96596] flex items-center justify-center text-white shadow-[0_6px_18px_rgba(194,65,120,0.28)] shrink-0"
            >
              <BookOpen className="w-5 h-5" />
            </motion.div>
            <div className="min-w-0">
              <span className="font-bold text-sm sm:text-lg text-[#1F1722] tracking-tight flex items-center gap-1.5 whitespace-nowrap">
                <span className="truncate">ExamLoom</span>
                <span className="hidden sm:inline-flex text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[#FCEBF2] text-[#C24178] border border-[#F4A9C7]/70 shrink-0">
                  Studio
                </span>
              </span>
              <p className="hidden sm:block text-xs text-[#7E6E82] truncate">
                Smart MCQ Exam Engine &amp; Diagnostic Reports
              </p>
            </div>
          </Link>

          {/* Navigation Links with Sliding Liquid Pill */}
          <nav className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`relative inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 min-h-10 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'text-[#A83264]'
                      : 'text-[#524455] hover:text-[#1F1722] hover:bg-white/60'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={panelSpring}
                      className="absolute inset-0 rounded-xl bg-[#FCEBF2]/95 border border-[#F4A9C7]/80 shadow-[0_2px_12px_rgba(194,65,120,0.12)] -z-10"
                    />
                  )}
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="sm:hidden">{item.mobileLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}

            <Link
              to="/upload"
              className="ml-1 hidden md:inline-flex items-center gap-1.5 px-4 min-h-10 rounded-xl text-sm font-semibold bg-[#C24178] text-white hover:bg-[#A83264] transition-all shadow-[0_6px_18px_rgba(194,65,120,0.22)] hover:-translate-y-0.5 active:scale-[0.98] whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              New Exam
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="relative z-10 bg-white/55 backdrop-blur-lg border-t border-rose-200/45 py-5 text-center text-xs text-[#7E6E82] no-print">
        <div className="max-w-7xl mx-auto px-4">
          ExamLoom • Automated MCQ Exam Engine with 4-Tier Answer Detection
        </div>
      </footer>
    </div>
  );
};
