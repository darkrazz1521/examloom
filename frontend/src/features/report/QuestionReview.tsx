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
      activeText: 'text-[#E11D48]',
    },
    {
      id: 'correct',
      label: `Correct (${correctCount})`,
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      activeText: 'text-[#16A34A]',
    },
    {
      id: 'skipped',
      label: `Skipped (${skippedCount})`,
      icon: <HelpCircle className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="w-full space-y-6">
      {/* Review Header & Segmented Filter Pills */}
      <div className="glass-panel p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-base text-[#1C1917]">
            Question-by-Question Review
          </h3>
          <p className="text-xs text-[#78716C]">
            Compare your selections against verified answer keys
          </p>
        </div>

        {/* Sliding layoutId Segmented Control */}
        <div className="flex flex-wrap items-center gap-1 p-1.5 bg-[#FFF1E6] border border-[#F3E6DC] rounded-2xl">
          {filterTabs.map((tab) => {
            const isSelected = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`relative px-3 py-1.5 min-h-9 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer z-10 ${
                  isSelected
                    ? tab.activeText || 'text-[#EA580C]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="report-filter-pill"
                    transition={panelSpring}
                    className="absolute inset-0 rounded-xl bg-white border border-[#F3E6DC] shadow-[0_2px_10px_rgba(249,115,22,0.14)] -z-10"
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
        <span className="text-xs font-semibold text-[#78716C] block mb-2.5">
          Jump to Question:
        </span>
        <div className="flex flex-wrap gap-2">
          {questions.map((q) => {
            let pillBg =
              'bg-white border border-[#F3E6DC] text-[#57534E] hover:border-[#FDBA74]';
            if (q.verdict === 'CORRECT')
              pillBg = 'bg-[#16A34A] text-white shadow-[0_2px_8px_rgba(22,163,74,0.22)]';
            else if (q.verdict === 'WRONG')
              pillBg = 'bg-[#E11D48] text-white shadow-[0_2px_8px_rgba(225,29,72,0.22)]';
            else if (q.verdict === 'UNATTEMPTED')
              pillBg = 'bg-[#FFFBF7] border border-[#F3E6DC] text-[#57534E]';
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
                      ? 'border-emerald-200'
                      : q.verdict === 'WRONG'
                      ? 'border-rose-200'
                      : ''
                  }`}
                >
                  <CardContent className="p-5 sm:p-6">
                    {/* Header Strip with Verdict */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="w-8 h-8 rounded-xl bg-[#FFF1E6] text-[#EA580C] border border-[#FDBA74]/60 font-bold text-xs flex items-center justify-center tabular-nums">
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

                      <span className="text-xs font-medium text-[#78716C] tabular-nums">
                        Time spent: {Math.round(q.time_spent_sec)}s
                      </span>
                    </div>

                    {/* Question Prompt */}
                    <h4 className="text-base font-semibold text-[#1C1917] mb-4 leading-relaxed">
                      {q.prompt_text}
                    </h4>

                    {/* Options Diff List */}
                    <div className="space-y-2.5">
                      {optionKeys.map((key) => {
                        const isUserChoice = q.selected_option?.toUpperCase() === key;
                        const isCorrectAnswer = q.correct_option?.toUpperCase() === key;
                        const text = options[key];

                        let optionStyle =
                          'bg-[#FFFBF7] border-[#F3E6DC] text-[#57534E]';
                        let keyBadgeStyle =
                          'bg-white border border-[#F3E6DC] text-[#57534E]';

                        if (isCorrectAnswer) {
                          optionStyle =
                            'bg-[#DCFCE7]/85 border-[#16A34A] text-[#14532D] ring-1 ring-[#16A34A]/50 font-semibold';
                          keyBadgeStyle = 'bg-[#16A34A] text-white';
                        } else if (isUserChoice && !isCorrectAnswer) {
                          optionStyle =
                            'bg-[#FFE4E6]/90 border-[#E11D48] text-[#881337] ring-1 ring-[#E11D48]/40 line-through';
                          keyBadgeStyle = 'bg-[#E11D48] text-white';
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
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#16A34A] shrink-0">
                                <CheckCircle2 className="w-4 h-4" />
                                Correct Answer
                              </span>
                            )}

                            {isUserChoice && !isCorrectAnswer && (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E11D48] shrink-0">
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
                      <div className="mt-4 p-3.5 rounded-2xl bg-[#FFF1E6] border border-[#FDBA74]/60 text-xs text-[#57534E] flex items-start gap-2.5">
                        <Lightbulb className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-[#1C1917]">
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
