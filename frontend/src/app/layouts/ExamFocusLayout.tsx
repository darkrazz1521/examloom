import React from 'react';
import { AmbientBackdrop } from '../../components/ui/AmbientBackdrop';

interface ExamFocusLayoutProps {
  children: React.ReactNode;
}

export const ExamFocusLayout: React.FC<ExamFocusLayoutProps> = ({ children }) => {
  return (
    <div className="relative min-h-screen bg-[#FFFBF7] text-[#1C1917] flex flex-col select-none overflow-x-hidden">
      <AmbientBackdrop />
      <div className="relative z-10 flex-1 flex flex-col">
        {children}
      </div>
    </div>
  );
};
