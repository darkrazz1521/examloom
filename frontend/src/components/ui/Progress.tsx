import React from 'react';
import * as ProgressPrimitive from '@radix-ui/react-progress';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { panelSpring } from '../../lib/motionPresets';

export interface ProgressProps extends React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> {
  indicatorClassName?: string;
}

export const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  ProgressProps
>(({ className, value = 0, indicatorClassName, ...props }, ref) => {
  const clamped = Math.min(100, Math.max(0, value || 0));

  return (
    <ProgressPrimitive.Root
      ref={ref}
      value={clamped}
      className={twMerge(
        clsx(
          'relative h-2 w-full overflow-hidden rounded-full bg-[#FFF1E6] border border-[#F3E6DC]',
          className
        )
      )}
      {...props}
    >
      <motion.div
        className={twMerge(
          clsx(
            'h-full w-full origin-left rounded-full bg-linear-to-r from-[#FF7A18] to-[#F95A00]',
            indicatorClassName
          )
        )}
        initial={false}
        animate={{ scaleX: clamped / 100 }}
        transition={panelSpring}
      />
    </ProgressPrimitive.Root>
  );
});

Progress.displayName = ProgressPrimitive.Root.displayName;
