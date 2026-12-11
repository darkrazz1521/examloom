import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText,
  FileSpreadsheet,
  FileCheck2,
  Play,
  Calendar,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { cardHoverLift, panelSpring } from '../../lib/motionPresets';
import type { Exam } from '../../types/exam.types';

interface ExamHistoryCardProps {
  exam: Exam;
  onDelete?: (id: string) => void;
}

export const ExamHistoryCard: React.FC<ExamHistoryCardProps> = ({
  exam,
  onDelete,
}) => {
  const getSourceBadge = () => {
    switch (exam.source_type) {
      case 'pdf':
        return (
          <Badge variant="danger" className="gap-1">
            <FileText className="w-3 h-3 text-[#E11D48]" />
            PDF
          </Badge>
        );
      case 'csv':
        return (
          <Badge variant="success" className="gap-1">
            <FileSpreadsheet className="w-3 h-3 text-[#16A34A]" />
            CSV
          </Badge>
        );
      case 'docx':
        return (
          <Badge variant="info" className="gap-1">
            <FileCheck2 className="w-3 h-3 text-[#FF6B00]" />
            DOCX
          </Badge>
        );
      case 'ai':
        return (
          <Badge variant="info" className="gap-1">
            <FileCheck2 className="w-3 h-3 text-[#FF6B00]" />
            AI QUIZ
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="uppercase gap-1">
            <FileText className="w-3 h-3 text-[#78716C]" />
            {exam.source_type}
          </Badge>
        );
    }
  };

  const formattedDate = new Date(exam.created_at).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, y: -6 }}
      whileHover={cardHoverLift}
      transition={panelSpring}
      className="h-full"
    >
      <Card className="h-full flex flex-col hover:border-[#FDBA74] hover:shadow-[0_14px_36px_rgba(249,115,22,0.14)] transition-all">
        <CardContent className="p-6 flex-1 flex flex-col">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {getSourceBadge()}
                {exam.has_answer_key ? (
                  <Badge variant="success" className="gap-1 text-[11px]">
                    <CheckCircle2 className="w-3 h-3" />
                    Key Detected
                  </Badge>
                ) : (
                  <Badge variant="warning" className="text-[11px]">
                    Manual Key Needed
                  </Badge>
                )}
              </div>

              <h3 className="font-bold text-base text-[#1C1917] truncate">
                {exam.title}
              </h3>
            </div>

            {onDelete && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => onDelete(exam.id)}
                className="text-[#78716C] hover:text-[#E11D48] min-w-10 min-h-10 flex items-center justify-center rounded-xl hover:bg-[#FFE4E6] transition-colors shrink-0 cursor-pointer"
                title="Delete Exam"
                aria-label="Delete Exam"
              >
                <Trash2 className="w-4 h-4" />
              </motion.button>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between text-xs text-[#78716C] pt-3 border-t border-[#F3E6DC] mb-4">
            <span className="px-2.5 py-1 rounded-full bg-[#FFFBF7] border border-[#F3E6DC] font-semibold text-[#57534E]">
              {exam.total_questions} Questions
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {formattedDate}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link to={`/exams/${exam.id}/setup`} className="w-full">
              <Button variant="primary" size="md" className="w-full rounded-full min-h-10 gap-2">
                <Play className="w-3.5 h-3.5 fill-current" />
                Configure &amp; Start
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};
