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
                stroke="#FCEBF2"
                strokeWidth="12"
                fill="transparent"
              />
              {/* Progress ring with sweep */}
              <motion.circle
                cx="80"
                cy="80"
                r={radius}
                stroke="#C24178"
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
              <span className="text-2xl font-extrabold text-[#1F1722] tabular-nums">
                {displayPct}%
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#7E6E82]">
                Score
              </span>
            </div>
          </div>

          <div className="text-center sm:text-left">
            <span className="text-xs font-bold uppercase tracking-wider text-[#C24178] px-3 py-1 rounded-full bg-[#FCEBF2] border border-[#F4A9C7]/60">
              Exam Performance Report
            </span>
            <h1 className="text-2xl font-black text-[#1F1722] mt-2.5 tracking-tight">
              {report.exam_title}
            </h1>
            <p className="text-sm text-[#524455] mt-1 tabular-nums">
              Completed in {report.time_taken_formatted} of {report.allotted_time_formatted} allotted
            </p>
          </div>
        </div>

        {/* Right: Staggered Frosted KPI Strip */}
        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto"
        >
          {/* Total Marks */}
          <motion.div
            variants={staggerItemVariants}
            className="p-3.5 rounded-2xl bg-white/80 border border-white text-center shadow-[0_4px_16px_rgba(157,60,99,0.05)]"
          >
            <div className="flex items-center justify-center text-[#C24178] mb-1">
              <Award className="w-4 h-4" />
            </div>
            <div className="text-lg font-bold text-[#1F1722] tabular-nums">
              {report.total_score} / {report.max_score}
            </div>
            <div className="text-[11px] font-semibold text-[#7E6E82]">
              Marks Earned
            </div>
          </motion.div>

          {/* Accuracy */}
          <motion.div
            variants={staggerItemVariants}
            className="p-3.5 rounded-2xl bg-white/80 border border-white text-center shadow-[0_4px_16px_rgba(157,60,99,0.05)]"
          >
            <div className="flex items-center justify-center text-[#0F9D6B] mb-1">
              <Target className="w-4 h-4" />
            </div>
            <div className="text-lg font-bold text-[#0F9D6B] tabular-nums">
              {displayAcc}%
            </div>
            <div className="text-[11px] font-semibold text-[#7E6E82]">
              Accuracy
            </div>
          </motion.div>

          {/* Correct */}
          <motion.div
            variants={staggerItemVariants}
            className="p-3.5 rounded-2xl bg-[#ECFDF5]/85 border border-emerald-200/80 text-center"
          >
            <div className="flex items-center justify-center text-[#0F9D6B] mb-1">
              <CheckCircle className="w-4 h-4" />
            </div>
            <div className="text-lg font-bold text-[#0F9D6B] tabular-nums">
              {report.correct_count}
            </div>
            <div className="text-[11px] font-semibold text-[#524455]">
              Correct
            </div>
          </motion.div>

          {/* Wrong */}
          <motion.div
            variants={staggerItemVariants}
            className="p-3.5 rounded-2xl bg-[#FFF1F4]/90 border border-rose-200/80 text-center"
          >
            <div className="flex items-center justify-center text-[#DC2658] mb-1">
              <XCircle className="w-4 h-4" />
            </div>
            <div className="text-lg font-bold text-[#DC2658] tabular-nums">
              {report.wrong_count}
            </div>
            <div className="text-[11px] font-semibold text-[#524455]">
              Incorrect
            </div>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
};
