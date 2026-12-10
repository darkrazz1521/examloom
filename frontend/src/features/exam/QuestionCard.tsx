import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flag, Bookmark, Trash2, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import {
  questionSlideVariants,
  optionCardTap,
  optionStaggerVariants,
  panelSpring,
  tapSpring,
} from '../../lib/motionPresets';
import { Button } from '../../components/ui/Button';
import type { QuestionExamView, SavedAnswer } from '../../types/exam.types';

interface QuestionCardProps {
  question: QuestionExamView;
  totalQuestions: number;
  answerState?: SavedAnswer;
  direction: number; // 1 for next, -1 for prev
  onSelectOption: (option: string) => void;
  onClearOption: () => void;
  onToggleFlag: () => void;
  onNext: () => void;
  onPrev: () => void;
  isFirst: boolean;
  isLast: boolean;
  disabled?: boolean;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  totalQuestions,
  answerState,
  direction,
  onSelectOption,
  onClearOption,
  onToggleFlag,
  onNext,
  onPrev,
  isFirst,
  isLast,
  disabled = false,
}) => {
  const options = question.options_json || {};
  const optionKeys = Object.keys(options).sort();
  const selectedOption = answerState?.selected_option;
  const isFlagged = !!answerState?.is_flagged;

  return (
    <div className="flex-1 flex flex-col h-full glass-panel rounded-3xl overflow-hidden">
      {/* Question Header Strip */}
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#F3E6DC] bg-[#FFFBF7] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-[#FFF1E6] text-[#EA580C] border border-[#FDBA74]/70 font-bold text-xs uppercase tracking-wider tabular-nums">
            Question {question.q_index} of {totalQuestions}
          </span>
          <AnimatePresence>
            {isFlagged && (
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={panelSpring}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] font-semibold text-xs border border-amber-200"
              >
                <Bookmark className="w-3 h-3 fill-current" />
                Marked for Review
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            disabled={disabled}
            onClick={onToggleFlag}
            className={`inline-flex items-center gap-1.5 px-3 min-h-9 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              isFlagged
                ? 'bg-[#D97706] text-white shadow-[0_4px_14px_rgba(217,119,6,0.24)]'
                : 'text-[#57534E] bg-white hover:bg-[#FFF1E6] border border-[#F3E6DC]'
            }`}
          >
            <Flag className={`w-3.5 h-3.5 ${isFlagged ? 'fill-current' : ''}`} />
            {isFlagged ? 'Flagged' : 'Flag for Review'}
          </motion.button>

          {selectedOption && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              whileTap={{ scale: 0.96 }}
              disabled={disabled}
              onClick={onClearOption}
              className="inline-flex items-center gap-1 px-3 min-h-9 rounded-xl text-xs font-semibold text-[#57534E] hover:text-[#E11D48] bg-white hover:bg-[#FFE4E6] border border-[#F3E6DC] transition-colors cursor-pointer"
              title="Clear selection"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </motion.button>
          )}
        </div>
      </div>

      {/* Question Content Area with Directional AnimatePresence */}
      <div className="flex-1 p-5 sm:p-8 overflow-y-auto overflow-x-hidden">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={question.id}
            custom={direction}
            variants={questionSlideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="space-y-6"
          >
            {/* Question Prompt */}
            <h2 className="text-base sm:text-lg font-semibold text-[#1C1917] leading-relaxed">
              {question.prompt_text}
            </h2>

            {/* Staggered Options List */}
            <div className="space-y-3 pt-1">
              {optionKeys.map((key, idx) => {
                const isSelected = selectedOption === key;
                const text = options[key];

                return (
                  <motion.div
                    key={key}
                    custom={idx}
                    variants={optionStaggerVariants}
                    initial="hidden"
                    animate="visible"
                    whileHover={!disabled ? { y: -1 } : undefined}
                    whileTap={!disabled ? optionCardTap : undefined}
                    onClick={() => !disabled && onSelectOption(key)}
                    className={`relative flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all overflow-hidden ${
                      isSelected
                        ? 'border-[#FF6B00] bg-[#FFF1E6] text-[#1C1917] shadow-[0_6px_22px_rgba(249,115,22,0.14)]'
                        : 'border-[#F3E6DC] bg-white hover:bg-[#FFFBF7] hover:border-[#FDBA74] text-[#1C1917] shadow-[0_2px_10px_rgba(28,25,23,0.03)]'
                    } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    {/* Shared layoutId Left Accent Bar */}
                    {isSelected && (
                      <motion.div
                        layoutId="activeOptionBar"
                        transition={panelSpring}
                        className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#FF6B00]"
                      />
                    )}

                    {/* Radio Ring / Animated Checkmark */}
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-[#FF6B00] text-white shadow-xs'
                          : 'bg-[#FFFBF7] text-[#57534E] border border-[#F3E6DC]'
                      }`}
                    >
                      {isSelected ? (
                        <motion.div
                          initial={{ scale: 0.4, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={tapSpring}
                        >
                          <Check className="w-4 h-4 stroke-[2.75]" />
                        </motion.div>
                      ) : (
                        key
                      )}
                    </div>

                    {/* Option Text */}
                    <span className="flex-1 text-sm sm:text-base leading-relaxed break-words">
                      {text}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation Footer */}
      <div className="px-4 sm:px-6 py-4 bg-[#FFFBF7] border-t border-[#F3E6DC] flex items-center justify-between gap-2">
        <Button
          variant="outline"
          size="md"
          disabled={isFirst || disabled}
          onClick={onPrev}
          className="gap-1.5 min-h-10 rounded-full"
        >
          <ArrowLeft className="w-4 h-4" />
          Previous
        </Button>

        <div className="text-xs text-[#78716C] hidden sm:block">
          Press{' '}
          <kbd className="px-1.5 py-0.5 rounded-md bg-white border border-[#F3E6DC] text-[#57534E] font-mono">
            1-4
          </kbd>{' '}
          to select,{' '}
          <kbd className="px-1.5 py-0.5 rounded-md bg-white border border-[#F3E6DC] text-[#57534E] font-mono">
            N/P
          </kbd>{' '}
          to navigate
        </div>

        <Button
          variant="primary"
          size="md"
          disabled={isLast || disabled}
          onClick={onNext}
          className="gap-1.5 min-h-10 rounded-full"
        >
          Next
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};
