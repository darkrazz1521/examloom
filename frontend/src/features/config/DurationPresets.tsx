import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';
import { panelSpring } from '../../lib/motionPresets';

interface DurationPresetsProps {
  selectedMinutes: number;
  onSelectMinutes: (mins: number) => void;
  customMinutes: string;
  onCustomMinutesChange: (val: string) => void;
}

const PRESETS = [
  { label: '15m', value: 15 },
  { label: '30m', value: 30 },
  { label: '60m', value: 60 },
];

export const DurationPresets: React.FC<DurationPresetsProps> = ({
  selectedMinutes,
  onSelectMinutes,
  customMinutes,
  onCustomMinutesChange,
}) => {
  const [customActive, setCustomActive] = useState(
    !PRESETS.some((p) => p.value === selectedMinutes)
  );

  const activeSegment = customActive ? 'custom' : String(selectedMinutes);

  return (
    <div className="space-y-3">
      <label className="text-sm font-semibold text-[#1C1917] flex items-center gap-1.5">
        <Clock className="w-4 h-4 text-[#FF6B00]" />
        Exam Duration
      </label>

      {/* Sunset Orange Segmented Control */}
      <div className="grid grid-cols-4 gap-1 p-1.5 rounded-2xl bg-[#FFF1E6] border border-[#F3E6DC]">
        {PRESETS.map((preset) => {
          const isSelected = activeSegment === String(preset.value);
          return (
            <button
              key={preset.value}
              type="button"
              onClick={() => {
                setCustomActive(false);
                onSelectMinutes(preset.value);
                onCustomMinutesChange('');
              }}
              className={`relative min-h-10 px-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer z-10 ${
                isSelected ? 'text-[#EA580C]' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="duration-pill"
                  transition={panelSpring}
                  className="absolute inset-0 rounded-xl bg-white border border-[#F3E6DC] shadow-[0_2px_10px_rgba(249,115,22,0.14)] -z-10"
                />
              )}
              {preset.label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setCustomActive(true)}
          className={`relative min-h-10 px-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer z-10 ${
            activeSegment === 'custom'
              ? 'text-[#EA580C]'
              : 'text-[#57534E] hover:text-[#1C1917]'
          }`}
        >
          {activeSegment === 'custom' && (
            <motion.span
              layoutId="duration-pill"
              transition={panelSpring}
              className="absolute inset-0 rounded-xl bg-white border border-[#F3E6DC] shadow-[0_2px_10px_rgba(249,115,22,0.14)] -z-10"
            />
          )}
          Custom
        </button>
      </div>

      {/* Custom Minutes Input */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <span className="text-xs text-[#78716C]">
          {customActive ? 'Custom duration:' : 'Or custom duration:'}
        </span>
        <div className="relative inline-flex items-center">
          <input
            type="number"
            min="1"
            max="300"
            placeholder="e.g. 45"
            value={customMinutes}
            onFocus={() => setCustomActive(true)}
            onChange={(e) => {
              setCustomActive(true);
              const val = e.target.value;
              onCustomMinutesChange(val);
              const num = parseInt(val, 10);
              if (!isNaN(num) && num > 0) {
                onSelectMinutes(num);
              }
            }}
            className="w-24 px-3 py-1.5 min-h-9 text-sm rounded-xl border border-[#F3E6DC] bg-white text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#FDBA74] tabular-nums"
          />
          <span className="ml-2 text-xs text-[#78716C]">minutes</span>
        </div>
      </div>
    </div>
  );
};
