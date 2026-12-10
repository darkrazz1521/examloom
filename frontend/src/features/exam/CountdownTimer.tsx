import React from 'react';
import { motion } from 'framer-motion';
import { Clock, AlertTriangle } from 'lucide-react';
import { timerUrgencyPulse } from '../../lib/motionPresets';

interface CountdownTimerProps {
  formattedTime: string;
  isUrgent: boolean; // < 5 mins
  isCritical: boolean; // < 60s
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  formattedTime,
  isUrgent,
  isCritical,
}) => {
  return (
    <motion.div
      animate={isCritical ? timerUrgencyPulse : undefined}
      className={`inline-flex items-center gap-2 px-3.5 min-h-10 rounded-xl border font-mono font-bold text-sm tracking-wide tabular-nums select-none transition-colors backdrop-blur-md ${
        isCritical
          ? 'bg-[#FFF1F4]/95 border-[#DC2658]/50 text-[#DC2658] ring-2 ring-[#F4A9C7]/70 shadow-[0_4px_16px_rgba(220,38,88,0.16)]'
          : isUrgent
          ? 'bg-[#FFFBEB]/95 border-amber-300 text-[#D97706] shadow-xs'
          : 'bg-white/85 border-rose-200/70 text-[#1F1722] shadow-[0_2px_12px_rgba(157,60,99,0.06)]'
      }`}
    >
      {isCritical || isUrgent ? (
        <AlertTriangle className={`w-4 h-4 ${isCritical ? 'text-[#DC2658]' : 'text-[#D97706]'}`} />
      ) : (
        <Clock className="w-4 h-4 text-[#C24178]" />
      )}
      <span>{formattedTime}</span>
    </motion.div>
  );
};
