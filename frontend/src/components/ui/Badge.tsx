import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'danger' | 'warning' | 'info' | 'outline';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  children,
  ...props
}) => {
  const variants = {
    default:
      'bg-white/80 text-[#524455] border border-rose-200/60',
    success:
      'bg-[#ECFDF5]/85 text-[#0F9D6B] border border-emerald-200/80',
    danger:
      'bg-[#FFF1F4]/85 text-[#DC2658] border border-rose-200/80',
    warning:
      'bg-[#FFFBEB]/85 text-[#D97706] border border-amber-200/80',
    info:
      'bg-[#FCEBF2]/90 text-[#C24178] border border-[#F4A9C7]/70',
    outline:
      'bg-white/60 border border-rose-200/70 text-[#524455]',
  };

  return (
    <span
      className={twMerge(
        clsx(
          'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold select-none backdrop-blur-xs',
          variants[variant],
          className
        )
      )}
      {...props}
    >
      {children}
    </span>
  );
};
