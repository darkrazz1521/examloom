import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, animate } from 'framer-motion';
import { CheckCircle, XCircle, Award, Target } from 'lucide-react';
import {
  staggerContainerVariants,
  staggerItemVariants,
  panelSpring,
} from '../../lib/motionPresets';
import type { FullReportResponse } from '../../types/exam.types';

interface ScoreHeroCardProps {
  report: FullReportResponse;
}

export const ScoreHeroCard: React.FC<ScoreHeroCardProps> = ({ report }) => {
  const percentage = Math.min(
    100,
    Math.max(
      0,
      report.max_score > 0
        ? Math.round((report.total_score / report.max_score) * 100)
        : 0
    )
  );

  const scoreCount = useMotionValue(0);
  const accuracyCount = useMotionValue(0);
  const [displayPct, setDisplayPct] = useState(0);
  const [displayAcc, setDisplayAcc] = useState(0);

  useEffect(() => {
    const c1 = animate(scoreCount, percentage, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplayPct(Math.round(latest)),
    });
    const c2 = animate(accuracyCount, report.accuracy_percentage, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplayAcc(Math.round(latest * 10) / 10),
    });
    return () => {
      c1.stop();
      c2.stop();
    };
  }, [percentage, report.accuracy_percentage, scoreCount, accuracyCount]);

  // SVG Circular progress values
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * percentage) / 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={panelSpring}
      className="w-full glass-panel rounded-3xl p-6 sm:p-8"
    >
      <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
        {/* Left: Radial Score Ring & Title */}
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
            <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 160 160">
              {/* Background ring */}
              <circle
                cx="80"
                cy="80"
                r={radius}
                stroke="#FFF1E6"
                strokeWidth="12"
                fill="transparent"
              />
              {/* Progress ring with sweep */}
              <motion.circle
                cx="80"
                cy="80"
                r={radius}
                stroke="#FF6B00"
                strokeWidth="12"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>

            {/* Score in center of ring */}
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-extrabold text-[#1C1917] tabular-nums">
                {displayPct}%
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                Score
              </span>
            </div>
          </div>

          <div className="text-center sm:text-left">
            <span className="text-xs font-bold uppercase tracking-wider text-[#EA580C] px-3 py-1 rounded-full bg-[#FFF1E6] border border-[#FDBA74]/60">
              Exam Performance Report
            </span>
            <h1 className="text-2xl font-black text-[#1C1917] mt-2.5 tracking-tight">
              {report.exam_title}
            </h1>
            <p className="text-sm text-[#57534E] mt-1 tabular-nums">
              Completed in {report.time_taken_formatted} of {report.allotted_time_formatted} allotted
            </p>
          </div>
        </div>

        {/* Right: Staggered KPI Strip */}
        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto"
        >
          {/* Total Marks */}
          <motion.div
            variants={staggerItemVariants}
            className="p-3.5 rounded-2xl bg-[#FFFBF7] border border-[#F3E6DC] text-center shadow-[0_4px_14px_rgba(249,115,22,0.06)]"
          >
            <div className="flex items-center justify-center text-[#FF6B00] mb-1">
              <Award className="w-4 h-4" />
            </div>
            <div className="text-lg font-bold text-[#1C1917] tabular-nums">
              {report.total_score} / {report.max_score}
            </div>
            <div className="text-[11px] font-semibold text-[#78716C]">
              Marks Earned
            </div>
          </motion.div>

          {/* Accuracy */}
          <motion.div
            variants={staggerItemVariants}
            className="p-3.5 rounded-2xl bg-[#FFFBF7] border border-[#F3E6DC] text-center shadow-[0_4px_14px_rgba(249,115,22,0.06)]"
          >
            <div className="flex items-center justify-center text-[#16A34A] mb-1">
              <Target className="w-4 h-4" />
            </div>
            <div className="text-lg font-bold text-[#16A34A] tabular-nums">
              {displayAcc}%
            </div>
            <div className="text-[11px] font-semibold text-[#78716C]">
              Accuracy
            </div>
          </motion.div>

          {/* Correct */}
          <motion.div
            variants={staggerItemVariants}
            className="p-3.5 rounded-2xl bg-[#DCFCE7]/80 border border-emerald-200 text-center"
          >
            <div className="flex items-center justify-center text-[#16A34A] mb-1">
              <CheckCircle className="w-4 h-4" />
            </div>
            <div className="text-lg font-bold text-[#16A34A] tabular-nums">
              {report.correct_count}
            </div>
            <div className="text-[11px] font-semibold text-[#57534E]">
              Correct
            </div>
          </motion.div>

          {/* Wrong */}
          <motion.div
            variants={staggerItemVariants}
            className="p-3.5 rounded-2xl bg-[#FFE4E6]/85 border border-rose-200 text-center"
          >
            <div className="flex items-center justify-center text-[#E11D48] mb-1">
              <XCircle className="w-4 h-4" />
            </div>
            <div className="text-lg font-bold text-[#E11D48] tabular-nums">
              {report.wrong_count}
            </div>
            <div className="text-[11px] font-semibold text-[#57534E]">
              Incorrect
            </div>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
};
