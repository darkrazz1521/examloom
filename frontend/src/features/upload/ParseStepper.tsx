import React from 'react';
import { motion } from 'framer-motion';
import { Loader2, AlertCircle } from 'lucide-react';
import { panelSpring } from '../../lib/motionPresets';

interface ParseStepperProps {
  currentStage: 'idle' | 'uploading' | 'extracting' | 'detecting_keys' | 'completed' | 'error';
  errorMessage?: string | null;
}

const STAGES = [
  { id: 'uploading', label: 'Uploading Document' },
  { id: 'extracting', label: 'Extracting Questions' },
  { id: 'detecting_keys', label: '4-Tier Key Detection' },
  { id: 'completed', label: 'Ready for Review' },
];

export const ParseStepper: React.FC<ParseStepperProps> = ({
  currentStage,
  errorMessage,
}) => {
  if (currentStage === 'idle') return null;

  const getStageIndex = (stage: string) => {
    switch (stage) {
      case 'uploading':
        return 0;
      case 'extracting':
        return 1;
      case 'detecting_keys':
        return 2;
      case 'completed':
        return 3;
      default:
        return -1;
    }
  };

  const activeIndex = getStageIndex(currentStage);
  const progressFraction =
    currentStage === 'completed'
      ? 1
      : activeIndex >= 0
      ? activeIndex / (STAGES.length - 1)
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={panelSpring}
      className="w-full max-w-2xl mx-auto my-6 p-4 sm:p-6 glass-panel rounded-2xl overflow-hidden"
    >
      <h3 className="text-xs font-bold uppercase tracking-wider text-[#7E6E82] mb-6 text-center">
        Document Ingestion Pipeline
      </h3>

      <div className="grid grid-cols-2 gap-4 sm:flex sm:items-start sm:justify-between relative">
        {/* Background Connecting Line (desktop/tablet) */}
        <div className="hidden sm:block absolute left-10 right-10 top-5 h-1 rounded-full bg-rose-100/90 z-0 overflow-hidden">
          <motion.div
            className="h-full w-full origin-left rounded-full bg-linear-to-r from-[#C24178] to-[#0F9D6B] shadow-[0_0_12px_rgba(194,65,120,0.45)]"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: progressFraction }}
            transition={panelSpring}
          />
        </div>

        {STAGES.map((stage, idx) => {
          const isDone = activeIndex > idx || currentStage === 'completed';
          const isCurrent = activeIndex === idx && currentStage !== 'error';
          const isError = currentStage === 'error' && activeIndex === idx;

          return (
            <div
              key={stage.id}
              className="flex flex-col items-center relative z-10 flex-1"
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300 ${
                  isDone
                    ? 'bg-[#0F9D6B] text-white shadow-[0_6px_18px_rgba(15,157,107,0.28)]'
                    : isCurrent
                    ? 'bg-[#C24178] text-white ring-4 ring-[#F4A9C7]/60 shadow-[0_6px_18px_rgba(194,65,120,0.28)]'
                    : isError
                    ? 'bg-[#DC2658] text-white'
                    : 'bg-white/85 text-[#7E6E82] border border-rose-200/70'
                }`}
              >
                {isDone ? (
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <motion.path
                      d="M5 13l4 4L19 7"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                    />
                  </svg>
                ) : isCurrent ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : isError ? (
                  <AlertCircle className="w-5 h-5" />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </div>
              <span
                className={`mt-2 text-[11px] sm:text-xs font-medium text-center leading-tight ${
                  isDone || isCurrent
                    ? 'text-[#1F1722] font-semibold'
                    : 'text-[#7E6E82]'
                }`}
              >
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>

      {errorMessage && (
        <div className="mt-6 p-4 rounded-xl bg-[#FFF1F4]/90 border border-rose-200 text-[#DC2658] text-sm font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </motion.div>
  );
};
