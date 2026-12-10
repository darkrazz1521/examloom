import React from 'react';
import { AmbientBackdrop } from '../../components/ui/AmbientBackdrop';

interface ExamFocusLayoutProps {
  children: React.ReactNode;
}

export const ExamFocusLayout: React.FC<ExamFocusLayoutProps> = ({ children }) => {
  return (
    <div className="relative min-h-screen bg-[#FDF7F9] text-[#1F1722] flex flex-col select-none overflow-x-hidden">
      <AmbientBackdrop />
      <div className="relative z-10 flex-1 flex flex-col">
        {children}
      </div>
    </div>
  );
};
