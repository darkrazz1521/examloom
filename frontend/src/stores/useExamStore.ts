import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { QuestionExamView, SavedAnswer } from '../types/exam.types';
import { parseIsoDateMs } from '../hooks/useExamTimer';

interface ExamState {
  attemptId: string | null;
  examId: string | null;
  examTitle: string;
  durationSec: number;
  marksCorrect: number;
  marksWrong: number;
  startedAt: string | null;
  expiresAt: string | null;
  serverNow: string | null;
  clockOffsetMs: number; // server_now - Date.now()
  questions: QuestionExamView[];
  currentIndex: number;
  answers: Record<string, SavedAnswer>;
  isSubmitting: boolean;
  isCompleted: boolean;
  lastSavedAt: number;

  // Actions
  initAttempt: (payload: {
    attemptId: string;
    examId: string;
    examTitle: string;
    durationSec: number;
    marksCorrect: number;
    marksWrong: number;
    startedAt: string;
    expiresAt: string;
    serverNow: string;
    questions: QuestionExamView[];
    savedAnswers?: Record<string, SavedAnswer>;
  }) => void;
  selectOption: (questionId: string, option: string) => void;
  clearOption: (questionId: string) => void;
  toggleFlag: (questionId: string) => void;
  incrementTimeSpent: (questionId: string, seconds: number) => void;
  setCurrentIndex: (index: number) => void;
  nextQuestion: () => void;
  prevQuestion: () => void;
  setIsSubmitting: (submitting: boolean) => void;
  setIsCompleted: (completed: boolean) => void;
  resetExam: () => void;
}

export const useExamStore = create<ExamState>()(
  persist(
    (set) => ({
      attemptId: null,
      examId: null,
      examTitle: '',
      durationSec: 3600,
      marksCorrect: 1,
      marksWrong: 0,
      startedAt: null,
      expiresAt: null,
      serverNow: null,
      clockOffsetMs: 0,
      questions: [],
      currentIndex: 0,
      answers: {},
      isSubmitting: false,
      isCompleted: false,
      lastSavedAt: Date.now(),

      initAttempt: ({
        attemptId,
        examId,
        examTitle,
        durationSec,
        marksCorrect,
        marksWrong,
        startedAt,
        expiresAt,
        serverNow,
        questions,
        savedAnswers = {},
      }) => {
        const serverTime = parseIsoDateMs(serverNow);
        const clientTime = Date.now();
        const clockOffset = serverTime - clientTime;

        // Initialize answer record for each question
        const initialAnswers: Record<string, SavedAnswer> = {};
        questions.forEach((q) => {
          if (savedAnswers[q.id]) {
            initialAnswers[q.id] = savedAnswers[q.id];
          } else {
            initialAnswers[q.id] = {
              selected_option: null,
              is_flagged: false,
              time_spent_sec: 0,
            };
          }
        });

        set({
          attemptId,
          examId,
          examTitle,
          durationSec,
          marksCorrect,
          marksWrong,
          startedAt,
          expiresAt,
          serverNow,
          clockOffsetMs: clockOffset,
          questions,
          currentIndex: 0,
          answers: initialAnswers,
          isSubmitting: false,
          isCompleted: false,
          lastSavedAt: Date.now(),
        });
      },

      selectOption: (questionId, option) =>
        set((state) => {
          const current = state.answers[questionId] || {
            selected_option: null,
            is_flagged: false,
            time_spent_sec: 0,
          };
          return {
            answers: {
              ...state.answers,
              [questionId]: {
                ...current,
                selected_option: option,
              },
            },
          };
        }),

      clearOption: (questionId) =>
        set((state) => {
          const current = state.answers[questionId];
          if (!current) return state;
          return {
            answers: {
              ...state.answers,
              [questionId]: {
                ...current,
                selected_option: null,
              },
            },
          };
        }),

      toggleFlag: (questionId) =>
        set((state) => {
          const current = state.answers[questionId] || {
            selected_option: null,
            is_flagged: false,
            time_spent_sec: 0,
          };
          return {
            answers: {
              ...state.answers,
              [questionId]: {
                ...current,
                is_flagged: !current.is_flagged,
              },
            },
          };
        }),

      incrementTimeSpent: (questionId, seconds) =>
        set((state) => {
          const current = state.answers[questionId];
          if (!current) return state;
          return {
            answers: {
              ...state.answers,
              [questionId]: {
                ...current,
                time_spent_sec: current.time_spent_sec + seconds,
              },
            },
          };
        }),

      setCurrentIndex: (index) =>
        set((state) => ({
          currentIndex: Math.max(0, Math.min(index, state.questions.length - 1)),
        })),

      nextQuestion: () =>
        set((state) => ({
          currentIndex: Math.min(state.currentIndex + 1, state.questions.length - 1),
        })),

      prevQuestion: () =>
        set((state) => ({
          currentIndex: Math.max(state.currentIndex - 1, 0),
        })),

      setIsSubmitting: (submitting) => set({ isSubmitting: submitting }),
      setIsCompleted: (completed) => set({ isCompleted: completed }),

      resetExam: () =>
        set({
          attemptId: null,
          examId: null,
          examTitle: '',
          questions: [],
          currentIndex: 0,
          answers: {},
          isSubmitting: false,
          isCompleted: false,
        }),
    }),
    {
      name: 'mcq_live_exam_session',
    }
  )
);
