import type { TargetAndTransition, Transition, Variants } from 'framer-motion';

/**
 * Apple-inspired Liquid Glass Spring Physics & GPU-Composited Presets
 */
export const panelSpring: Transition = {
  type: 'spring',
  stiffness: 340,
  damping: 30,
  mass: 0.9,
};

export const tapSpring: Transition = {
  type: 'spring',
  stiffness: 450,
  damping: 32,
};

export const pageTransitionVariants: Variants = {
  initial: {
    opacity: 0,
    y: 12,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.28,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: {
      duration: 0.18,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
  },
};

export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.03,
    },
  },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: panelSpring,
  },
};

export const cardHoverLift: TargetAndTransition = {
  y: -2,
  transition: panelSpring,
};

export const buttonTap: TargetAndTransition = {
  scale: 0.98,
  transition: tapSpring,
};

export const dropzoneSpring: TargetAndTransition = {
  scale: 1.015,
  transition: panelSpring,
};

export const optionCardTap: TargetAndTransition = {
  scale: 0.985,
  transition: tapSpring,
};

export const optionStaggerVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      ...panelSpring,
      delay: i * 0.035,
    },
  }),
};

export const questionSlideVariants: Variants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 36 : -36,
    opacity: 0,
    scale: 0.985,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.26,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -36 : 36,
    opacity: 0,
    scale: 0.985,
    transition: {
      duration: 0.2,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
  }),
};

export const paletteTileBounce: TargetAndTransition = {
  scale: [1, 1.12, 1],
  transition: {
    duration: 0.24,
    ease: 'easeOut',
  },
};

export const timerUrgencyPulse: TargetAndTransition = {
  opacity: [1, 0.68, 1],
  scale: [1, 1.02, 1],
  transition: {
    duration: 1.2,
    repeat: Infinity,
    ease: 'easeInOut',
  },
};
