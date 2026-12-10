import { useEffect } from 'react';

interface UseExamShortcutsProps {
  onSelectOption: (option: string) => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleFlag: () => void;
  onClear: () => void;
  optionsList: string[]; // e.g. ["A", "B", "C", "D"]
  isEnabled?: boolean;
}

export function useExamShortcuts({
  onSelectOption,
  onNext,
  onPrev,
  onToggleFlag,
  onClear,
  optionsList,
  isEnabled = true,
}: UseExamShortcutsProps) {
  useEffect(() => {
    if (!isEnabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input or textarea
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      const key = e.key.toUpperCase();

      // Number keys 1-4 for options
      if (['1', '2', '3', '4'].includes(e.key)) {
        const index = parseInt(e.key, 10) - 1;
        if (index < optionsList.length) {
          onSelectOption(optionsList[index]);
          e.preventDefault();
        }
      }
      // Letter keys A-D for options
      else if (['A', 'B', 'C', 'D'].includes(key)) {
        if (optionsList.includes(key)) {
          onSelectOption(key);
          e.preventDefault();
        }
      }
      // N or ArrowRight for Next
      else if (key === 'N' || e.key === 'ArrowRight') {
        onNext();
        e.preventDefault();
      }
      // P or ArrowLeft for Prev
      else if (key === 'P' || e.key === 'ArrowLeft') {
        onPrev();
        e.preventDefault();
      }
      // M or F for Mark/Flag
      else if (key === 'M' || key === 'F') {
        onToggleFlag();
        e.preventDefault();
      }
      // C for Clear
      else if (key === 'C') {
        onClear();
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEnabled, onSelectOption, onNext, onPrev, onToggleFlag, onClear, optionsList]);
}
