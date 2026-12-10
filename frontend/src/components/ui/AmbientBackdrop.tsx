import React from 'react';
import { motion } from 'framer-motion';

export const AmbientBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 overflow-hidden pointer-events-none z-0 no-print"
    >
      {/* Top-left warm apricot orb */}
      <motion.div
        animate={{
          x: [0, 26, -10, 0],
          y: [0, 16, -12, 0],
          scale: [1, 1.05, 0.97, 1],
        }}
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -top-32 -left-24 w-[32rem] h-[32rem] rounded-full blur-3xl will-change-transform"
        style={{ background: 'rgba(255, 138, 51, 0.14)' }}
      />

      {/* Top-right soft peach glow */}
      <motion.div
        animate={{
          x: [0, -22, 14, 0],
          y: [0, 20, -8, 0],
          scale: [1, 0.96, 1.04, 1],
        }}
        transition={{
          duration: 26,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-10 -right-28 w-[30rem] h-[30rem] rounded-full blur-3xl will-change-transform"
        style={{ background: 'rgba(255, 214, 170, 0.22)' }}
      />

      {/* Bottom-center soft golden cream halo */}
      <motion.div
        animate={{
          x: [0, 18, -18, 0],
          y: [0, -18, 12, 0],
          scale: [1, 1.04, 0.98, 1],
        }}
        transition={{
          duration: 28,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -bottom-36 left-1/3 w-[34rem] h-[34rem] rounded-full blur-3xl will-change-transform"
        style={{ background: 'rgba(254, 215, 170, 0.20)' }}
      />
    </div>
  );
};
