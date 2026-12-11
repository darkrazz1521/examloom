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
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { api } from '../../lib/apiClient';
import { panelSpring, tapSpring } from '../../lib/motionPresets';
import type {
  QuestionReportItem,
  SolveExplainResponse,
  VariantMcqResponse,
} from '../../types/exam.types';

interface QuestionReviewProps {
  questions: QuestionReportItem[];
  examTitle?: string;
}

type ReviewFilter = 'all' | 'wrong' | 'correct' | 'skipped';

export const QuestionReview: React.FC<QuestionReviewProps> = ({
  questions,
  examTitle = 'General',
}) => {
  const [filter, setFilter] = useState<ReviewFilter>('all');

  const [explainMap, setExplainMap] = useState<Record<string, SolveExplainResponse>>({});
  const [explainLoadingId, setExplainLoadingId] = useState<string | null>(null);

  const [variantMap, setVariantMap] = useState<Record<string, VariantMcqResponse>>({});
  const [variantLoadingId, setVariantLoadingId] = useState<string | null>(null);
  const [variantAnswers, setVariantAnswers] = useState<Record<string, string>>({});
  const [aiErrorMap, setAiErrorMap] = useState<Record<string, string>>({});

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

  const handleExplainMistake = async (q: QuestionReportItem) => {
    const qid = q.question_id;
    setAiErrorMap((prev) => {
      const next = { ...prev };
      delete next[qid];
      return next;
    });
    setExplainLoadingId(qid);
    try {
      const res = await api.solveExplain({
        prompt_text: q.prompt_text,
        options: q.options_json,
        topic_tag: examTitle,
        selected_option: q.selected_option,
      });
      setExplainMap((prev) => ({ ...prev, [qid]: res }));
    } catch (err: any) {
      console.error('Failed to explain mistake:', err);
      setAiErrorMap((prev) => ({
        ...prev,
        [qid]:
          err?.response?.data?.detail ||
          'Could not generate mistake explanation right now.',
      }));
    } finally {
      setExplainLoadingId(null);
    }
  };

  const handlePracticeVariant = async (q: QuestionReportItem) => {
    const qid = q.question_id;
    setAiErrorMap((prev) => {
      const next = { ...prev };
      delete next[qid];
      return next;
    });
    setVariantLoadingId(qid);
    try {
      const res = await api.generateVariant({
        prompt_text: q.prompt_text,
        options: q.options_json,
        correct_option: q.correct_option || 'A',
        topic_tag: examTitle,
      });
      setVariantMap((prev) => ({ ...prev, [qid]: res }));
      setVariantAnswers((prev) => {
        const next = { ...prev };
        delete next[qid];
        return next;
      });
    } catch (err: any) {
      console.error('Failed to generate variant:', err);
      setAiErrorMap((prev) => ({
        ...prev,
        [qid]:
          err?.response?.data?.detail ||
          'Could not generate a practice variant right now.',
      }));
    } finally {
      setVariantLoadingId(null);
    }
  };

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
      <div className="glass-panel p-4 rounded-2xl border-orange-100/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-base text-[#1C1917]">
            Question-by-Question Review
          </h3>
          <p className="text-xs text-[#78716C]">
            Compare your selections against verified keys &amp; practice AI variants on mistakes
          </p>
        </div>

        {/* Sliding layoutId Segmented Control */}
        <div className="flex flex-wrap items-center gap-1 p-1.5 bg-[#FFF1E6] border border-orange-100/80 rounded-2xl">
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
                    className="absolute inset-0 rounded-xl bg-white border border-orange-100/80 shadow-[0_2px_10px_rgba(249,115,22,0.14)] -z-10"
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
      <div className="glass-panel p-4 rounded-2xl border-orange-100/80">
        <span className="text-xs font-semibold text-[#78716C] block mb-2.5">
          Jump to Question:
        </span>
        <div className="flex flex-wrap gap-2">
          {questions.map((q) => {
            let pillBg =
              'bg-white border border-orange-100/80 text-[#57534E] hover:border-[#FDBA74]';
            if (q.verdict === 'CORRECT')
              pillBg = 'bg-[#16A34A] text-white shadow-[0_2px_8px_rgba(22,163,74,0.22)]';
            else if (q.verdict === 'WRONG')
              pillBg = 'bg-[#E11D48] text-white shadow-[0_2px_8px_rgba(225,29,72,0.22)]';
            else if (q.verdict === 'UNATTEMPTED')
              pillBg = 'bg-[#FFFBF7] border border-orange-100/80 text-[#57534E]';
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
            const aiExplain = explainMap[q.question_id];
            const aiVariant = variantMap[q.question_id];
            const variantChoice = variantAnswers[q.question_id];
            const aiError = aiErrorMap[q.question_id];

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
                      : 'border-orange-100/80'
                  }`}
                >
                  <CardContent className="p-5 sm:p-6">
                    {/* Header Strip with Verdict */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="w-8 h-8 rounded-xl bg-[#FFF1E6] text-[#EA580C] border border-orange-100/80 font-bold text-xs flex items-center justify-center tabular-nums">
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
                          'bg-[#FFFBF7] border-orange-100/80 text-[#57534E]';
                        let keyBadgeStyle =
                          'bg-white border border-orange-100/80 text-[#57534E]';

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

                    {/* Stored Explanation Block */}
                    {q.explanation && (
                      <div className="mt-4 p-3.5 rounded-2xl bg-[#FFF1E6] border border-orange-100/80 text-xs text-[#57534E] flex items-start gap-2.5">
                        <Lightbulb className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-[#1C1917]">
                            Explanation:
                          </span>{' '}
                          {q.explanation}
                        </div>
                      </div>
                    )}

                    {/* AI Mistake Review Buttons on Wrong Answers */}
                    {q.verdict === 'WRONG' && (
                      <div className="mt-4 pt-4 border-t border-orange-100/80 flex flex-wrap items-center gap-2.5 no-print">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          isLoading={explainLoadingId === q.question_id}
                          onClick={() => void handleExplainMistake(q)}
                          className="rounded-full gap-1.5"
                        >
                          💡 Explain My Mistake
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          isLoading={variantLoadingId === q.question_id}
                          onClick={() => void handlePracticeVariant(q)}
                          className="rounded-full gap-1.5"
                        >
                          🔄 Practice Similar Variant
                        </Button>
                      </div>
                    )}

                    {aiError && (
                      <div className="mt-3 p-3 rounded-xl bg-[#FFE4E6] border border-rose-200 text-[#E11D48] text-xs font-semibold">
                        {aiError}
                      </div>
                    )}

                    {/* Smooth Height/Opacity Reveal for ExamLoom AI Mistake Breakdown */}
                    <AnimatePresence>
                      {aiExplain && (
                        <motion.div
                          initial={{ opacity: 0, height: 0, y: 6 }}
                          animate={{ opacity: 1, height: 'auto', y: 0 }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={panelSpring}
                          className="overflow-hidden"
                        >
                          <div className="mt-4 p-4 rounded-2xl bg-linear-to-r from-[#FFF1E6] to-[#FFFBF7] border border-orange-200/80 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#EA580C]">
                                <Sparkles className="w-3.5 h-3.5" />
                                ExamLoom AI Mistake Breakdown
                              </span>
                              {aiExplain.correct_option && (
                                <Badge variant="success">
                                  Verified Key: {aiExplain.correct_option}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs sm:text-sm text-[#1C1917] leading-relaxed">
                              {aiExplain.explanation}
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Smooth Height/Opacity Reveal for Practice Similar Variant */}
                    <AnimatePresence>
                      {aiVariant && (
                        <motion.div
                          initial={{ opacity: 0, height: 0, y: 8 }}
                          animate={{ opacity: 1, height: 'auto', y: 0 }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={panelSpring}
                          className="overflow-hidden"
                        >
                          <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-white border-2 border-[#FDBA74] shadow-[0_8px_24px_rgba(249,115,22,0.10)] space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#EA580C]">
                                <RefreshCw className="w-3.5 h-3.5" />
                                Practice Similar Variant
                              </span>
                              {aiVariant.difficulty && (
                                <Badge variant="info" className="capitalize">
                                  {aiVariant.difficulty}
                                </Badge>
                              )}
                            </div>

                            <p className="text-sm font-semibold text-[#1C1917] leading-relaxed">
                              {aiVariant.prompt_text}
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {(['A', 'B', 'C', 'D'] as const)
                                .filter((k) => k in (aiVariant.options || {}))
                                .map((optKey) => {
                                  const picked = variantChoice === optKey;
                                  const isVariantCorrect =
                                    aiVariant.correct_option?.toUpperCase() === optKey;
                                  const revealed = Boolean(variantChoice);

                                  let cls =
                                    'bg-[#FFFBF7] border-orange-100/80 text-[#1C1917] hover:border-[#FDBA74]';
                                  if (revealed && isVariantCorrect) {
                                    cls =
                                      'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold ring-1 ring-emerald-300';
                                  } else if (revealed && picked && !isVariantCorrect) {
                                    cls =
                                      'bg-rose-50 border-rose-500 text-rose-900 font-semibold ring-1 ring-rose-300';
                                  }

                                  return (
                                    <motion.button
                                      key={optKey}
                                      type="button"
                                      whileTap={!revealed ? { scale: 0.985 } : undefined}
                                      animate={
                                        revealed && (picked || isVariantCorrect)
                                          ? { scale: [1, 1.015, 1] }
                                          : undefined
                                      }
                                      transition={tapSpring}
                                      onClick={() =>
                                        setVariantAnswers((prev) => ({
                                          ...prev,
                                          [q.question_id]: optKey,
                                        }))
                                      }
                                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-xs sm:text-sm transition-colors cursor-pointer ${cls}`}
                                    >
                                      <span
                                        className={`w-6 h-6 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 ${
                                          revealed && isVariantCorrect
                                            ? 'bg-emerald-600 text-white'
                                            : revealed && picked
                                            ? 'bg-rose-600 text-white'
                                            : 'bg-white border border-orange-100/80 text-[#57534E]'
                                        }`}
                                      >
                                        {revealed && isVariantCorrect ? (
                                          <Check className="w-3.5 h-3.5" />
                                        ) : revealed && picked ? (
                                          <X className="w-3.5 h-3.5" />
                                        ) : (
                                          optKey
                                        )}
                                      </span>
                                      <span className="flex-1 break-words">
                                        {aiVariant.options[optKey]}
                                      </span>
                                    </motion.button>
                                  );
                                })}
                            </div>

                            <AnimatePresence>
                              {variantChoice && aiVariant.explanation && (
                                <motion.div
                                  initial={{ opacity: 0, y: 4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0 }}
                                  transition={panelSpring}
                                  className="p-3 rounded-xl bg-[#FFF1E6]/80 border border-orange-100/80 text-xs text-[#57534E] flex items-start gap-2"
                                >
                                  <Lightbulb className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                                  <span>{aiVariant.explanation}</span>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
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
