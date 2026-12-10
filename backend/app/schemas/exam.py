"""Pydantic schemas for Exams and Questions."""

from datetime import datetime
from typing import Dict, List, Optional

from pydantic import BaseModel


# ── Question schemas ──────────────────────────────────────────────────

class QuestionBase(BaseModel):
    q_index: int
    prompt_text: str
    options_json: Dict[str, str]
    correct_option: Optional[str] = None
    key_source: Optional[str] = None
    explanation: Optional[str] = None


class QuestionResponse(QuestionBase):
    id: str
    exam_id: str

    model_config = {"from_attributes": True}


class QuestionExamView(BaseModel):
    """Question view for exam-taking – omits correct_option."""
    id: str
    q_index: int
    prompt_text: str
    options_json: Dict[str, str]

    model_config = {"from_attributes": True}


class QuestionUpdate(BaseModel):
    id: str
    correct_option: Optional[str] = None
    key_source: Optional[str] = None
    explanation: Optional[str] = None
    prompt_text: Optional[str] = None
    options_json: Optional[Dict[str, str]] = None


# ── Exam schemas ──────────────────────────────────────────────────────

class ExamCreate(BaseModel):
    title: str
    source_type: str
    questions: List[QuestionBase]


class ExamResponse(BaseModel):
    id: str
    title: str
    source_type: str
    has_answer_key: bool
    total_questions: int
    created_at: datetime

    model_config = {"from_attributes": True}


class ExamDetailResponse(ExamResponse):
    questions: List[QuestionResponse]


# ── Upload / parse response ──────────────────────────────────────────

class ParsedQuestionResponse(BaseModel):
    q_index: int
    prompt_text: str
    options_json: Dict[str, str]
    correct_option: Optional[str] = None
    key_source: Optional[str] = None


class ParseResponse(BaseModel):
    title: str
    source_type: str
    has_answer_key: bool
    questions: List[ParsedQuestionResponse]
    total_questions: int
