import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  BookOpen,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  FileQuestion,
  Loader2,
  BarChart3,
  Award,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent } from '../../components/ui/Card';
import { InstallAppBanner } from '../../components/pwa/InstallAppBanner';
import { ExamHistoryCard } from './ExamHistoryCard';
import { api } from '../../lib/apiClient';
import { useAuthStore } from '../../stores/useAuthStore';
import {
  staggerContainerVariants,
  staggerItemVariants,
  cardHoverLift,
  panelSpring,
} from '../../lib/motionPresets';
import type { Exam, AttemptSummaryItem } from '../../types/exam.types';

export const Dashboard: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const [exams, setExams] = useState<Exam[]>([]);
  const [attempts, setAttempts] = useState<AttemptSummaryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [examsRes, attemptsRes] = await Promise.allSettled([
        api.getExams(),
        api.getAttempts(),
      ]);
      if (examsRes.status === 'fulfilled') {
        setExams(examsRes.value);
      }
      if (attemptsRes.status === 'fulfilled') {
        setAttempts(attemptsRes.value);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDeleteExam = async (id: string) => {
    if (!confirm('Are you sure you want to delete this test bank?')) return;
    try {
      await api.deleteExam(id);
      setExams((prev) => prev.filter((e) => e.id !== id));
      setAttempts((prev) => prev.filter((a) => a.exam_id !== id));
    } catch (err) {
      console.error('Failed to delete exam:', err);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      <InstallAppBanner />

      {/* Warm Sunset Workspace Banner */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={panelSpring}
        className="relative rounded-3xl bg-linear-to-br from-white via-[#FFF7EF] to-[#FFF1E6] border border-[#F3E6DC] p-6 sm:p-10 shadow-[0_14px_40px_rgba(249,115,22,0.10)] overflow-hidden"
      >
        <div className="absolute -right-12 -bottom-12 w-72 h-72 rounded-full bg-[#FF8A33]/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-10 -top-10 w-64 h-64 rounded-full bg-[#FFD6AA]/25 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#FDBA74]/70 text-xs font-semibold mb-4 tracking-wide text-[#EA580C] shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
              {user ? `Welcome back, ${user.name}` : 'ExamLoom Workspace'}
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight text-[#1C1917]">
              Your Personal MCQ Exam Library
            </h1>

            <p className="mt-3 text-sm sm:text-base text-[#57534E] leading-relaxed max-w-xl">
              Upload PDF booklets, Word documents, or CSV sheets. Launch drift-free timed tests
              and review diagnostic scorecards synced to your account.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link to="/upload">
              <Button variant="primary" size="lg" className="rounded-full min-h-11 px-6 gap-2">
                <Upload className="w-4 h-4" />
                Upload New Exam
              </Button>
            </Link>

            <a
              href="/sample-templates/sample.csv"
              download="sample_mcq.csv"
              className="inline-flex items-center gap-1.5 px-5 min-h-11 rounded-full text-sm font-semibold text-[#EA580C] bg-white hover:bg-[#FFF1E6] border border-[#F3E6DC] transition-all shadow-xs"
            >
              Get Sample CSV
            </a>
          </div>
        </div>
      </motion.div>

      {/* Quick Capability Summary */}
      <motion.div
        variants={staggerContainerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-3 gap-5"
      >
        <motion.div
          variants={staggerItemVariants}
          whileHover={cardHoverLift}
          className="glass-panel rounded-2xl p-5"
        >
          <div className="w-10 h-10 rounded-xl bg-[#FFF1E6] border border-[#FDBA74]/60 flex items-center justify-center text-[#FF6B00] mb-3">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm sm:text-base text-[#1C1917] mb-1">
            4-Tier Key Detection
          </h3>
          <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
            Extracts inline markers, option symbols, and trailing keys, with interactive preview editing.
          </p>
        </motion.div>

        <motion.div
          variants={staggerItemVariants}
          whileHover={cardHoverLift}
          className="glass-panel rounded-2xl p-5"
        >
          <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] border border-emerald-200 flex items-center justify-center text-[#16A34A] mb-3">
            <Clock className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm sm:text-base text-[#1C1917] mb-1">
            Drift-Free Cloud Sync
          </h3>
          <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
            Server-synced timers, auto-saved selections, and per-question timing persisted across refreshes.
          </p>
        </motion.div>

        <motion.div
          variants={staggerItemVariants}
          whileHover={cardHoverLift}
          className="glass-panel rounded-2xl p-5"
        >
          <div className="w-10 h-10 rounded-xl bg-[#FFF1E6] border border-[#FDBA74]/60 flex items-center justify-center text-[#FF6B00] mb-3">
            <BookOpen className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm sm:text-base text-[#1C1917] mb-1">
            Granular Scorecards
          </h3>
          <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
            Animated radial score ring, accuracy stats, side-by-side option diffs, and PDF/CSV exports.
          </p>
        </motion.div>
      </motion.div>

      {/* Uploaded Tests Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#1C1917]">
              Your Exam Library
            </h2>
            <p className="text-xs text-[#78716C]">
              Manage uploaded question banks and launch timed test sessions
            </p>
          </div>

          <Link to="/upload">
            <Button variant="outline" size="md" className="rounded-full gap-1.5 min-h-10">
              <Upload className="w-3.5 h-3.5 text-[#FF6B00]" />
              Upload Document
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="py-16 text-center glass-panel rounded-2xl">
            <Loader2 className="w-8 h-8 animate-spin text-[#FF6B00] mx-auto mb-2" />
            <p className="text-xs text-[#78716C]">Loading your exam library...</p>
          </div>
        ) : exams.length === 0 ? (
          <div className="p-10 sm:p-12 text-center rounded-3xl glass-panel border-dashed border-[#FDBA74]">
            <FileQuestion className="w-12 h-12 text-[#FF6B00]/45 mx-auto mb-3" />
            <h3 className="font-bold text-base text-[#1C1917] mb-1">
              No Exams Uploaded Yet
            </h3>
            <p className="text-xs text-[#57534E] mb-6 max-w-sm mx-auto">
              Get started by uploading your first MCQ paper in PDF, CSV, or DOCX format.
            </p>
            <Link to="/upload">
              <Button variant="primary" size="md" className="rounded-full min-h-10 px-6">
                Upload Your First Exam
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
          </div>
        ) : (
          <motion.div
            variants={staggerContainerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <AnimatePresence mode="popLayout">
              {exams.map((exam) => (
                <ExamHistoryCard
                  key={exam.id}
                  exam={exam}
                  onDelete={handleDeleteExam}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Recent Attempts Section */}
      {attempts.length > 0 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-[#1C1917] flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#FF6B00]" />
              Recent Attempts
            </h2>
            <p className="text-xs text-[#78716C]">
              Reopen completed test reports and diagnostic breakdowns
            </p>
          </div>

          <motion.div
            variants={staggerContainerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-3"
          >
            {attempts.slice(0, 8).map((att) => {
              const submittedLabel = new Date(att.submitted_at).toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <motion.div
                  key={att.attempt_id}
                  variants={staggerItemVariants}
                  whileHover={cardHoverLift}
                >
                  <Card className="hover:border-[#FDBA74] transition-all">
                    <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1.5">
                        <h3 className="font-bold text-sm sm:text-base text-[#1C1917] truncate">
                          {att.exam_title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                          <Badge variant="info" className="gap-1 tabular-nums">
                            <Award className="w-3 h-3" />
                            {att.total_score} / {att.max_score}
                          </Badge>
                          <Badge variant="success" className="tabular-nums">
                            {att.accuracy_percentage}% Accuracy
                          </Badge>
                          <span className="text-[#57534E]">
                            {att.correct_count}C / {att.wrong_count}W / {att.unattempted_count}S
                          </span>
                          <span className="text-[#78716C]">• {submittedLabel}</span>
                        </div>
                      </div>

                      <Link to={`/attempts/${att.attempt_id}/report`} className="shrink-0">
                        <Button
                          variant="outline"
                          size="md"
                          className="w-full sm:w-auto rounded-full min-h-10 gap-1.5"
                        >
                          View Report
                          <ArrowRight className="w-3.5 h-3.5 text-[#FF6B00]" />
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      )}
    </div>
  );
};
