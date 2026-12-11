import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  UploadCloud,
  FileText,
  X,
  CheckCircle2,
  Trash2,
  ArrowRight,
  AlertCircle,
  Loader2,
  SlidersHorizontal,
  Lightbulb,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent } from '../../components/ui/Card';
import { api } from '../../lib/apiClient';
import { panelSpring, tapSpring } from '../../lib/motionPresets';
import type { DifficultyLevel, GeneratedQuestion } from '../../types/exam.types';

const DIFFICULTIES: DifficultyLevel[] = ['easy', 'medium', 'hard', 'mixed'];
const COUNTS = [3, 5, 10, 15];

export const AiQuizGenerator: React.FC = () => {
  const navigate = useNavigate();

  const [topic, setTopic] = useState('');
  const [studyText, setStudyText] = useState('');
  const [studyFile, setStudyFile] = useState<File | null>(null);
  const [count, setCount] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [quizTitle, setQuizTitle] = useState('');
  const [generatedQuestions, setGeneratedQuestions] = useState<GeneratedQuestion[]>([]);
  const [latencySec, setLatencySec] = useState<number | null>(null);

  const onDrop = useCallback((acceptedFiles: File[], rejections: any[]) => {
    setError(null);
    if (rejections.length > 0) {
      setError('Supported files: .pdf, .docx, .pptx, .txt, and .csv (max 20 MB).');
      return;
    }
    if (acceptedFiles.length > 0) {
      setStudyFile(acceptedFiles[0]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
      'text/plain': ['.txt'],
      'text/csv': ['.csv'],
    },
    maxSize: 20 * 1024 * 1024,
    multiple: false,
    disabled: isGenerating,
  });

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!studyFile && !topic.trim() && !studyText.trim()) {
      setError('Please upload a study file, paste study notes, or enter a topic.');
      return;
    }

    setIsGenerating(true);
    try {
      const res = await api.generateQuiz({
        file: studyFile,
        topic: topic.trim(),
        studyText: studyText.trim(),
        count,
        difficulty,
      });
      setQuizTitle(res.title);
      setGeneratedQuestions(res.questions);
      setLatencySec(res.latency_sec);
    } catch (err: any) {
      console.error('AI generation failed:', err);
      const detail = err?.response?.data?.detail;
      setError(
        typeof detail === 'string'
          ? detail
          : 'ExamLoom AI could not generate questions right now. Please try again.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const updateQuestionField = (
    idx: number,
    patch: Partial<GeneratedQuestion>
  ) => {
    setGeneratedQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch } : q))
    );
  };

  const updateOptionField = (qIdx: number, key: string, value: string) => {
    setGeneratedQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx
          ? {
              ...q,
              options_json: {
                ...q.options_json,
                [key]: value,
              },
            }
          : q
      )
    );
  };

  const removeQuestion = (idx: number) => {
    setGeneratedQuestions((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((q, i) => ({ ...q, q_index: i + 1 }))
    );
  };

  const handleSaveQuiz = async (launchSetup: boolean) => {
    if (generatedQuestions.length === 0) return;
    setError(null);
    setIsSaving(true);
    try {
      const saved = await api.createExam({
        title: quizTitle.trim() || topic.trim() || 'AI Generated Quiz',
        source_type: 'ai',
        questions: generatedQuestions.map((q, idx) => ({
          q_index: idx + 1,
          prompt_text: q.prompt_text,
          options_json: q.options_json,
          correct_option: q.correct_option,
          key_source: q.key_source || 'ai',
          explanation: q.explanation,
        })),
      });
      if (launchSetup) {
        navigate(`/exams/${saved.id}/setup`);
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      console.error('Failed to save generated quiz:', err);
      setError(err?.response?.data?.detail || 'Failed to save quiz.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <Card className="rounded-3xl">
        <CardContent className="p-5 sm:p-8">
          <form onSubmit={handleGenerate} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-linear-to-br from-[#FF7A18] to-[#F95A00] text-white flex items-center justify-center shadow-[0_6px_16px_rgba(249,115,22,0.28)]">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#1C1917]">
                    ExamLoom AI Quiz Generator
                  </h2>
                  <p className="text-xs text-[#78716C]">
                    Powered by ExamLoom-1.5B • Upload slides/notes or type any topic
                  </p>
                </div>
              </div>
              <Badge variant="info">PDF • DOCX • PPTX • TXT • CSV</Badge>
            </div>

            {/* Study Material File Dropzone */}
            <div
              {...getRootProps()}
              className={`rounded-2xl border-2 p-5 text-center transition-all cursor-pointer ${
                isDragActive
                  ? 'border-solid border-[#FF6B00] bg-[#FFF1E6]'
                  : 'border-dashed border-[#FDBA74] bg-[#FFFBF7] hover:border-[#FF6B00]'
              } ${isGenerating ? 'opacity-60 pointer-events-none' : ''}`}
            >
              <input {...getInputProps()} />
              {studyFile ? (
                <div className="flex items-center justify-between gap-3 text-left">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FFF1E6] text-[#FF6B00] flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1C1917] truncate">
                        {studyFile.name}
                      </p>
                      <p className="text-xs text-[#78716C]">
                        {(studyFile.size / 1024).toFixed(1)} KB • Ready for AI extraction
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      setStudyFile(null);
                    }}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#78716C] hover:text-[#E11D48] hover:bg-[#FFE4E6] cursor-pointer shrink-0"
                    aria-label="Remove file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <UploadCloud className="w-7 h-7 text-[#FF6B00] mx-auto" />
                  <p className="text-sm font-semibold text-[#1C1917]">
                    Drop study material (.pdf, .docx, .pptx, .txt, .csv) or click to browse
                  </p>
                  <p className="text-xs text-[#78716C]">
                    Optional if you enter a topic or paste study notes below
                  </p>
                </div>
              )}
            </div>

            {/* Topic & Study Notes */}
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label
                  htmlFor="ai-topic-input"
                  className="block text-xs font-semibold text-[#1C1917] mb-1.5"
                >
                  Topic / Chapter Name
                </label>
                <input
                  id="ai-topic-input"
                  type="text"
                  placeholder="e.g. Operating Systems Process Scheduling, Thermodynamics, Indian Polity"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-4 min-h-11 rounded-xl border border-[#F3E6DC] bg-[#FFFBF7] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDBA74]"
                />
              </div>

              <div>
                <label
                  htmlFor="ai-study-text"
                  className="block text-xs font-semibold text-[#1C1917] mb-1.5"
                >
                  Study Notes / Paragraph Excerpt (Optional)
                </label>
                <textarea
                  id="ai-study-text"
                  rows={3}
                  placeholder="Paste lecture notes or textbook excerpts here..."
                  value={studyText}
                  onChange={(e) => setStudyText(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-[#F3E6DC] bg-[#FFFBF7] text-sm text-[#1C1917] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDBA74]"
                />
              </div>
            </div>

            {/* Question Count & Difficulty Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5 mb-2">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF6B00]" />
                  Question Count (up to 15)
                </label>
                <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#FFF1E6] border border-[#F3E6DC]">
                  {COUNTS.map((c) => {
                    const active = count === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCount(c)}
                        className={`relative min-h-9 rounded-xl text-xs font-bold cursor-pointer z-10 ${
                          active ? 'text-[#EA580C]' : 'text-[#57534E]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="ai-count-pill"
                            transition={panelSpring}
                            className="absolute inset-0 rounded-xl bg-white border border-[#F3E6DC] shadow-xs -z-10"
                          />
                        )}
                        {c} Qs
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-2">
                  Difficulty Level
                </label>
                <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#FFF1E6] border border-[#F3E6DC]">
                  {DIFFICULTIES.map((lvl) => {
                    const active = difficulty === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setDifficulty(lvl)}
                        className={`relative min-h-9 rounded-xl text-xs font-bold capitalize cursor-pointer z-10 ${
                          active ? 'text-[#EA580C]' : 'text-[#57534E]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="ai-diff-pill"
                            transition={panelSpring}
                            className="absolute inset-0 rounded-xl bg-white border border-[#F3E6DC] shadow-xs -z-10"
                          />
                        )}
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-[#FFE4E6] border border-rose-200 text-[#E11D48] text-xs font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isGenerating}
                className="w-full sm:w-auto rounded-full px-7 gap-2"
              >
                <Sparkles className="w-4 h-4" />
                {isGenerating ? 'Generating...' : 'Generate Quiz with AI'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Clean Loading State */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={panelSpring}
            className="glass-panel rounded-3xl p-8 text-center space-y-3"
          >
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF1E6] border border-[#FDBA74]/70 flex items-center justify-center text-[#FF6B00]">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-[#1C1917]">
              ExamLoom AI is crafting your questions...
            </h3>
            <p className="text-xs sm:text-sm text-[#57534E] max-w-md mx-auto">
              Generating {count} {difficulty} MCQs with verified answer keys and explanations.
              First inference after idle may take a few seconds while the GPU container warms up.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Generated MCQs Review & Edit Section */}
      {!isGenerating && generatedQuestions.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={panelSpring}
          className="space-y-4"
        >
          <div className="glass-panel p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {generatedQuestions.length} Questions Crafted
                </Badge>
                {latencySec !== null && (
                  <Badge variant="info" className="tabular-nums">
                    AI Inference: {latencySec.toFixed(1)}s
                  </Badge>
                )}
              </div>
              <input
                type="text"
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder="Quiz Title"
                className="w-full px-3 py-1.5 rounded-xl border border-[#F3E6DC] bg-[#FFFBF7] text-sm sm:text-base font-bold text-[#1C1917] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDBA74]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="md"
                isLoading={isSaving}
                onClick={() => handleSaveQuiz(false)}
                className="rounded-full"
              >
                Save to Library
              </Button>
              <Button
                variant="primary"
                size="md"
                isLoading={isSaving}
                onClick={() => handleSaveQuiz(true)}
                className="rounded-full gap-1.5"
              >
                Save &amp; Start Exam
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {generatedQuestions.map((q, qIdx) => {
            const optionKeys = ['A', 'B', 'C', 'D'].filter(
              (k) => k in (q.options_json || {})
            );
            return (
              <Card key={qIdx} className="rounded-2xl">
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-[#FFF1E6] text-[#EA580C] border border-[#FDBA74]/60 font-bold text-xs flex items-center justify-center">
                        Q{qIdx + 1}
                      </span>
                      {q.difficulty && (
                        <Badge variant="outline" className="capitalize">
                          {q.difficulty}
                        </Badge>
                      )}
                      {q.correct_option && (
                        <Badge variant="success">Key: {q.correct_option}</Badge>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeQuestion(qIdx)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#78716C] hover:text-[#E11D48] hover:bg-[#FFE4E6] cursor-pointer"
                      aria-label="Remove question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    value={q.prompt_text}
                    onChange={(e) =>
                      updateQuestionField(qIdx, { prompt_text: e.target.value })
                    }
                    className="w-full p-3 rounded-xl border border-[#F3E6DC] bg-[#FFFBF7] text-sm font-medium text-[#1C1917] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDBA74]"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {optionKeys.map((optKey) => {
                      const isCorrect = q.correct_option?.toUpperCase() === optKey;
                      return (
                        <div
                          key={optKey}
                          className={`flex items-center gap-2.5 p-2 rounded-xl border ${
                            isCorrect
                              ? 'bg-[#DCFCE7]/75 border-[#16A34A]'
                              : 'bg-[#FFFBF7] border-[#F3E6DC]'
                          }`}
                        >
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            transition={tapSpring}
                            onClick={() =>
                              updateQuestionField(qIdx, {
                                correct_option: optKey,
                                key_source: 'ai',
                              })
                            }
                            className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 cursor-pointer ${
                              isCorrect
                                ? 'bg-[#16A34A] text-white'
                                : 'bg-white border border-[#F3E6DC] text-[#57534E] hover:border-[#FDBA74]'
                            }`}
                            title="Mark as correct option"
                          >
                            {optKey}
                          </motion.button>
                          <input
                            type="text"
                            value={q.options_json[optKey] || ''}
                            onChange={(e) =>
                              updateOptionField(qIdx, optKey, e.target.value)
                            }
                            className="flex-1 bg-transparent text-xs sm:text-sm text-[#1C1917] focus:outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-start gap-2 bg-[#FFF1E6]/70 border border-[#F3E6DC] rounded-xl p-2.5">
                    <Lightbulb className="w-4 h-4 text-[#FF6B00] shrink-0 mt-1" />
                    <input
                      type="text"
                      value={q.explanation || ''}
                      onChange={(e) =>
                        updateQuestionField(qIdx, { explanation: e.target.value })
                      }
                      placeholder="Explanation (optional)"
                      className="flex-1 bg-transparent text-xs text-[#57534E] focus:outline-none"
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </motion.div>
      )}
    </div>
  );
};
