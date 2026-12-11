export type SourceType = 'pdf' | 'csv' | 'docx' | 'pptx' | 'txt' | 'ai' | 'manual';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'mixed';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

export interface Question {
  id: string;
  exam_id: string;
  q_index: number;
  prompt_text: string;
  options_json: Record<string, string>;
  correct_option: string | null;
  key_source: string | null;
  explanation: string | null;
}

export interface QuestionExamView {
  id: string;
  q_index: number;
  prompt_text: string;
  options_json: Record<string, string>;
}

export interface Exam {
  id: string;
  title: string;
  source_type: SourceType;
  has_answer_key: boolean;
  total_questions: number;
  created_at: string;
  questions?: Question[];
}

export interface ExamCreateQuestion {
  q_index: number;
  prompt_text: string;
  options_json: Record<string, string>;
  correct_option: string | null;
  key_source?: string | null;
  explanation?: string | null;
}

export interface ExamCreatePayload {
  title: string;
  source_type: SourceType;
  questions: ExamCreateQuestion[];
}

export interface GeneratedQuestion {
  q_index: number;
  prompt_text: string;
  options_json: Record<string, string>;
  correct_option: string | null;
  explanation: string | null;
  topic_tag?: string | null;
  difficulty?: string | null;
  key_source?: string | null;
}

export interface GenerateQuizResponse {
  title: string;
  topic: string;
  difficulty: string;
  total_questions: number;
  questions: GeneratedQuestion[];
  latency_sec: number;
}

export interface SolveExplainResponse {
  correct_option: string | null;
  explanation: string;
  topic_tag: string | null;
  latency_sec: number;
}

export interface VariantMcqResponse {
  prompt_text: string;
  options: Record<string, string>;
  correct_option: string | null;
  explanation: string | null;
  topic_tag: string | null;
  difficulty: string | null;
  latency_sec: number;
}

export interface DistractorsResponse {
  distractors: string[];
  latency_sec: number;
}

export interface CleanParseResponse {
  prompt_text: string;
  options: Record<string, string>;
  correct_option: string | null;
  explanation: string | null;
  topic_tag: string | null;
  difficulty: string | null;
  latency_sec: number;
}

export interface QuestionUpdate {
  id: string;
  correct_option?: string | null;
  key_source?: string | null;
  explanation?: string | null;
  prompt_text?: string | null;
  options_json?: Record<string, string> | null;
}

export interface AttemptConfig {
  duration_sec: number;
  marks_correct: number;
  marks_wrong: number;
  shuffle_questions: boolean;
  shuffle_options: boolean;
}

export interface SavedAnswer {
  selected_option: string | null;
  is_flagged: boolean;
  time_spent_sec: number;
}

export interface AttemptStartResponse {
  id: string;
  exam_id: string;
  exam_title: string;
  duration_sec: number;
  marks_correct: number;
  marks_wrong: number;
  started_at: string;
  expires_at: string;
  server_now: string;
  status: 'active' | 'submitted' | 'expired';
  questions: QuestionExamView[];
  saved_answers: Record<string, SavedAnswer>;
}

export interface AttemptSummaryItem {
  attempt_id: string;
  exam_id: string;
  exam_title: string;
  total_score: number;
  max_score: number;
  accuracy_percentage: number;
  correct_count: number;
  wrong_count: number;
  unattempted_count: number;
  total_questions: number;
  submitted_at: string;
}

export interface QuestionReportItem {
  question_id: string;
  q_index: number;
  prompt_text: string;
  options_json: Record<string, string>;
  selected_option: string | null;
  correct_option: string | null;
  is_correct: boolean | null;
  verdict: 'CORRECT' | 'WRONG' | 'UNATTEMPTED' | 'UNGRADED';
  marks_awarded: number;
  time_spent_sec: number;
  is_flagged: boolean;
  explanation: string | null;
}

export interface ChartCategoryData {
  name: string;
  value: number;
  fill: string;
}

export interface FullReportResponse {
  report_id: string;
  attempt_id: string;
  exam_id: string;
  exam_title: string;
  source_type: SourceType;
  submitted_at: string;
  status: string;
  total_score: number;
  max_score: number;
  total_questions: number;
  attempted_count: number;
  correct_count: number;
  wrong_count: number;
  unattempted_count: number;
  ungraded_count: number;
  accuracy_percentage: number;
  completion_rate_percentage: number;
  duration_sec: number;
  time_taken_sec: number;
  time_taken_formatted: string;
  allotted_time_formatted: string;
  marks_correct: number;
  marks_wrong: number;
  distribution_chart: ChartCategoryData[];
  questions: QuestionReportItem[];
}
