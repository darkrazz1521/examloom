import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';
import { CheckCircle2, Bookmark, HelpCircle, AlertCircle } from 'lucide-react';

interface SubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting: boolean;
  totalQuestions: number;
  answeredCount: number;
  flaggedCount: number;
}

export const SubmitModal: React.FC<SubmitModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting,
  totalQuestions,
  answeredCount,
  flaggedCount,
}) => {
  const unansweredCount = totalQuestions - answeredCount;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-[#FF6B00]" />
            Ready to Submit Exam?
          </DialogTitle>
          <DialogDescription>
            Review your progress summary before final submission. Once submitted, your answers will be graded atomically.
          </DialogDescription>
        </DialogHeader>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3 my-2">
          <div className="p-3.5 rounded-2xl bg-[#DCFCE7]/85 border border-emerald-200 text-center">
            <div className="flex items-center justify-center text-[#16A34A] mb-1">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="text-xl font-bold text-[#16A34A] tabular-nums">
              {answeredCount}
            </div>
            <div className="text-[11px] font-semibold text-[#57534E]">
              Answered
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FEF3C7]/85 border border-amber-200 text-center">
            <div className="flex items-center justify-center text-[#D97706] mb-1">
              <Bookmark className="w-5 h-5 fill-current" />
            </div>
            <div className="text-xl font-bold text-[#D97706] tabular-nums">
              {flaggedCount}
            </div>
            <div className="text-[11px] font-semibold text-[#57534E]">
              Flagged
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FFF1E6] border border-[#FDBA74]/60 text-center">
            <div className="flex items-center justify-center text-[#78716C] mb-1">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="text-xl font-bold text-[#1C1917] tabular-nums">
              {unansweredCount}
            </div>
            <div className="text-[11px] font-semibold text-[#57534E]">
              Unanswered
            </div>
          </div>
        </div>

        {unansweredCount > 0 && (
          <p className="text-xs text-[#B45309] font-semibold bg-[#FEF3C7] border border-amber-200 rounded-xl px-3 py-2">
            You still have {unansweredCount} unattempted question{unansweredCount > 1 ? 's' : ''}.
          </p>
        )}

        <DialogFooter>
          <Button
            variant="ghost"
            className="rounded-full"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Return to Exam
          </Button>

          <Button
            variant="primary"
            className="rounded-full"
            onClick={onConfirm}
            isLoading={isSubmitting}
          >
            Confirm &amp; Finish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
