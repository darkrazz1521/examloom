"""Pydantic schemas for ExamLoom-1.5B AI inference endpoints."""

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


DifficultyType = Literal["easy", "medium", "hard", "mixed"]


class GeneratedQuestionItem(BaseModel):
    q_index: int
    prompt_text: str
    options_json: Dict[str, str]
    correct_option: Optional[str] = None
    explanation: Optional[str] = None
    topic_tag: Optional[str] = None
    difficulty: Optional[str] = None
    key_source: Optional[str] = "ai"


class GenerateQuizResponse(BaseModel):
    title: str
    topic: str
    difficulty: str
    total_questions: int
    questions: List[GeneratedQuestionItem]
    latency_sec: float = 0.0


class SolveExplainRequest(BaseModel):
    prompt_text: str = Field(..., min_length=3)
    options: Dict[str, str]
    topic_tag: Optional[str] = "General"
    selected_option: Optional[str] = None


class SolveExplainResponse(BaseModel):
    correct_option: Optional[str] = None
    explanation: str
    topic_tag: Optional[str] = None
    latency_sec: float = 0.0


class VariantRequest(BaseModel):
    prompt_text: str = Field(..., min_length=3)
    options: Dict[str, str]
    correct_option: str = Field(..., min_length=1, max_length=1)
    topic_tag: Optional[str] = "General"


class VariantResponse(BaseModel):
    prompt_text: str
    options: Dict[str, str]
    correct_option: Optional[str] = None
    explanation: Optional[str] = None
    topic_tag: Optional[str] = None
    difficulty: Optional[str] = None
    latency_sec: float = 0.0


class DistractorsRequest(BaseModel):
    prompt_text: str = Field(..., min_length=3)
    correct_answer: str = Field(..., min_length=1)
    topic_tag: Optional[str] = "General"


class DistractorsResponse(BaseModel):
    distractors: List[str]
    latency_sec: float = 0.0


class CleanParseRequest(BaseModel):
    raw_text: str = Field(..., min_length=5)


class CleanParseResponse(BaseModel):
    prompt_text: str
    options: Dict[str, str]
    correct_option: Optional[str] = None
    explanation: Optional[str] = None
    topic_tag: Optional[str] = None
    difficulty: Optional[str] = None
    latency_sec: float = 0.0
