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
import { ExamHistoryCard } from './ExamHistoryCard';
import { api } from '../../lib/apiClient';
import {
  staggerContainerVariants,
  staggerItemVariants,
  cardHoverLift,
  panelSpring,
} from '../../lib/motionPresets';
import type { Exam, AttemptSummaryItem } from '../../types/exam.types';

export const Dashboard: React.FC = () => {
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
    <div className="space-y-10 pb-16">
      {/* Apple Liquid Glass Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={panelSpring}
        className="relative rounded-3xl bg-linear-to-br from-white/85 via-[#FCEBF2]/80 to-[#F9DCE9]/75 backdrop-blur-2xl border border-white/90 p-6 sm:p-12 shadow-[0_16px_48px_rgba(194,65,120,0.10)] overflow-hidden"
      >
        <div className="absolute -right-12 -bottom-12 w-72 h-72 rounded-full bg-[#F4B6CE]/35 blur-3xl pointer-events-none" />
        <div className="absolute -left-10 -top-10 w-64 h-64 rounded-full bg-[#FDE0D6]/40 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 backdrop-blur-md border border-[#F4A9C7]/60 text-xs font-semibold mb-4 tracking-wide text-[#A83264] shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#C24178]" />
            ExamLoom • 4-Tier Document Ingestion &amp; Auto-Grading
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-[#1F1722]">
            Convert Any Study Document Into Timed Exams
          </h1>

          <p className="mt-4 text-sm sm:text-base text-[#524455] leading-relaxed max-w-xl">
            Upload PDF booklets, Word documents, or CSV spreadsheets. Our 4-tier
            detection engine automatically extracts embedded answer keys and generates
            interactive tests with granular diagnostic reports.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/upload">
              <Button variant="primary" size="lg" className="min-h-11 gap-2">
                <Upload className="w-4 h-4" />
                Upload New Document
              </Button>
            </Link>

            <a
              href="/sample-templates/sample.csv"
              download="sample_mcq.csv"
              className="inline-flex items-center gap-1.5 px-4 min-h-11 rounded-xl text-sm font-semibold text-[#A83264] bg-white/70 hover:bg-white/95 border border-rose-200/70 backdrop-blur-md transition-all shadow-xs"
            >
              Get Sample File
            </a>
          </div>
        </div>
      </motion.div>

      {/* Feature Highlights Grid */}
      <motion.div
        variants={staggerContainerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <motion.div
          variants={staggerItemVariants}
          whileHover={cardHoverLift}
          className="glass-panel rounded-2xl p-6"
        >
          <div className="w-11 h-11 rounded-xl bg-[#FCEBF2] border border-[#F4A9C7]/60 flex items-center justify-center text-[#C24178] mb-4">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#1F1722] mb-1.5">
            4-Tier Answer Detection
          </h3>
          <p className="text-xs sm:text-sm text-[#524455] leading-relaxed">
            Detects inline markers, marked options (asterisks/tags), and trailing answer keys,
            with missing-key fallback preview.
          </p>
        </motion.div>

        <motion.div
          variants={staggerItemVariants}
          whileHover={cardHoverLift}
          className="glass-panel rounded-2xl p-6"
        >
          <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] border border-emerald-200/80 flex items-center justify-center text-[#0F9D6B] mb-4">
            <Clock className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#1F1722] mb-1.5">
            Server-Synced Timer
          </h3>
          <p className="text-xs sm:text-sm text-[#524455] leading-relaxed">
            Drift-free server clock calculation with auto-submit on timeout, auto-saving every choice to prevent loss.
          </p>
        </motion.div>

        <motion.div
          variants={staggerItemVariants}
          whileHover={cardHoverLift}
          className="glass-panel rounded-2xl p-6"
        >
          <div className="w-11 h-11 rounded-xl bg-[#FCEBF2] border border-[#F4A9C7]/60 flex items-center justify-center text-[#C24178] mb-4">
            <BookOpen className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-[#1F1722] mb-1.5">
            Diagnostic Analytics
          </h3>
          <p className="text-xs sm:text-sm text-[#524455] leading-relaxed">
            Question-by-question Right vs. Wrong review diffs, radial score ring, accuracy calculations, and CSV export.
          </p>
        </motion.div>
      </motion.div>

      {/* Uploaded Tests Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#1F1722]">
              Your Exam Library
            </h2>
            <p className="text-xs text-[#7E6E82]">
              Manage uploaded question banks and launch timed test sessions
            </p>
          </div>

          <Link to="/upload">
            <Button variant="outline" size="md" className="gap-1.5 min-h-10">
              <Upload className="w-3.5 h-3.5 text-[#C24178]" />
              Upload Document
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="py-16 text-center glass-panel rounded-2xl">
            <Loader2 className="w-8 h-8 animate-spin text-[#C24178] mx-auto mb-2" />
            <p className="text-xs text-[#7E6E82]">Loading your exam library...</p>
          </div>
        ) : exams.length === 0 ? (
          <div className="p-10 sm:p-12 text-center rounded-3xl glass-panel border-dashed border-rose-300/70">
            <FileQuestion className="w-12 h-12 text-[#C24178]/40 mx-auto mb-3" />
            <h3 className="font-bold text-base text-[#1F1722] mb-1">
              No Exams Uploaded Yet
            </h3>
            <p className="text-xs text-[#524455] mb-6 max-w-sm mx-auto">
              Get started by uploading your first MCQ paper in PDF, CSV, or DOCX format.
            </p>
            <Link to="/upload">
              <Button variant="primary" size="md" className="min-h-10">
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
            <h2 className="text-xl font-bold text-[#1F1722] flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#C24178]" />
              Recent Attempts
            </h2>
            <p className="text-xs text-[#7E6E82]">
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
                  <Card className="hover:border-[#F4A9C7]/90 transition-all">
                    <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1.5">
                        <h3 className="font-bold text-sm sm:text-base text-[#1F1722] truncate">
                          {att.exam_title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#524455]">
                          <Badge variant="info" className="gap-1 tabular-nums">
                            <Award className="w-3 h-3" />
                            {att.total_score} / {att.max_score}
                          </Badge>
                          <Badge variant="success" className="tabular-nums">
                            {att.accuracy_percentage}% Accuracy
                          </Badge>
                          <span className="text-[#524455]">
                            {att.correct_count}C / {att.wrong_count}W / {att.unattempted_count}S
                          </span>
                          <span className="text-[#7E6E82]">• {submittedLabel}</span>
                        </div>
                      </div>

                      <Link to={`/attempts/${att.attempt_id}/report`} className="shrink-0">
                        <Button variant="outline" size="md" className="w-full sm:w-auto min-h-10 gap-1.5">
                          View Report
                          <ArrowRight className="w-3.5 h-3.5 text-[#C24178]" />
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
