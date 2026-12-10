import axios from 'axios';
import type {
  Exam,
  Question,
  QuestionUpdate,
  AttemptConfig,
  AttemptStartResponse,
  AttemptSummaryItem,
  FullReportResponse,
} from '../types/exam.types';

export const apiClient = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const api = {
  // Upload and parse
  parseFile: async (file: File): Promise<Exam> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<Exam>('/uploads/parse', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  // Exams
  getExams: async (): Promise<Exam[]> => {
    const res = await apiClient.get<Exam[]>('/exams');
    return res.data;
  },

  getExam: async (examId: string): Promise<Exam> => {
    const res = await apiClient.get<Exam>(`/exams/${examId}`);
    return res.data;
  },

  updateQuestions: async (
    examId: string,
    updates: QuestionUpdate[]
  ): Promise<Question[]> => {
    const res = await apiClient.patch<Question[]>(
      `/exams/${examId}/questions`,
      updates
    );
    return res.data;
  },

  deleteExam: async (examId: string): Promise<void> => {
    await apiClient.delete(`/exams/${examId}`);
  },

  // Attempts
  getAttempts: async (): Promise<AttemptSummaryItem[]> => {
    const res = await apiClient.get<AttemptSummaryItem[]>('/attempts');
    return res.data;
  },

  startAttempt: async (
    examId: string,
    config: AttemptConfig
  ): Promise<AttemptStartResponse> => {
    const res = await apiClient.post<AttemptStartResponse>(
      `/exams/${examId}/attempts`,
      config
    );
    return res.data;
  },

  getAttemptState: async (attemptId: string) => {
    const res = await apiClient.get(`/attempts/${attemptId}/state`);
    return res.data;
  },

  saveAnswers: async (
    attemptId: string,
    answers: Array<{
      question_id: string;
      selected_option: string | null;
      is_flagged?: boolean;
      time_spent_sec?: number;
    }>
  ) => {
    const res = await apiClient.put(`/attempts/${attemptId}/answers`, { answers });
    return res.data;
  },

  submitAttempt: async (attemptId: string): Promise<{ report_id: string }> => {
    const res = await apiClient.post<{ report_id: string }>(
      `/attempts/${attemptId}/submit`
    );
    return res.data;
  },

  getReport: async (attemptId: string): Promise<FullReportResponse> => {
    const res = await apiClient.get<FullReportResponse>(
      `/attempts/${attemptId}/report`
    );
    return res.data;
  },

  getExportCsvUrl: (attemptId: string): string => {
    return `/api/v1/attempts/${attemptId}/export/csv`;
  },
};
