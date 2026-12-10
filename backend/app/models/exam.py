"""Exam and Question ORM models."""

import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import DeclarativeBase, relationship


class Base(DeclarativeBase):
    """Shared declarative base for all models."""
    pass


class SourceType(str, enum.Enum):
    pdf = "pdf"
    csv = "csv"
    docx = "docx"


class Exam(Base):
    __tablename__ = "exams"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(255), nullable=False)
    source_type = Column(Enum(SourceType, native_enum=False), nullable=False)
    has_answer_key = Column(Boolean, default=False)
    total_questions = Column(Integer, default=0)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    questions = relationship(
        "Question", back_populates="exam", cascade="all, delete-orphan",
        order_by="Question.q_index",
    )
    attempts = relationship(
        "Attempt", back_populates="exam", cascade="all, delete-orphan",
    )


class Question(Base):
    __tablename__ = "questions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    exam_id = Column(String(36), ForeignKey("exams.id", ondelete="CASCADE"), nullable=False)
    q_index = Column(Integer, nullable=False)
    prompt_text = Column(Text, nullable=False)
    options_json = Column(JSON, nullable=False)  # {"A": "…", "B": "…", …}
    correct_option = Column(String(1), nullable=True)
    key_source = Column(String(20), nullable=True)  # tier1 / tier2 / tier3 / manual
    explanation = Column(Text, nullable=True)

    exam = relationship("Exam", back_populates="questions")
