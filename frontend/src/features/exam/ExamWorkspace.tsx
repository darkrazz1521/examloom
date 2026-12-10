import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutGrid, X, Sparkles } from 'lucide-react';
import { useExamStore } from '../../stores/useExamStore';
import { useExamTimer } from '../../hooks/useExamTimer';
import { useExamShortcuts } from '../../hooks/useExamShortcuts';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
import { ExamTopBar } from './ExamTopBar';
import { QuestionCard } from './QuestionCard';
import { QuestionPalette } from './QuestionPalette';
import { SubmitModal } from './SubmitModal';
import { api } from '../../lib/apiClient';
import { celebrationSpring, panelSpring } from '../../lib/motionPresets';

export const ExamWorkspace: React.FC = () => {
  const navigate = useNavigate();

  const {
    attemptId,
    examTitle,
    expiresAt,
    clockOffsetMs,
    questions,
    currentIndex,
    answers,
    isSubmitting,
    isCompleted,
    selectOption,
    clearOption,
    toggleFlag,
    incrementTimeSpent,
    setCurrentIndex,
    nextQuestion,
    prevQuestion,
    setIsSubmitting,
    setIsCompleted,
  } = useExamStore();

  const [direction, setDirection] = useState(1);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isMobilePaletteOpen, setIsMobilePaletteOpen] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;

  const answeredCount = questions.filter(
    (q) => !!answers[q.id]?.selected_option
  ).length;

  const flaggedCount = questions.filter(
    (q) => !!answers[q.id]?.is_flagged
  ).length;

  const buildAnswersPayload = useCallback(() => {
    return Object.entries(answersRef.current).map(([qId, ans]) => ({
      question_id: qId,
      selected_option: ans.selected_option,
      is_flagged: ans.is_flagged,
      time_spent_sec: ans.time_spent_sec,
    }));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!attemptId || isSubmitting || isCompleted) return;

    setIsSubmitting(true);
    try {
      await api.saveAnswers(attemptId, buildAnswersPayload());
      const res = await api.submitAttempt(attemptId);
      setIsCompleted(true);
      setIsSubmitModalOpen(false);
      setShowCelebration(true);
      setTimeout(() => {
        navigate(`/attempts/${res.report_id}/report`);
      }, 1150);
    } catch (err) {
      console.error('Failed to submit exam:', err);
      setIsSubmitting(false);
    }
  }, [attemptId, isSubmitting, isCompleted, buildAnswersPayload, setIsSubmitting, setIsCompleted, navigate]);

  const { formattedTime, isUrgent, isCritical, isExpired } = useExamTimer({
    expiresAt,
    clockOffsetMs,
    onTimeout: handleSubmit,
    isActive: !isCompleted && !!attemptId,
  });

  useLeaveGuard(!isCompleted && !!attemptId);

  // Per-question 1-second time tracker
  useEffect(() => {
    if (!attemptId || isCompleted || isExpired || !currentQuestion?.id) return;

    const qId = currentQuestion.id;
    const interval = setInterval(() => {
      incrementTimeSpent(qId, 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [attemptId, isCompleted, isExpired, currentQuestion?.id, incrementTimeSpent]);

  const selectionSignature = questions
    .map((q) => {
      const a = answers[q.id];
      return `${q.id}:${a?.selected_option ?? ''}:${a?.is_flagged ? 1 : 0}`;
    })
    .join('|');

  useEffect(() => {
    if (!attemptId || isCompleted) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        await api.saveAnswers(attemptId, buildAnswersPayload());
      } catch (e) {
        console.warn('Background auto-save failed, will retry on next action:', e);
      }
    }, 400);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [selectionSignature, attemptId, isCompleted, buildAnswersPayload]);

  useEffect(() => {
    if (!attemptId || isCompleted || isExpired) return;

    const interval = setInterval(async () => {
      try {
        await api.saveAnswers(attemptId, buildAnswersPayload());
      } catch (e) {
        console.warn('Periodic auto-save failed:', e);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [attemptId, isCompleted, isExpired, buildAnswersPayload]);

  const optionsKeys = currentQuestion ? Object.keys(currentQuestion.options_json).sort() : [];
  useExamShortcuts({
    optionsList: optionsKeys,
    isEnabled: !isCompleted && !isSubmitModalOpen && !isExpired,
    onSelectOption: (opt) => {
      if (currentQuestion) selectOption(currentQuestion.id, opt);
    },
    onNext: () => {
      setDirection(1);
      nextQuestion();
    },
    onPrev: () => {
      setDirection(-1);
      prevQuestion();
    },
    onToggleFlag: () => {
      if (currentQuestion) toggleFlag(currentQuestion.id);
    },
    onClear: () => {
      if (currentQuestion) clearOption(currentQuestion.id);
    },
  });

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center p-8 glass-panel rounded-3xl max-w-sm">
          <h2 className="text-lg font-bold text-[#1C1917] mb-2">
            No Active Exam Found
          </h2>
          <p className="text-sm text-[#57534E] mb-6">
            Please configure and start an exam from your dashboard.
          </p>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-6 py-2.5 min-h-10 rounded-full bg-linear-to-r from-[#FF7A18] to-[#F95A00] text-white font-semibold text-sm hover:opacity-95 transition-opacity cursor-pointer"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Frosted Top Bar */}
      <ExamTopBar
        title={examTitle}
        totalQuestions={totalQuestions}
        answeredCount={answeredCount}
        formattedTime={formattedTime}
        isUrgent={isUrgent}
        isCritical={isCritical}
        onSubmitClick={() => setIsSubmitModalOpen(true)}
        isSubmitting={isSubmitting}
      />

      {/* Mobile Question Palette Drawer Trigger */}
      <div className="lg:hidden px-4 pt-3">
        <button
          type="button"
          onClick={() => setIsMobilePaletteOpen(true)}
          className="w-full min-h-11 px-4 py-2.5 rounded-2xl glass-panel flex items-center justify-between text-xs font-semibold text-[#1C1917] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-[#FF6B00]" />
            Question Navigator
          </span>
          <span className="text-[#57534E] tabular-nums">
            {answeredCount}/{totalQuestions} Answered • {flaggedCount} Flagged
          </span>
        </button>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col lg:flex-row gap-6 overflow-hidden">
        {/* Left Pane (72% width on desktop) */}
        <div className="w-full lg:w-[72%] flex flex-col">
          <QuestionCard
            question={currentQuestion}
            totalQuestions={totalQuestions}
            answerState={answers[currentQuestion.id]}
            direction={direction}
            disabled={isExpired || isSubmitting || isCompleted}
            onSelectOption={(opt) => selectOption(currentQuestion.id, opt)}
            onClearOption={() => clearOption(currentQuestion.id)}
            onToggleFlag={() => toggleFlag(currentQuestion.id)}
            onNext={() => {
              setDirection(1);
              nextQuestion();
            }}
            onPrev={() => {
              setDirection(-1);
              prevQuestion();
            }}
            isFirst={currentIndex === 0}
            isLast={currentIndex === totalQuestions - 1}
          />
        </div>

        {/* Right Sidebar (28% width on desktop) */}
        <div className="hidden lg:flex lg:w-[28%] flex-col">
          <QuestionPalette
            questions={questions}
            currentIndex={currentIndex}
            answers={answers}
            onSelectIndex={(idx) => {
              setDirection(idx > currentIndex ? 1 : -1);
              setCurrentIndex(idx);
            }}
          />
        </div>
      </div>

      {/* Mobile Collapsible Question Palette Drawer */}
      <AnimatePresence>
        {isMobilePaletteOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsMobilePaletteOpen(false)}
            className="fixed inset-0 z-50 lg:hidden flex justify-end bg-[#1C1917]/30 backdrop-blur-md"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={panelSpring}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs h-full bg-[#FFFBF7] border-l border-[#F3E6DC] p-4 flex flex-col gap-3 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#1C1917]">
                  Question Palette
                </span>
                <button
                  type="button"
                  onClick={() => setIsMobilePaletteOpen(false)}
                  className="min-w-10 min-h-10 rounded-xl bg-white border border-[#F3E6DC] flex items-center justify-center text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                  aria-label="Close Question Palette"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <QuestionPalette
                  questions={questions}
                  currentIndex={currentIndex}
                  answers={answers}
                  onSelectIndex={(idx) => {
                    setDirection(idx > currentIndex ? 1 : -1);
                    setCurrentIndex(idx);
                    setIsMobilePaletteOpen(false);
                  }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Modal */}
      <SubmitModal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        onConfirm={handleSubmit}
        isSubmitting={isSubmitting}
        totalQuestions={totalQuestions}
        answeredCount={answeredCount}
        flaggedCount={flaggedCount}
      />

      {/* Celebratory Submission Burst Overlay */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#FFFBF7]/92 backdrop-blur-xl px-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={celebrationSpring}
              className="relative p-8 sm:p-10 rounded-3xl bg-white border border-[#F3E6DC] shadow-[0_24px_60px_rgba(249,115,22,0.16)] text-center max-w-sm w-full"
            >
              {/* Burst ring */}
              <motion.div
                initial={{ scale: 0.5, opacity: 0.9 }}
                animate={{ scale: 1.45, opacity: 0 }}
                transition={{ duration: 0.85, ease: 'easeOut' }}
                className="absolute left-1/2 top-12 -translate-x-1/2 w-20 h-20 rounded-full border-4 border-[#16A34A]/50 pointer-events-none"
              />

              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={celebrationSpring}
                className="w-20 h-20 mx-auto mb-5 rounded-full bg-[#16A34A] text-white flex items-center justify-center shadow-[0_12px_28px_rgba(22,163,74,0.32)]"
              >
                <svg
                  className="w-10 h-10"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <motion.path
                    d="M5 13l4 4L19 7"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.45, delay: 0.12, ease: 'easeOut' }}
                  />
                </svg>
              </motion.div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-bold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                Exam Submitted
              </div>
              <h2 className="text-xl font-black text-[#1C1917]">
                Grading Complete!
              </h2>
              <p className="text-xs sm:text-sm text-[#57534E] mt-1.5">
                Preparing your diagnostic report...
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
