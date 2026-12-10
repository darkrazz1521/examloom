"""Attempt and AttemptAnswer ORM models."""

import enum
import uuid

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
)
from sqlalchemy.orm import relationship

from app.models.exam import Base


class AttemptStatus(str, enum.Enum):
    active = "active"
    submitted = "submitted"
    expired = "expired"


class Attempt(Base):
    __tablename__ = "attempts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    exam_id = Column(String(36), ForeignKey("exams.id", ondelete="CASCADE"), nullable=False)
    duration_sec = Column(Integer, nullable=False)
    marks_correct = Column(Float, default=1.0)
    marks_wrong = Column(Float, default=0.0)
    started_at = Column(DateTime, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    submitted_at = Column(DateTime, nullable=True)
    status = Column(Enum(AttemptStatus, native_enum=False), default=AttemptStatus.active)

    exam = relationship("Exam", back_populates="attempts")
    answers = relationship(
        "AttemptAnswer", back_populates="attempt", cascade="all, delete-orphan",
    )


class AttemptAnswer(Base):
    __tablename__ = "attempt_answers"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    attempt_id = Column(String(36), ForeignKey("attempts.id", ondelete="CASCADE"), nullable=False)
    question_id = Column(String(36), ForeignKey("questions.id", ondelete="CASCADE"), nullable=False)
    selected_option = Column(String(1), nullable=True)
    option_map = Column(JSON, nullable=True)  # {"A": "C", ...} displayed -> original key
    is_flagged = Column(Boolean, default=False)
    time_spent_sec = Column(Float, default=0.0)
    is_correct = Column(Boolean, nullable=True)

    attempt = relationship("Attempt", back_populates="answers")
    question = relationship("Question")
