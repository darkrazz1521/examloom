import type { TargetAndTransition, Transition, Variants } from 'framer-motion';

/**
 * Sunset Orange & Warm Cream Motion System (GPU-Composited Springs)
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

export const celebrationSpring: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 22,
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
  hidden: { opacity: 0, y: 14, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: panelSpring,
  },
};

export const scrollRevealVariants: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: panelSpring,
  },
};

export const cardHoverLift: TargetAndTransition = {
  y: -3,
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
  scale: 0.98,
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
    x: direction > 0 ? 40 : -40,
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
    x: direction > 0 ? -40 : 40,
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
  opacity: [1, 0.72, 1],
  scale: [1, 1.025, 1],
  transition: {
    duration: 1.15,
    repeat: Infinity,
    ease: 'easeInOut',
  },
};

export const heroFloatAnimation: TargetAndTransition = {
  y: [0, -8, 0],
  transition: {
    duration: 5.5,
    repeat: Infinity,
    ease: 'easeInOut',
  },
};
