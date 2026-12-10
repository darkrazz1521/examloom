import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Sparkles,
  Upload,
  CheckCircle2,
  Clock,
  BarChart3,
  Shuffle,
  ShieldCheck,
  FileText,
  Check,
  Award,
} from 'lucide-react';
import { PublicNavbar } from './PublicNavbar';
import { AmbientBackdrop } from '../../components/ui/AmbientBackdrop';
import { InstallAppBanner } from '../../components/pwa/InstallAppBanner';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAuthStore } from '../../stores/useAuthStore';
import {
  heroFloatAnimation,
  panelSpring,
  scrollRevealVariants,
  staggerContainerVariants,
  staggerItemVariants,
  tapSpring,
} from '../../lib/motionPresets';

const DEMO_OPTIONS = [
  { key: 'A', label: 'TCP/UDP Transport Layer' },
  { key: 'B', label: 'PyMuPDF + 4-Tier Key Engine', isCorrect: true },
  { key: 'C', label: 'Static Spreadsheet Only' },
  { key: 'D', label: 'Manual Copy-Paste Entry' },
];

export const HomePage: React.FC = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [selectedDemoOpt, setSelectedDemoOpt] = useState<string>('B');

  const steps = [
    {
      num: '01',
      title: 'Upload PDF, CSV, or DOCX',
      desc: 'Drop native PDF booklets, Word docs, or CSV spreadsheets up to 20 MB with instant validation.',
      icon: Upload,
    },
    {
      num: '02',
      title: 'Auto-Detect Keys & Set Timer',
      desc: 'Our 4-tier detector extracts inline or trailing keys while you configure marks, shuffles, and duration.',
      icon: ShieldCheck,
    },
    {
      num: '03',
      title: 'Take Timed Test & View Report',
      desc: 'Run drift-free timed sessions with live auto-save, then review radial scores and side-by-side diffs.',
      icon: BarChart3,
    },
  ];

  const features = [
    {
      title: '4-Tier Answer Detection',
      desc: 'Parses inline markers, option symbols, and trailing answer key sections automatically without leaking answers into options.',
      icon: CheckCircle2,
      bg: 'bg-[#FFF1E6]',
      iconColor: 'text-[#FF6B00]',
    },
    {
      title: 'Drift-Free Synced Timer',
      desc: 'Server-offset clock synchronization keeps every second exact across refreshes and auto-submits cleanly at 00:00.',
      icon: Clock,
      bg: 'bg-[#DCFCE7]',
      iconColor: 'text-[#16A34A]',
    },
    {
      title: 'Shuffled Options & Negative Marks',
      desc: 'Randomize question order and A–D options per attempt while grading accurately against canonical answer keys.',
      icon: Shuffle,
      bg: 'bg-[#FFF1E6]',
      iconColor: 'text-[#EA580C]',
    },
    {
      title: 'Diagnostic Scorecards & Exports',
      desc: 'Inspect per-question time spent, filter Wrong/Correct/Skipped items, print PDF scorecards, or export raw CSVs.',
      icon: FileText,
      bg: 'bg-[#FEF3C7]',
      iconColor: 'text-[#D97706]',
    },
  ];

  return (
    <div id="top" className="relative min-h-screen flex flex-col bg-[#FFFBF7] text-[#1C1917] overflow-x-hidden">
      <AmbientBackdrop />
      <PublicNavbar />

      <main className="relative z-10 flex-1">
        {/* Custom PWA Install Prompt */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <InstallAppBanner />
        </div>

        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <motion.div
              variants={staggerContainerVariants}
              initial="hidden"
              animate="visible"
              className="lg:col-span-7 space-y-6"
            >
              <motion.div variants={staggerItemVariants}>
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF1E6] border border-[#FDBA74]/70 text-xs font-bold text-[#EA580C] shadow-xs">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                  ExamLoom • Smart MCQ Engine &amp; Diagnostic Reports
                </span>
              </motion.div>

              <motion.h1
                variants={staggerItemVariants}
                className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] text-[#1C1917]"
              >
                Turn Any Study Doc Into{' '}
                <span className="bg-linear-to-r from-[#FF7A18] to-[#F95A00] bg-clip-text text-transparent">
                  Timed MCQ Exams
                </span>
              </motion.h1>

              <motion.p
                variants={staggerItemVariants}
                className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-xl"
              >
                Upload PDF booklets, Word papers, or CSV spreadsheets. ExamLoom detects answer
                keys across 4 tiers, runs drift-free timed tests, and builds rich diagnostic reports.
              </motion.p>

              <motion.div
                variants={staggerItemVariants}
                className="flex flex-wrap items-center gap-3 pt-2"
              >
                <Link to={isAuthenticated ? '/dashboard' : '/signup'}>
                  <Button
                    variant="primary"
                    size="lg"
                    className="rounded-full px-7 min-h-12 text-base gap-2"
                  >
                    {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>

                {!isAuthenticated && (
                  <Link to="/login">
                    <Button
                      variant="outline"
                      size="lg"
                      className="rounded-full px-7 min-h-12 text-base"
                    >
                      Sign In
                    </Button>
                  </Link>
                )}
              </motion.div>

              <motion.div
                variants={staggerItemVariants}
                className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs sm:text-sm font-medium text-[#78716C]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                  PDF, CSV &amp; DOCX Ready
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                  Cloud Synced History
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                  Instant Scorecard Exports
                </span>
              </motion.div>
            </motion.div>

            {/* Right Interactive Floating Live MCQ Preview Card */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={panelSpring}
              className="lg:col-span-5"
            >
              <motion.div
                animate={heroFloatAnimation}
                className="relative rounded-3xl bg-white border border-[#F3E6DC] p-5 sm:p-6 shadow-[0_22px_50px_rgba(249,115,22,0.14)]"
              >
                {/* Preview Card Top Strip */}
                <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-[#F3E6DC]">
                  <Badge variant="info" className="tabular-nums">
                    Live Preview • Q1 of 10
                  </Badge>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFBF7] border border-[#F3E6DC] font-mono text-xs font-bold text-[#1C1917] tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#FF6B00]" />
                    29:45
                  </div>
                </div>

                <p className="font-bold text-sm sm:text-base text-[#1C1917] mb-4 leading-snug">
                  Which pipeline automatically parses uploaded PDF, DOCX, and CSV booklets into timed tests?
                </p>

                <div className="space-y-2.5">
                  {DEMO_OPTIONS.map((opt) => {
                    const isSelected = selectedDemoOpt === opt.key;
                    const showCorrect = isSelected && opt.isCorrect;

                    return (
                      <motion.button
                        key={opt.key}
                        type="button"
                        whileTap={{ scale: 0.985 }}
                        transition={tapSpring}
                        onClick={() => setSelectedDemoOpt(opt.key)}
                        className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left text-xs sm:text-sm transition-all cursor-pointer ${
                          showCorrect
                            ? 'bg-[#DCFCE7]/75 border-[#16A34A] text-[#14532D] font-semibold'
                            : isSelected
                            ? 'bg-[#FFF1E6] border-[#FF6B00] text-[#1C1917] font-semibold'
                            : 'bg-[#FFFBF7] border-[#F3E6DC] text-[#57534E] hover:border-[#FDBA74]'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                            showCorrect
                              ? 'bg-[#16A34A] text-white'
                              : isSelected
                              ? 'bg-[#FF6B00] text-white'
                              : 'bg-white border border-[#F3E6DC] text-[#57534E]'
                          }`}
                        >
                          {isSelected ? <Check className="w-3.5 h-3.5 stroke-[2.75]" /> : opt.key}
                        </span>
                        <span className="flex-1">{opt.label}</span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Floating mini metric badge */}
                <div className="mt-5 pt-4 border-t border-[#F3E6DC] flex items-center justify-between text-xs text-[#78716C]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#16A34A]">
                    <Award className="w-4 h-4" />
                    Auto-Key Verified
                  </span>
                  <span>Click any option to preview</span>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* How It Works (3-Step Strip) */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <motion.div
            variants={scrollRevealVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="text-center max-w-2xl mx-auto mb-12"
          >
            <Badge variant="info" className="mb-3">
              How It Works
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-black text-[#1C1917] tracking-tight">
              From Study File to Diagnostic Scorecard in Minutes
            </h2>
          </motion.div>

          <motion.div
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  variants={staggerItemVariants}
                  whileHover={{ y: -4 }}
                  transition={panelSpring}
                  className="glass-panel rounded-3xl p-6 sm:p-7 relative overflow-hidden"
                >
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-[#FF7A18] to-[#F95A00] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(249,115,22,0.25)]">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-3xl font-black text-[#FDBA74]/65 tabular-nums">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="font-bold text-lg text-[#1C1917] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">
                    {step.desc}
                  </p>
                </motion.div>
              );
            })}
          </motion.div>
        </section>

        {/* Feature Highlights Bento Grid */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <motion.div
            variants={scrollRevealVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="text-center max-w-2xl mx-auto mb-12"
          >
            <Badge variant="info" className="mb-3">
              Engineered for Precision
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-black text-[#1C1917] tracking-tight">
              Built for Serious Exam Prep &amp; Educators
            </h2>
          </motion.div>

          <motion.div
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.title}
                  variants={staggerItemVariants}
                  whileHover={{ y: -3 }}
                  transition={panelSpring}
                  className="glass-panel rounded-3xl p-6 sm:p-8 flex items-start gap-4 sm:gap-5"
                >
                  <div
                    className={`w-12 h-12 rounded-2xl ${feat.bg} border border-[#F3E6DC] flex items-center justify-center shrink-0 ${feat.iconColor}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-[#1C1917] mb-1.5">
                      {feat.title}
                    </h3>
                    <p className="text-sm text-[#57534E] leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="relative z-10 bg-white border-t border-[#F3E6DC] py-6 text-center text-xs text-[#78716C]">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-semibold text-[#1C1917]">
            ExamLoom • Automated MCQ Exam Platform
          </span>
          <span>Sunset Edition • 4-Tier Answer Detection &amp; Cloud Sync</span>
        </div>
      </footer>
    </div>
  );
};
