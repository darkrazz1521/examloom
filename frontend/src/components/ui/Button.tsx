import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { tapSpring } from '../../lib/motionPresets';

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'success';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  children?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || isLoading);

    const baseStyles =
      'inline-flex items-center justify-center font-semibold rounded-xl transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#FDBA74] disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer';

    const variants = {
      primary:
        'bg-linear-to-r from-[#FF7A18] to-[#F95A00] text-white hover:from-[#FF6B00] hover:to-[#EA580C] shadow-[0_8px_22px_rgba(249,115,22,0.26)] hover:shadow-[0_10px_26px_rgba(249,115,22,0.34)]',
      secondary:
        'bg-[#FFF1E6] text-[#EA580C] hover:bg-[#FFE3CC] border border-[#FDBA74]/70 shadow-xs',
      outline:
        'bg-white border border-[#F3E6DC] text-[#1C1917] hover:bg-[#FFFBF7] hover:border-[#FDBA74] shadow-[0_2px_10px_rgba(28,25,23,0.04)]',
      danger:
        'bg-[#E11D48] text-white hover:bg-[#BE123C] shadow-[0_6px_18px_rgba(225,29,72,0.22)]',
      success:
        'bg-[#16A34A] text-white hover:bg-[#15803D] shadow-[0_6px_18px_rgba(22,163,74,0.22)]',
      ghost:
        'bg-transparent text-[#57534E] hover:text-[#1C1917] hover:bg-[#FFF1E6]/80',
    };

    const sizes = {
      sm: 'px-3 py-1.5 min-h-9 text-xs',
      md: 'px-4 py-2 min-h-10 text-sm',
      lg: 'px-5 py-2.5 min-h-11 text-base',
    };

    return (
      <motion.button
        ref={ref}
        disabled={isDisabled}
        whileHover={!isDisabled ? { y: -1.5 } : undefined}
        whileTap={!isDisabled ? { scale: 0.98 } : undefined}
        transition={tapSpring}
        className={twMerge(
          clsx(baseStyles, variants[variant], sizes[size], className)
        )}
        {...props}
      >
        {isLoading && (
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {children}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';
