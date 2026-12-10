import React from 'react';
import { motion } from 'framer-motion';

export const AmbientBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 overflow-hidden pointer-events-none z-0 no-print"
    >
      {/* Top-left warm blush rose orb */}
      <motion.div
        animate={{
          x: [0, 28, -12, 0],
          y: [0, 18, -14, 0],
          scale: [1, 1.05, 0.97, 1],
        }}
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -top-32 -left-24 w-[32rem] h-[32rem] rounded-full blur-3xl will-change-transform"
        style={{ background: 'rgba(244, 182, 206, 0.28)' }}
      />

      {/* Top-right soft peach petal orb */}
      <motion.div
        animate={{
          x: [0, -24, 16, 0],
          y: [0, 22, -10, 0],
          scale: [1, 0.96, 1.04, 1],
        }}
        transition={{
          duration: 26,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-12 -right-28 w-[30rem] h-[30rem] rounded-full blur-3xl will-change-transform"
        style={{ background: 'rgba(253, 224, 214, 0.25)' }}
      />

      {/* Bottom-center soft lavender-rose orb */}
      <motion.div
        animate={{
          x: [0, 20, -20, 0],
          y: [0, -20, 14, 0],
          scale: [1, 1.04, 0.98, 1],
        }}
        transition={{
          duration: 28,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -bottom-36 left-1/3 w-[34rem] h-[34rem] rounded-full blur-3xl will-change-transform"
        style={{ background: 'rgba(232, 213, 245, 0.22)' }}
      />
    </div>
  );
};
