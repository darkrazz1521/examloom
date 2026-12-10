"""Pydantic schemas for Attempts, Answers, and Diagnostic Reports."""

from datetime import datetime
from typing import Dict, List, Optional, Any
from pydantic import BaseModel
from app.schemas.exam import QuestionExamView


# ── Attempt creation / start ──────────────────────────────────────────

class AttemptConfig(BaseModel):
    duration_sec: int = 1800  # Default 30 mins
    marks_correct: float = 1.0
    marks_wrong: float = 0.0
    shuffle_questions: bool = False
    shuffle_options: bool = False


class AttemptStartResponse(BaseModel):
    id: str
    exam_id: str
    exam_title: str
    duration_sec: int
    marks_correct: float
    marks_wrong: float
    started_at: datetime
    expires_at: datetime
    server_now: datetime
    status: str
    questions: List[QuestionExamView]
    saved_answers: Dict[str, Any] = {}


# ── Attempt history summary ───────────────────────────────────────────

class AttemptSummaryItem(BaseModel):
    attempt_id: str
    exam_id: str
    exam_title: str
    total_score: float
    max_score: float
    accuracy_percentage: float
    correct_count: int
    wrong_count: int
    unattempted_count: int
    total_questions: int
    submitted_at: datetime


# ── Answer auto-save ──────────────────────────────────────────────────

class AnswerUpdate(BaseModel):
    question_id: str
    selected_option: Optional[str] = None
    is_flagged: Optional[bool] = False
    time_spent_sec: Optional[float] = 0.0


class BulkAnswersUpdate(BaseModel):
    answers: List[AnswerUpdate]


# ── Diagnostic Report ─────────────────────────────────────────────────

class QuestionReportItem(BaseModel):
    question_id: str
    q_index: int
    prompt_text: str
    options_json: Dict[str, str]
    selected_option: Optional[str] = None
    correct_option: Optional[str] = None
    is_correct: Optional[bool] = None
    verdict: str  # "CORRECT", "WRONG", "UNATTEMPTED", "UNGRADED"
    marks_awarded: float
    time_spent_sec: float = 0.0
    is_flagged: bool = False
    explanation: Optional[str] = None


class ChartCategoryData(BaseModel):
    name: str
    value: int
    fill: str


class FullReportResponse(BaseModel):
    report_id: str
    attempt_id: str
    exam_id: str
    exam_title: str
    source_type: str
    submitted_at: datetime
    status: str

    # Executive KPIs
    total_score: float
    max_score: float
    total_questions: int
    attempted_count: int
    correct_count: int
    wrong_count: int
    unattempted_count: int
    ungraded_count: int
    accuracy_percentage: float
    completion_rate_percentage: float

    # Time Metrics
    duration_sec: int
    time_taken_sec: float
    time_taken_formatted: str
    allotted_time_formatted: str

    # Configuration used
    marks_correct: float
    marks_wrong: float

    # Chart datasets
    distribution_chart: List[ChartCategoryData]

    # Detailed questions breakdown
    questions: List[QuestionReportItem]
