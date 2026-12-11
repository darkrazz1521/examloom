import { create } from 'zustand';
import type { Exam, Question } from '../types/exam.types';

interface UploadState {
  currentExam: Exam | null;
  questions: Question[];
  isUploading: boolean;
  parseStep: 'idle' | 'uploading' | 'extracting' | 'detecting_keys' | 'completed' | 'error';
  errorMessage: string | null;

  setCurrentExam: (exam: Exam) => void;
  setQuestions: (questions: Question[]) => void;
  updateQuestionAnswer: (questionId: string, correctOption: string, keySource?: string) => void;
  updateQuestionExplanation: (questionId: string, explanation: string) => void;
  updateQuestionText: (questionId: string, promptText: string) => void;
  updateOptionText: (questionId: string, optKey: string, text: string) => void;
  setParseStep: (step: UploadState['parseStep']) => void;
  setIsUploading: (uploading: boolean) => void;
  setErrorMessage: (msg: string | null) => void;
  reset: () => void;
}

export const useUploadStore = create<UploadState>((set) => ({
  currentExam: null,
  questions: [],
  isUploading: false,
  parseStep: 'idle',
  errorMessage: null,

  setCurrentExam: (exam) =>
    set({
      currentExam: exam,
      questions: exam.questions || [],
      parseStep: 'completed',
      isUploading: false,
      errorMessage: null,
    }),

  setQuestions: (questions) => set({ questions }),

  updateQuestionAnswer: (questionId, correctOption, keySource = 'manual') =>
    set((state) => ({
      questions: state.questions.map((q) =>
        q.id === questionId
          ? { ...q, correct_option: correctOption.toUpperCase(), key_source: keySource }
          : q
      ),
    })),

  updateQuestionExplanation: (questionId, explanation) =>
    set((state) => ({
      questions: state.questions.map((q) =>
        q.id === questionId ? { ...q, explanation } : q
      ),
    })),

  updateQuestionText: (questionId, promptText) =>
    set((state) => ({
      questions: state.questions.map((q) =>
        q.id === questionId ? { ...q, prompt_text: promptText } : q
      ),
    })),

  updateOptionText: (questionId, optKey, text) =>
    set((state) => ({
      questions: state.questions.map((q) =>
        q.id === questionId
          ? {
              ...q,
              options_json: {
                ...q.options_json,
                [optKey]: text,
              },
            }
          : q
      ),
    })),

  setParseStep: (step) => set({ parseStep: step }),
  setIsUploading: (uploading) => set({ isUploading: uploading }),
  setErrorMessage: (msg) => set({ errorMessage: msg, parseStep: 'error', isUploading: false }),

  reset: () =>
    set({
      currentExam: null,
      questions: [],
      isUploading: false,
      parseStep: 'idle',
      errorMessage: null,
    }),
}));
