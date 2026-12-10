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
      'inline-flex items-center justify-center font-semibold rounded-xl transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#F4A9C7] disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer';

    const variants = {
      primary:
        'bg-[#C24178] text-white hover:bg-[#A83264] shadow-[0_6px_20px_rgba(194,65,120,0.22)] hover:shadow-[0_8px_24px_rgba(194,65,120,0.28)]',
      secondary:
        'bg-[#FCEBF2]/90 text-[#A83264] hover:bg-[#F9DAE7] border border-[#F4A9C7]/60 shadow-xs',
      outline:
        'bg-white/75 backdrop-blur-md border border-rose-200/70 text-[#1F1722] hover:bg-white/95 hover:border-rose-300 shadow-[0_2px_10px_rgba(157,60,99,0.05)]',
      danger:
        'bg-[#DC2658] text-white hover:bg-[#BE1E4A] shadow-[0_6px_18px_rgba(220,38,88,0.22)]',
      success:
        'bg-[#0F9D6B] text-white hover:bg-[#0B8258] shadow-[0_6px_18px_rgba(15,157,107,0.22)]',
      ghost:
        'bg-transparent text-[#524455] hover:text-[#1F1722] hover:bg-rose-100/50',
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
        whileHover={!isDisabled ? { y: -1 } : undefined}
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
