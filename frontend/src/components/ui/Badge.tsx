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
    default: 'bg-[#FFFBF7] text-[#57534E] border border-[#F3E6DC]',
    success: 'bg-[#DCFCE7] text-[#15803D] border border-emerald-200',
    danger: 'bg-[#FFE4E6] text-[#E11D48] border border-rose-200',
    warning: 'bg-[#FEF3C7] text-[#B45309] border border-amber-200',
    info: 'bg-[#FFF1E6] text-[#EA580C] border border-[#FDBA74]/70',
    outline: 'bg-white border border-[#F3E6DC] text-[#57534E]',
  };

  return (
    <span
      className={twMerge(
        clsx(
          'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold select-none',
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
