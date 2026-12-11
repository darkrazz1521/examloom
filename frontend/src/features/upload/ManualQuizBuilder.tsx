import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Plus,
  Trash2,
  Sparkles,
  Check,
  ArrowRight,
  AlertCircle,
  PenTool,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { api } from '../../lib/apiClient';
import { tapSpring } from '../../lib/motionPresets';

interface DraftQuestion {
  prompt_text: string;
  options: Record<'A' | 'B' | 'C' | 'D', string>;
  correct_option: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

const createEmptyQuestion = (): DraftQuestion => ({
  prompt_text: '',
  options: { A: '', B: '', C: '', D: '' },
  correct_option: 'A',
  explanation: '',
});

export const ManualQuizBuilder: React.FC = () => {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [topicTag, setTopicTag] = useState('General');
  const [questions, setQuestions] = useState<DraftQuestion[]>([createEmptyQuestion()]);
  const [loadingDistractorsIdx, setLoadingDistractorsIdx] = useState<number | null>(null);
  const [highlightedIdx, setHighlightedIdx] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateQuestion = (idx: number, patch: Partial<DraftQuestion>) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch } : q))
    );
  };

  const updateOption = (
    qIdx: number,
    optKey: 'A' | 'B' | 'C' | 'D',
    value: string
  ) => {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx ? { ...q, options: { ...q.options, [optKey]: value } } : q
      )
    );
  };

  const handleGenerateDistractors = async (idx: number) => {
    const q = questions[idx];
    const correctAns = q.options[q.correct_option]?.trim();
    if (!q.prompt_text.trim() || !correctAns) return;

    setError(null);
    setLoadingDistractorsIdx(idx);
    try {
      const res = await api.generateDistractors({
        prompt_text: q.prompt_text.trim(),
        correct_answer: correctAns,
        topic_tag: topicTag.trim() || 'General',
      });

      const otherKeys = (['A', 'B', 'C', 'D'] as const).filter(
        (k) => k !== q.correct_option
      );
      const nextOptions = { ...q.options };
      otherKeys.forEach((k, pos) => {
        if (res.distractors[pos]) {
          nextOptions[k] = res.distractors[pos];
        }
      });

      updateQuestion(idx, { options: nextOptions });
      setHighlightedIdx(idx);
      setTimeout(() => {
        setHighlightedIdx((cur) => (cur === idx ? null : cur));
      }, 1200);
    } catch (err: any) {
      console.error('Failed to generate distractors:', err);
      setError(
        err?.response?.data?.detail ||
          'Could not generate distractors right now. Please try again.'
      );
    } finally {
      setLoadingDistractorsIdx(null);
    }
  };

  const handleSaveQuiz = async (launchSetup: boolean) => {
    setError(null);

    if (!title.trim()) {
      setError('Please enter a quiz title.');
      return;
    }

    const validQuestions = questions.filter((q) => {
      const filledCount = Object.values(q.options).filter((v) => v.trim()).length;
      return q.prompt_text.trim().length > 0 && filledCount >= 2;
    });

    if (validQuestions.length === 0) {
      setError('Add at least 1 complete question with a prompt and 2+ options.');
      return;
    }

    setIsSaving(true);
    try {
      const saved = await api.createExam({
        title: title.trim(),
        source_type: 'manual',
        questions: validQuestions.map((q, idx) => ({
          q_index: idx + 1,
          prompt_text: q.prompt_text.trim(),
          options_json: Object.fromEntries(
            Object.entries(q.options).filter(([, val]) => val.trim().length > 0)
          ),
          correct_option: q.correct_option,
          key_source: 'manual',
          explanation: q.explanation.trim() || null,
        })),
      });
      if (launchSetup) {
        navigate(`/exams/${saved.id}/setup`);
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      console.error('Failed to save manual quiz:', err);
      setError(err?.response?.data?.detail || 'Failed to save manual quiz.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <Card className="rounded-3xl border-orange-100/80">
        <CardContent className="p-5 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#FFF1E6] border border-orange-100/80 text-[#FF6B00] flex items-center justify-center">
              <PenTool className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#1C1917]">
                Manual Quiz Builder
              </h2>
              <p className="text-xs text-[#78716C]">
                Write your question and correct answer, then click ✨ Generate 3 Distractors
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="manual-quiz-title"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Quiz Title
              </label>
              <input
                id="manual-quiz-title"
                type="text"
                placeholder="e.g. Data Structures Practice Set 1"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 min-h-11 rounded-xl border border-orange-100/80 bg-[#FFFBF7] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDBA74]"
              />
            </div>
            <div>
              <label
                htmlFor="manual-quiz-topic"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Topic Tag
              </label>
              <input
                id="manual-quiz-topic"
                type="text"
                placeholder="e.g. Computer Science"
                value={topicTag}
                onChange={(e) => setTopicTag(e.target.value)}
                className="w-full px-4 min-h-11 rounded-xl border border-orange-100/80 bg-[#FFFBF7] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDBA74]"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="p-3.5 rounded-2xl bg-[#FFE4E6] border border-rose-200 text-[#E11D48] text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Question Builder Cards */}
      <div className="space-y-4">
        {questions.map((q, qIdx) => {
          const correctText = q.options[q.correct_option]?.trim() || '';
          const canGenerateDistractors = q.prompt_text.trim().length > 0 && correctText.length > 0;
          const isHighlighted = highlightedIdx === qIdx;

          return (
            <Card key={qIdx} className="rounded-2xl border-orange-100/80">
              <CardContent className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-[#FFF1E6] text-[#EA580C] border border-orange-100/80 font-bold text-xs">
                    Question {qIdx + 1}
                  </span>

                  <div className="flex items-center gap-2">
                    {canGenerateDistractors && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        isLoading={loadingDistractorsIdx === qIdx}
                        onClick={() => void handleGenerateDistractors(qIdx)}
                        className="rounded-full gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        ✨ Generate 3 Distractors
                      </Button>
                    )}

                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                        }
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#78716C] hover:text-[#E11D48] hover:bg-[#FFE4E6] cursor-pointer"
                        aria-label="Delete question"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#57534E] mb-1">
                    Question Prompt
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Enter question text..."
                    value={q.prompt_text}
                    onChange={(e) =>
                      updateQuestion(qIdx, { prompt_text: e.target.value })
                    }
                    className="w-full p-3 rounded-xl border border-orange-100/80 bg-[#FFFBF7] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDBA74]"
                  />
                </div>

                {/* Options A-D */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#57534E]">
                      Options (click letter badge to mark correct answer)
                    </span>
                    {!canGenerateDistractors && (
                      <span className="text-[11px] text-[#78716C]">
                        Fill prompt &amp; Option {q.correct_option} to unlock ✨ Generate 3 Distractors
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(['A', 'B', 'C', 'D'] as const).map((optKey) => {
                      const isCorrect = q.correct_option === optKey;
                      const showAiPulse = isHighlighted && !isCorrect;

                      return (
                        <div
                          key={optKey}
                          className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-all duration-700 ${
                            isCorrect
                              ? 'bg-[#DCFCE7]/75 border-[#16A34A]'
                              : showAiPulse
                              ? 'border-orange-400 bg-orange-50/70 ring-2 ring-orange-200'
                              : 'bg-[#FFFBF7] border-orange-100/80'
                          }`}
                        >
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            transition={tapSpring}
                            onClick={() =>
                              updateQuestion(qIdx, { correct_option: optKey })
                            }
                            className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 cursor-pointer ${
                              isCorrect
                                ? 'bg-[#16A34A] text-white'
                                : 'bg-white border border-orange-100/80 text-[#57534E] hover:border-[#FDBA74]'
                            }`}
                            title={`Mark Option ${optKey} as Correct Answer`}
                          >
                            {isCorrect ? <Check className="w-3.5 h-3.5" /> : optKey}
                          </motion.button>
                          <input
                            type="text"
                            placeholder={
                              isCorrect
                                ? `Correct answer (Option ${optKey})`
                                : `Option ${optKey}`
                            }
                            value={q.options[optKey]}
                            onChange={(e) =>
                              updateOption(qIdx, optKey, e.target.value)
                            }
                            className="flex-1 bg-transparent text-xs sm:text-sm text-[#1C1917] focus:outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#57534E] mb-1">
                    Explanation (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Why is this option correct?"
                    value={q.explanation}
                    onChange={(e) =>
                      updateQuestion(qIdx, { explanation: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-orange-100/80 bg-[#FFFBF7] text-xs text-[#1C1917] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDBA74]"
                  />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Bottom Builder Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={() => setQuestions((prev) => [...prev, createEmptyQuestion()])}
          className="rounded-full gap-1.5"
        >
          <Plus className="w-4 h-4 text-[#FF6B00]" />
          Add Question
        </Button>

        <div className="flex flex-wrap items-center gap-2.5 ml-auto">
          <Button
            type="button"
            variant="outline"
            size="md"
            isLoading={isSaving}
            onClick={() => void handleSaveQuiz(false)}
            className="rounded-full"
          >
            Save to Library
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            isLoading={isSaving}
            onClick={() => void handleSaveQuiz(true)}
            className="rounded-full gap-1.5"
          >
            Save &amp; Configure Exam
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};
