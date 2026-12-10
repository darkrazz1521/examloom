import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Play,
  Sliders,
  CheckCircle,
  Shuffle,
  ShieldAlert,
} from 'lucide-react';
import { DurationPresets } from './DurationPresets';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardHeader, CardContent, CardFooter } from '../../components/ui/Card';
import { useExamStore } from '../../stores/useExamStore';
import { api } from '../../lib/apiClient';
import { panelSpring } from '../../lib/motionPresets';
import type { Exam } from '../../types/exam.types';

interface ExamConfigPanelProps {
  exam: Exam;
}

interface SwitchToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

const SwitchToggle: React.FC<SwitchToggleProps> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="w-full flex items-center justify-between gap-3 p-3 min-h-11 rounded-2xl bg-[#FFFBF7] hover:bg-[#FFF1E6]/60 border border-[#F3E6DC] transition-colors cursor-pointer text-left"
  >
    <span className="text-sm font-medium text-[#1C1917]">{label}</span>
    <span
      className={`relative w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
        checked ? 'bg-[#FF6B00]' : 'bg-[#E7DDD5]'
      }`}
    >
      <motion.span
        layout
        transition={panelSpring}
        className={`block w-5 h-5 rounded-full bg-white shadow-sm ${
          checked ? 'ml-auto' : 'mr-auto'
        }`}
      />
    </span>
  </button>
);

