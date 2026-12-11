import axios, { type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../stores/useAuthStore';
import type {
  AuthResponse,
  UserProfile,
  Exam,
  ExamCreatePayload,
  Question,
  QuestionUpdate,
  AttemptConfig,
  AttemptStartResponse,
  AttemptSummaryItem,
  FullReportResponse,
  GenerateQuizResponse,
  SolveExplainResponse,
  VariantMcqResponse,
  DistractorsResponse,
  CleanParseResponse,
} from '../types/exam.types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '');
const AI_BASE_URL = API_BASE_URL.endsWith('/api/v1')
  ? API_BASE_URL.replace(/\/api\/v1$/, '/api/ai')
  : `${API_BASE_URL}/ai`;

function attachInterceptors(instance: ReturnType<typeof axios.create>) {
  instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error?.response?.status;
      const url: string = error?.config?.url || '';
      const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/signup');

      if (status === 401 && !isAuthAttempt) {
        useAuthStore.getState().logout();
        if (
          typeof window !== 'undefined' &&
          window.location.pathname !== '/login' &&
          window.location.pathname !== '/signup'
        ) {
          window.location.assign('/login');
        }
      }
      return Promise.reject(error);
    }
  );
  return instance;
}

export const apiClient = attachInterceptors(
  axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
  })
);

export const aiClient = attachInterceptors(
  axios.create({
    baseURL: AI_BASE_URL,
    timeout: 125000,
    headers: { 'Content-Type': 'application/json' },
  })
);

export const api = {
  // Auth
  signup: async (payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<AuthResponse> => {
    const res = await apiClient.post<AuthResponse>('/auth/signup', payload);
    return res.data;
  },

  login: async (payload: {
    email: string;
    password: string;
  }): Promise<AuthResponse> => {
    const res = await apiClient.post<AuthResponse>('/auth/login', payload);
    return res.data;
  },

  getMe: async (): Promise<UserProfile> => {
    const res = await apiClient.get<UserProfile>('/auth/me');
    return res.data;
  },

  // Upload and parse
  parseFile: async (file: File): Promise<Exam> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<Exam>('/uploads/parse', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 125000,
    });
    return res.data;
  },

  // Exams
  createExam: async (payload: ExamCreatePayload): Promise<Exam> => {
    const res = await apiClient.post<Exam>('/exams', payload);
    return res.data;
  },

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

  exportCsvBlob: async (attemptId: string): Promise<Blob> => {
    const res = await apiClient.get(`/attempts/${attemptId}/export/csv`, {
      responseType: 'blob',
    });
    return res.data;
  },

  // ExamLoom-1.5B AI Endpoints (/api/ai/*)
  generateQuiz: async (params: {
    file?: File | null;
    topic?: string;
    studyText?: string;
    count: number;
    difficulty: string;
  }): Promise<GenerateQuizResponse> => {
    const formData = new FormData();
    if (params.file) {
      formData.append('file', params.file);
    }
    if (params.topic?.trim()) {
      formData.append('topic', params.topic.trim());
    }
    if (params.studyText?.trim()) {
      formData.append('study_text', params.studyText.trim());
    }
    formData.append('count', String(params.count));
    formData.append('difficulty', params.difficulty);

    const res = await aiClient.post<GenerateQuizResponse>('/generate-quiz', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  solveExplain: async (payload: {
    prompt_text: string;
    options: Record<string, string>;
    topic_tag?: string;
    selected_option?: string | null;
  }): Promise<SolveExplainResponse> => {
    const res = await aiClient.post<SolveExplainResponse>('/solve-explain', payload);
    return res.data;
  },

  generateVariant: async (payload: {
    prompt_text: string;
    options: Record<string, string>;
    correct_option: string;
    topic_tag?: string;
  }): Promise<VariantMcqResponse> => {
    const res = await aiClient.post<VariantMcqResponse>('/variant', payload);
    return res.data;
  },

  generateDistractors: async (payload: {
    prompt_text: string;
    correct_answer: string;
    topic_tag?: string;
  }): Promise<DistractorsResponse> => {
    const res = await aiClient.post<DistractorsResponse>('/distractors', payload);
    return res.data;
  },

  cleanParse: async (rawText: string): Promise<CleanParseResponse> => {
    const res = await aiClient.post<CleanParseResponse>('/clean-parse', {
      raw_text: rawText,
    });
    return res.data;
  },
};
