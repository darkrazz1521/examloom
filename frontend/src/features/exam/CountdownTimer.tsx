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
      className={`inline-flex items-center gap-2 px-3.5 min-h-10 rounded-full border font-mono font-bold text-sm tracking-wide tabular-nums select-none transition-colors ${
        isCritical
          ? 'bg-[#FFE4E6] border-[#E11D48]/60 text-[#E11D48] ring-2 ring-rose-300 shadow-[0_4px_16px_rgba(225,29,72,0.18)]'
          : isUrgent
          ? 'bg-[#FEF3C7] border-amber-300 text-[#B45309] shadow-xs'
          : 'bg-white border-[#F3E6DC] text-[#1C1917] shadow-[0_2px_12px_rgba(249,115,22,0.08)]'
      }`}
    >
      {isCritical || isUrgent ? (
        <AlertTriangle className={`w-4 h-4 ${isCritical ? 'text-[#E11D48]' : 'text-[#D97706]'}`} />
      ) : (
        <Clock className="w-4 h-4 text-[#FF6B00]" />
      )}
      <span>{formattedTime}</span>
    </motion.div>
  );
};