export const ExamConfigPanel: React.FC<ExamConfigPanelProps> = ({ exam }) => {
  const navigate = useNavigate();
  const initAttempt = useExamStore((state) => state.initAttempt);

  const [durationMinutes, setDurationMinutes] = useState(30);
  const [customMinutes, setCustomMinutes] = useState('');
  const [markingScheme, setMarkingScheme] = useState<'standard' | 'competitive' | 'custom'>('standard');
  const [marksCorrect, setMarksCorrect] = useState(1.0);
  const [marksWrong, setMarksWrong] = useState(0.0);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSchemeChange = (scheme: 'standard' | 'competitive' | 'custom') => {
    setMarkingScheme(scheme);
    if (scheme === 'standard') {
      setMarksCorrect(1.0);
      setMarksWrong(0.0);
    } else if (scheme === 'competitive') {
      setMarksCorrect(4.0);
      setMarksWrong(1.0);
    }
  };

  const handleStartExam = async () => {
    setIsStarting(true);
    setError(null);
    try {
      const config = {
        duration_sec: durationMinutes * 60,
        marks_correct: marksCorrect,
        marks_wrong: marksWrong,
        shuffle_questions: shuffleQuestions,
        shuffle_options: shuffleOptions,
      };

      const startData = await api.startAttempt(exam.id, config);

      initAttempt({
        attemptId: startData.id,
        examId: startData.exam_id,
        examTitle: startData.exam_title,
        durationSec: startData.duration_sec,
        marksCorrect: startData.marks_correct,
        marksWrong: startData.marks_wrong,
        startedAt: startData.started_at,
        expiresAt: startData.expires_at,
        serverNow: startData.server_now,
        questions: startData.questions,
        savedAnswers: startData.saved_answers,
      });

      navigate(`/exams/${exam.id}/take`);
    } catch (err: any) {
      console.error('Failed to start attempt:', err);
      setError(err?.response?.data?.detail || 'Failed to start exam. Please try again.');
    } finally {
      setIsStarting(false);
    }
  };

  const schemes: Array<{ id: 'standard' | 'competitive' | 'custom'; title: string; desc: string }> = [
    { id: 'standard', title: 'Standard (+1 / 0)', desc: '1 mark correct, 0 penalty' },
    { id: 'competitive', title: 'Competitive (+4 / -1)', desc: '4 marks correct, -1 wrong' },
    { id: 'custom', title: 'Custom Marking', desc: 'Set custom values' },
  ];

  return (
    <div className="w-full max-w-2xl mx-auto my-6 sm:my-8">
      <Card className="rounded-3xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FFF1E6] border border-[#FDBA74]/70 flex items-center justify-center text-[#FF6B00]">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#1C1917]">
                Exam Configuration
              </h2>
              <p className="text-xs text-[#78716C]">
                Configure timing, grading rules, and randomization before starting.
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          {/* Test Info Pill */}
          <div className="p-3.5 rounded-2xl bg-[#FFF1E6] border border-[#FDBA74]/60 flex items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="min-w-0">
              <span className="font-bold text-[#1C1917] truncate">
                {exam.title}
              </span>
              <span className="text-[#57534E] ml-2">
                ({exam.total_questions} Questions)
              </span>
            </div>
            <Badge variant="info" className="uppercase tracking-wider shrink-0">
              {exam.source_type}
            </Badge>
          </div>

          {/* Duration Presets */}
          <DurationPresets
            selectedMinutes={durationMinutes}
            onSelectMinutes={setDurationMinutes}
            customMinutes={customMinutes}
            onCustomMinutesChange={setCustomMinutes}
          />

          <hr className="border-[#F3E6DC]" />

          {/* Marking Rules */}
          <div className="space-y-3">
            <label className="text-sm font-semibold text-[#1C1917] flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-[#16A34A]" />
              Marking Scheme &amp; Negative Marking
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-2xl bg-[#FFF1E6] border border-[#F3E6DC]">
              {schemes.map((scheme) => {
                const isSelected = markingScheme === scheme.id;
                return (
                  <button
                    key={scheme.id}
                    type="button"
                    onClick={() => handleSchemeChange(scheme.id)}
                    className={`relative p-3 min-h-11 rounded-xl text-left transition-colors cursor-pointer z-10 ${
                      isSelected ? 'text-[#1C1917]' : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="marking-pill"
                        transition={panelSpring}
                        className="absolute inset-0 rounded-xl bg-white border border-[#F3E6DC] shadow-[0_2px_12px_rgba(249,115,22,0.14)] -z-10"
                      />
                    )}
                    <div className="font-bold text-xs text-[#1C1917]">
                      {scheme.title}
                    </div>
                    <div className="text-[11px] text-[#78716C] mt-0.5">
                      {scheme.desc}
                    </div>
                  </button>
                );
              })}
            </div>

            {markingScheme === 'custom' && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={panelSpring}
                className="flex flex-wrap items-center gap-4 pt-2"
              >
                <div>
                  <label className="block text-xs text-[#78716C] mb-1">
                    Marks per Correct:
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={marksCorrect}
                    onChange={(e) => setMarksCorrect(parseFloat(e.target.value) || 0)}
                    className="w-24 px-3 py-1.5 min-h-9 text-sm rounded-xl border border-[#F3E6DC] bg-white text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#FDBA74]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#78716C] mb-1">
                    Penalty per Wrong:
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    value={marksWrong}
                    onChange={(e) => setMarksWrong(parseFloat(e.target.value) || 0)}
                    className="w-24 px-3 py-1.5 min-h-9 text-sm rounded-xl border border-[#F3E6DC] bg-white text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#FDBA74]"
                  />
                </div>
              </motion.div>
            )}
          </div>

          <hr className="border-[#F3E6DC]" />

          {/* Randomization Toggles */}
          <div className="space-y-3">
            <label className="text-sm font-semibold text-[#1C1917] flex items-center gap-1.5">
              <Shuffle className="w-4 h-4 text-[#FF6B00]" />
              Randomization Options
            </label>

            <div className="space-y-2.5">
              <SwitchToggle
                checked={shuffleQuestions}
                onChange={setShuffleQuestions}
                label="Shuffle Question Order"
              />
              <SwitchToggle
                checked={shuffleOptions}
                onChange={setShuffleOptions}
                label="Shuffle Options Order (A-D)"
              />
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-[#FFE4E6] border border-rose-200 text-[#E11D48] text-xs font-medium flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-wrap justify-between items-center gap-3">
          <Button
            variant="ghost"
            size="md"
            onClick={() => navigate('/dashboard')}
            className="rounded-full"
          >
            Back to Dashboard
          </Button>

          <Button
            variant="primary"
            size="lg"
            onClick={handleStartExam}
            isLoading={isStarting}
            className="w-full sm:w-auto rounded-full font-semibold px-8"
          >
            <Play className="w-4 h-4 mr-2 fill-current" />
            Start Timed Exam
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};
