import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  Check,
  X,
  FileQuestion,
  Lightbulb,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent } from '../../components/ui/Card';
import { panelSpring } from '../../lib/motionPresets';
import type { QuestionReportItem } from '../../types/exam.types';

interface QuestionReviewProps {
  questions: QuestionReportItem[];
}

type ReviewFilter = 'all' | 'wrong' | 'correct' | 'skipped';

export const QuestionReview: React.FC<QuestionReviewProps> = ({ questions }) => {
  const [filter, setFilter] = useState<ReviewFilter>('all');

  const filteredQuestions = questions.filter((q) => {
    if (filter === 'wrong') return q.verdict === 'WRONG';
    if (filter === 'correct') return q.verdict === 'CORRECT';
    if (filter === 'skipped')
      return q.verdict === 'UNATTEMPTED' || q.verdict === 'UNGRADED';
    return true;
  });

  const wrongCount = questions.filter((q) => q.verdict === 'WRONG').length;
  const correctCount = questions.filter((q) => q.verdict === 'CORRECT').length;
  const skippedCount = questions.filter(
    (q) => q.verdict === 'UNATTEMPTED' || q.verdict === 'UNGRADED'
  ).length;

  const filterTabs: Array<{
    id: ReviewFilter;
    label: string;
    icon?: React.ReactNode;
    activeText?: string;
  }> = [
    { id: 'all', label: `All (${questions.length})` },
    {
      id: 'wrong',
      label: `Wrong (${wrongCount})`,
      icon: <XCircle className="w-3.5 h-3.5" />,
      activeText: 'text-[#DC2658]',
    },
    {
      id: 'correct',
      label: `Correct (${correctCount})`,
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      activeText: 'text-[#0F9D6B]',
    },
    {
      id: 'skipped',
      label: `Skipped (${skippedCount})`,
      icon: <HelpCircle className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="w-full space-y-6">
      {/* Review Header & Apple Segmented Filter Pills */}
      <div className="glass-panel p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-base text-[#1F1722]">
            Question-by-Question Review
          </h3>
          <p className="text-xs text-[#7E6E82]">
            Compare your selections against verified answer keys
          </p>
        </div>

        {/* Sliding layoutId Segmented Control */}
        <div className="flex flex-wrap items-center gap-1 p-1.5 bg-[#FCEBF2]/75 border border-rose-200/60 rounded-2xl">
          {filterTabs.map((tab) => {
            const isSelected = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`relative px-3 py-1.5 min-h-9 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer z-10 ${
                  isSelected
                    ? tab.activeText || 'text-[#A83264]'
                    : 'text-[#524455] hover:text-[#1F1722]'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="report-filter-pill"
                    transition={panelSpring}
                    className="absolute inset-0 rounded-xl bg-white/95 border border-white shadow-[0_2px_10px_rgba(194,65,120,0.12)] -z-10"
                  />
                )}
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mini-Map for Instant Jump */}
      <div className="glass-panel p-4 rounded-2xl">
        <span className="text-xs font-semibold text-[#7E6E82] block mb-2.5">
          Jump to Question:
        </span>
        <div className="flex flex-wrap gap-2">
          {questions.map((q) => {
            let pillBg =
              'bg-white/85 border border-rose-200/70 text-[#524455] hover:border-[#F4A9C7]';
            if (q.verdict === 'CORRECT')
              pillBg = 'bg-[#0F9D6B] text-white shadow-[0_2px_8px_rgba(15,157,107,0.22)]';
            else if (q.verdict === 'WRONG')
              pillBg = 'bg-[#DC2658] text-white shadow-[0_2px_8px_rgba(220,38,88,0.22)]';
            else if (q.verdict === 'UNATTEMPTED')
              pillBg = 'bg-white/85 border border-rose-200/80 text-[#524455]';
            else if (q.verdict === 'UNGRADED')
              pillBg = 'bg-[#D97706] text-white shadow-[0_2px_8px_rgba(217,119,6,0.22)]';

            return (
              <a
                key={q.question_id}
                href={`#question-${q.q_index}`}
                className={`w-9 h-9 rounded-xl font-bold text-xs flex items-center justify-center transition-transform hover:scale-105 tabular-nums ${pillBg}`}
              >
                {q.q_index}
              </a>
            );
          })}
        </div>
      </div>

      {/* Review Feed */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {filteredQuestions.map((q) => {
            const options = q.options_json || {};
            const optionKeys = Object.keys(options).sort();

            return (
              <motion.div
                key={q.question_id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={panelSpring}
                id={`question-${q.q_index}`}
                className="scroll-mt-20"
              >
                <Card
                  className={`transition-all ${
                    q.verdict === 'CORRECT'
                      ? 'border-emerald-200/90'
                      : q.verdict === 'WRONG'
                      ? 'border-rose-200/90'
                      : ''
                  }`}
                >
                  <CardContent className="p-5 sm:p-6">
                    {/* Header Strip with Verdict */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="w-8 h-8 rounded-xl bg-[#FCEBF2] text-[#C24178] border border-[#F4A9C7]/60 font-bold text-xs flex items-center justify-center tabular-nums">
                          Q{q.q_index}
                        </span>

                        {q.verdict === 'CORRECT' && (
                          <Badge variant="success" className="gap-1">
                            <Check className="w-3.5 h-3.5" />
                            CORRECT (+{q.marks_awarded} marks)
                          </Badge>
                        )}
                        {q.verdict === 'WRONG' && (
                          <Badge variant="danger" className="gap-1">
                            <X className="w-3.5 h-3.5" />
                            INCORRECT ({q.marks_awarded} marks)
                          </Badge>
                        )}
                        {q.verdict === 'UNATTEMPTED' && (
                          <Badge variant="default" className="gap-1">
                            <HelpCircle className="w-3.5 h-3.5" />
                            UNATTEMPTED (0 marks)
                          </Badge>
                        )}
                        {q.verdict === 'UNGRADED' && (
                          <Badge variant="warning" className="gap-1">
                            <FileQuestion className="w-3.5 h-3.5" />
                            NO KEY PROVIDED (Ungraded)
                          </Badge>
                        )}
                      </div>

                      <span className="text-xs font-medium text-[#7E6E82] tabular-nums">
                        Time spent: {Math.round(q.time_spent_sec)}s
                      </span>
                    </div>

                    {/* Question Prompt */}
                    <h4 className="text-base font-semibold text-[#1F1722] mb-4 leading-relaxed">
                      {q.prompt_text}
                    </h4>

                    {/* Options Diff List */}
                    <div className="space-y-2.5">
                      {optionKeys.map((key) => {
                        const isUserChoice = q.selected_option?.toUpperCase() === key;
                        const isCorrectAnswer = q.correct_option?.toUpperCase() === key;
                        const text = options[key];

                        let optionStyle =
                          'bg-white/65 border-rose-200/50 text-[#524455]';
                        let keyBadgeStyle =
                          'bg-white border border-rose-200/70 text-[#524455]';

                        if (isCorrectAnswer) {
                          optionStyle =
                            'bg-[#ECFDF5]/85 border-[#0F9D6B] text-[#065F46] ring-1 ring-[#0F9D6B]/50 font-semibold';
                          keyBadgeStyle = 'bg-[#0F9D6B] text-white';
                        } else if (isUserChoice && !isCorrectAnswer) {
                          optionStyle =
                            'bg-[#FFF1F4]/90 border-[#DC2658] text-[#9F1239] ring-1 ring-[#DC2658]/40 line-through';
                          keyBadgeStyle = 'bg-[#DC2658] text-white';
                        }

                        return (
                          <div
                            key={key}
                            className={`flex flex-wrap sm:flex-nowrap items-center gap-3 p-3 rounded-2xl border text-sm ${optionStyle}`}
                          >
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${keyBadgeStyle}`}
                            >
                              {key}
                            </span>

                            <span className="flex-1 break-words">{text}</span>

                            {isCorrectAnswer && (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F9D6B] shrink-0">
                                <CheckCircle2 className="w-4 h-4" />
                                Correct Answer
                              </span>
                            )}

                            {isUserChoice && !isCorrectAnswer && (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#DC2658] shrink-0">
                                <XCircle className="w-4 h-4" />
                                Your Selection
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Explanation Block */}
                    {q.explanation && (
                      <div className="mt-4 p-3.5 rounded-2xl bg-[#FCEBF2]/75 border border-[#F4A9C7]/60 text-xs text-[#524455] flex items-start gap-2.5">
                        <Lightbulb className="w-4 h-4 text-[#C24178] shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-[#1F1722]">
                            Explanation:
                          </span>{' '}
                          {q.explanation}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
};
