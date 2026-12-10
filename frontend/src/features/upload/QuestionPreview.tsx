import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Save,
  Edit2,
  Check,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { useUploadStore } from '../../stores/useUploadStore';
import { api } from '../../lib/apiClient';
import {
  staggerContainerVariants,
  staggerItemVariants,
  tapSpring,
} from '../../lib/motionPresets';
import type { QuestionUpdate } from '../../types/exam.types';

export const QuestionPreview: React.FC = () => {
  const navigate = useNavigate();
  const { currentExam, questions, updateQuestionAnswer, updateQuestionText, updateOptionText } =
    useUploadStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!currentExam || questions.length === 0) return null;

  const totalQuestions = questions.length;
  const detectedKeys = questions.filter((q) => !!q.correct_option).length;
  const missingKeys = totalQuestions - detectedKeys;

  const handleSaveEdits = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const updates: QuestionUpdate[] = questions.map((q) => ({
        id: q.id,
        prompt_text: q.prompt_text,
        options_json: q.options_json,
        correct_option: q.correct_option,
        key_source: q.key_source || 'manual',
        explanation: q.explanation,
      }));

      await api.updateQuestions(currentExam.id, updates);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      console.error('Failed to save updates:', err);
    } finally {
      setIsSaving(false);
      setEditingId(null);
    }
  };

  const handleProceedToConfig = async () => {
    await handleSaveEdits();
    navigate(`/exams/${currentExam.id}/setup`);
  };

  return (
    <div className="w-full max-w-4xl mx-auto my-8 space-y-6">
      {/* Summary Bar */}
      <div className="glass-panel p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1F1722]">
            {currentExam.title}
          </h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-sm text-[#524455]">
            <span className="font-semibold text-[#1F1722]">
              {totalQuestions} Questions Found
            </span>
            <span className="text-[#7E6E82]">•</span>
            <span className="flex items-center gap-1.5 text-[#0F9D6B] font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              {detectedKeys} Answer Keys Detected
            </span>
            {missingKeys > 0 && (
              <>
                <span className="text-[#7E6E82]">•</span>
                <span className="flex items-center gap-1.5 text-[#D97706] font-semibold">
                  <AlertTriangle className="w-4 h-4" />
                  {missingKeys} Missing Keys
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <Button
            variant="outline"
            size="md"
            onClick={handleSaveEdits}
            isLoading={isSaving}
            className="flex-1 sm:flex-none min-h-10"
          >
            <AnimatePresence mode="wait" initial={false}>
              {saveSuccess ? (
                <motion.span
                  key="saved"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="inline-flex items-center text-[#0F9D6B]"
                >
                  <Check className="w-4 h-4 mr-1.5" />
                  Saved
                </motion.span>
              ) : (
                <motion.span
                  key="save"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="inline-flex items-center"
                >
                  <Save className="w-4 h-4 mr-1.5 text-[#C24178]" />
                  Save Edits
                </motion.span>
              )}
            </AnimatePresence>
          </Button>

          <Button
            variant="primary"
            size="md"
            onClick={handleProceedToConfig}
            className="flex-1 sm:flex-none min-h-10"
          >
            Configure &amp; Start
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        </div>
      </div>

      {missingKeys > 0 && (
        <div className="p-4 rounded-2xl bg-[#FFFBEB]/85 backdrop-blur-md border border-amber-200/80 text-[#92400E] text-sm flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Review Missing Answer Keys: </span>
            {missingKeys} questions don&apos;t have detected answers. You can click on any option letter
            (A, B, C, D) below to set the correct key manually before starting the exam.
          </div>
        </div>
      )}

      {/* Questions Preview List */}
      <motion.div
        variants={staggerContainerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-4"
      >
        {questions.map((q, index) => {
          const isMissingKey = !q.correct_option;
          const isEditing = editingId === q.id;
          const options = q.options_json || {};
          const optionKeys = Object.keys(options).sort();

          return (
            <motion.div key={q.id || index} variants={staggerItemVariants}>
              <Card
                className={`transition-all ${
                  isMissingKey
                    ? 'border-amber-300/80 bg-[#FFFBEB]/45'
                    : ''
                }`}
              >
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-[#FCEBF2] text-[#C24178] border border-[#F4A9C7]/60 font-bold text-xs flex items-center justify-center">
                        Q{q.q_index}
                      </span>
                      {q.correct_option ? (
                        <Badge variant="success">
                          Key: Option {q.correct_option}
                          {q.key_source && (
                            <span className="ml-1 opacity-80 font-normal">
                              ({q.key_source})
                            </span>
                          )}
                        </Badge>
                      ) : (
                        <Badge variant="warning">
                          Missing Key
                        </Badge>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditingId(isEditing ? null : q.id)}
                      className="min-h-9 px-3 py-1.5 rounded-xl text-xs font-medium text-[#524455] hover:text-[#C24178] hover:bg-white/80 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      {isEditing ? 'Done Editing' : 'Edit Question'}
                    </button>
                  </div>

                  {/* Prompt text */}
                  {isEditing ? (
                    <textarea
                      value={q.prompt_text}
                      onChange={(e) => updateQuestionText(q.id, e.target.value)}
                      className="w-full p-3 text-sm rounded-xl border border-[#F4A9C7] bg-white/90 text-[#1F1722] focus:outline-none focus:ring-2 focus:ring-[#F4A9C7] mb-3"
                      rows={2}
                    />
                  ) : (
                    <p className="text-sm font-medium text-[#1F1722] mb-4 leading-relaxed">
                      {q.prompt_text}
                    </p>
                  )}

                  {/* Options List */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {optionKeys.map((optKey) => {
                      const isCorrect = q.correct_option?.toUpperCase() === optKey;
                      const optText = options[optKey];

                      return (
                        <motion.div
                          key={optKey}
                          whileTap={!isEditing ? { scale: 0.985 } : undefined}
                          transition={tapSpring}
                          onClick={() => updateQuestionAnswer(q.id, optKey)}
                          className={`flex items-center gap-3 p-2.5 min-h-11 rounded-xl border text-sm cursor-pointer transition-all ${
                            isCorrect
                              ? 'bg-[#ECFDF5]/90 border-[#0F9D6B] text-[#065F46] font-medium ring-1 ring-[#0F9D6B]/60 shadow-xs'
                              : 'bg-white/65 border-rose-200/60 text-[#1F1722] hover:bg-white/95 hover:border-[#F4A9C7]'
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${
                              isCorrect
                                ? 'bg-[#0F9D6B] text-white'
                                : 'bg-white border border-rose-200 text-[#524455]'
                            }`}
                          >
                            {optKey}
                          </span>

                          {isEditing ? (
                            <input
                              type="text"
                              value={optText}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => updateOptionText(q.id, optKey, e.target.value)}
                              className="flex-1 bg-white border border-[#F4A9C7] rounded-lg px-2 py-1 text-xs text-[#1F1722] focus:outline-none focus:ring-2 focus:ring-[#F4A9C7]"
                            />
                          ) : (
                            <span className="flex-1 break-words leading-snug">{optText}</span>
                          )}

                          {isCorrect && (
                            <motion.div
                              initial={{ scale: 0.5, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={tapSpring}
                              className="shrink-0 ml-auto"
                            >
                              <CheckCircle2 className="w-4 h-4 text-[#0F9D6B]" />
                            </motion.div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
};
