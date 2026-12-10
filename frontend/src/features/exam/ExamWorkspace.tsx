import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutGrid, X } from 'lucide-react';
import { useExamStore } from '../../stores/useExamStore';
import { useExamTimer } from '../../hooks/useExamTimer';
import { useExamShortcuts } from '../../hooks/useExamShortcuts';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
import { ExamTopBar } from './ExamTopBar';
import { QuestionCard } from './QuestionCard';
import { QuestionPalette } from './QuestionPalette';
import { SubmitModal } from './SubmitModal';
import { api } from '../../lib/apiClient';
import { panelSpring } from '../../lib/motionPresets';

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
      navigate(`/attempts/${res.report_id}/report`);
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
          <h2 className="text-lg font-bold text-[#1F1722] mb-2">
            No Active Exam Found
          </h2>
          <p className="text-sm text-[#524455] mb-6">
            Please configure and start an exam from the dashboard or setup screen.
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-5 py-2.5 min-h-10 rounded-xl bg-[#C24178] text-white font-semibold text-sm hover:bg-[#A83264] transition-colors cursor-pointer"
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
          className="w-full min-h-11 px-4 py-2.5 rounded-2xl glass-panel flex items-center justify-between text-xs font-semibold text-[#1F1722] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-[#C24178]" />
            Question Navigator
          </span>
          <span className="text-[#524455] tabular-nums">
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

      {/* Mobile Collapsible Question Palette Frosted Drawer */}
      <AnimatePresence>
        {isMobilePaletteOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsMobilePaletteOpen(false)}
            className="fixed inset-0 z-50 lg:hidden flex justify-end bg-[#1F1722]/30 backdrop-blur-md"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={panelSpring}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs h-full bg-[#FDF7F9]/95 backdrop-blur-2xl border-l border-white/90 p-4 flex flex-col gap-3 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#1F1722]">
                  Question Palette
                </span>
                <button
                  type="button"
                  onClick={() => setIsMobilePaletteOpen(false)}
                  className="min-w-10 min-h-10 rounded-xl bg-white/85 border border-rose-200/70 flex items-center justify-center text-[#524455] hover:text-[#1F1722] cursor-pointer"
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
    </div>
  );
};
