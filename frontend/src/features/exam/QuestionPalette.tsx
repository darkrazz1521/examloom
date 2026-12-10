import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { paletteTileBounce, panelSpring } from '../../lib/motionPresets';
import type { QuestionExamView, SavedAnswer } from '../../types/exam.types';

interface QuestionPaletteProps {
  questions: QuestionExamView[];
  currentIndex: number;
  answers: Record<string, SavedAnswer>;
  onSelectIndex: (index: number) => void;
}

type FilterType = 'all' | 'answered' | 'flagged' | 'unanswered';

export const QuestionPalette: React.FC<QuestionPaletteProps> = ({
  questions,
  currentIndex,
  answers,
  onSelectIndex,
}) => {
  const [filter, setFilter] = useState<FilterType>('all');

  const answeredCount = questions.filter(
    (q) => !!answers[q.id]?.selected_option
  ).length;

  const flaggedCount = questions.filter(
    (q) => !!answers[q.id]?.is_flagged
  ).length;

  const unansweredCount = questions.length - answeredCount;

  const filteredQuestions = questions
    .map((q, idx) => ({ ...q, originalIndex: idx }))
    .filter((q) => {
      const ans = answers[q.id];
      if (filter === 'answered') return !!ans?.selected_option;
      if (filter === 'flagged') return !!ans?.is_flagged;
      if (filter === 'unanswered') return !ans?.selected_option;
      return true;
    });

  return (
    <div className="w-full h-full glass-panel rounded-3xl flex flex-col overflow-hidden">
      {/* Palette Header & Stats */}
      <div className="p-4 border-b border-rose-200/45 bg-white/45">
        <h3 className="font-bold text-sm text-[#1F1722] mb-2.5">
          Question Navigator
        </h3>

        {/* Legend */}
        <div className="grid grid-cols-3 gap-2 text-[11px] font-medium text-[#524455]">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#0F9D6B] shrink-0" />
            <span className="tabular-nums">Answered ({answeredCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#D97706] shrink-0" />
            <span className="tabular-nums">Flagged ({flaggedCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-white border border-rose-200 shrink-0" />
            <span className="tabular-nums">Unvisited ({unansweredCount})</span>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1 mt-3 pt-2.5 border-t border-rose-200/40">
          {(['all', 'answered', 'flagged', 'unanswered'] as FilterType[]).map(
            (tab) => {
              const isSelected = filter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`relative px-2.5 py-1.5 min-h-9 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer z-10 ${
                    isSelected
                      ? 'text-[#A83264]'
                      : 'text-[#524455] hover:text-[#1F1722] hover:bg-white/60'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="palette-filter-pill"
                      transition={panelSpring}
                      className="absolute inset-0 rounded-xl bg-[#FCEBF2] border border-[#F4A9C7]/70 -z-10"
                    />
                  )}
                  {tab}
                </button>
              );
            }
          )}
        </div>
      </div>

      {/* Grid of Numbered Tiles */}
      <div className="flex-1 p-4 overflow-y-auto">
        <div className="grid grid-cols-5 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
          {filteredQuestions.map((q) => {
            const idx = q.originalIndex;
            const ans = answers[q.id];
            const isAnswered = !!ans?.selected_option;
            const isFlagged = !!ans?.is_flagged;
            const isCurrent = currentIndex === idx;

            let bgColor =
              'bg-white/80 border border-rose-200/70 text-[#524455] hover:bg-white hover:border-[#F4A9C7]';
            if (isAnswered) {
              bgColor =
                'bg-[#0F9D6B] border border-[#0F9D6B] text-white shadow-[0_3px_10px_rgba(15,157,107,0.22)]';
            }
            if (isFlagged) {
              bgColor =
                'bg-[#D97706] border border-[#D97706] text-white shadow-[0_3px_10px_rgba(217,119,6,0.22)]';
            }

            return (
              <motion.button
                key={q.id}
                type="button"
                animate={isAnswered || isFlagged ? paletteTileBounce : undefined}
                whileTap={{ scale: 0.94 }}
                onClick={() => onSelectIndex(idx)}
                className={`relative h-10 rounded-xl font-bold text-xs flex items-center justify-center transition-colors cursor-pointer tabular-nums ${bgColor}`}
              >
                {isCurrent && (
                  <motion.span
                    layoutId="palette-active-ring"
                    transition={panelSpring}
                    className="absolute -inset-1 rounded-2xl ring-2 ring-[#C24178] pointer-events-none"
                  />
                )}
                {q.q_index}
                {/* Secondary status dot if both answered AND flagged */}
                {isAnswered && isFlagged && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-white ring-1 ring-[#D97706]" />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
