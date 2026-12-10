import React from 'react';
import { Send, BookOpen } from 'lucide-react';
import { CountdownTimer } from './CountdownTimer';
import { Button } from '../../components/ui/Button';
import { Progress } from '../../components/ui/Progress';

interface ExamTopBarProps {
  title: string;
  totalQuestions: number;
  answeredCount: number;
  formattedTime: string;
  isUrgent: boolean;
  isCritical: boolean;
  onSubmitClick: () => void;
  isSubmitting: boolean;
}

export const ExamTopBar: React.FC<ExamTopBarProps> = ({
  title,
  totalQuestions,
  answeredCount,
  formattedTime,
  isUrgent,
  isCritical,
  onSubmitClick,
  isSubmitting,
}) => {
  const progressPercent =
    totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;

  return (
    <header className="sticky top-0 z-30 glass-header safe-area-top">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-16 py-2 flex items-center justify-between gap-3">
        {/* Left: Title & Progress Fraction */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-linear-to-br from-[#FF7A18] to-[#F95A00] flex items-center justify-center text-white shadow-[0_4px_14px_rgba(249,115,22,0.28)] shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-sm sm:text-base text-[#1C1917] truncate">
              {title}
            </h1>
            <div className="flex items-center gap-2 text-xs text-[#78716C] tabular-nums">
              <span>
                Answered <span className="font-bold text-[#1C1917]">{answeredCount}</span> of {totalQuestions}
              </span>
              <span className="hidden sm:inline">•</span>
              <span className="hidden sm:inline font-mono font-semibold text-[#EA580C]">
                {Math.round(progressPercent)}%
              </span>
            </div>
          </div>
        </div>

        {/* Center: Progress Bar */}
        <div className="hidden md:block w-48 lg:w-64">
          <Progress value={progressPercent} className="h-2.5" />
        </div>

        {/* Right: Countdown Timer & Submit CTA */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <CountdownTimer
            formattedTime={formattedTime}
            isUrgent={isUrgent}
            isCritical={isCritical}
          />

          <Button
            variant="primary"
            size="md"
            onClick={onSubmitClick}
            isLoading={isSubmitting}
            className="min-h-10 rounded-full font-semibold px-4 sm:px-5"
          >
            <Send className="w-4 h-4 mr-1.5" />
            <span className="hidden sm:inline">Submit Test</span>
            <span className="sm:hidden">Submit</span>
          </Button>
        </div>
      </div>
    </header>
  );
};
