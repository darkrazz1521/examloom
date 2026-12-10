"""Exams management router."""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.exam import Exam, Question
from app.schemas.exam import (
    ExamResponse,
    ExamDetailResponse,
    QuestionUpdate,
    QuestionResponse,
)

router = APIRouter(prefix="/exams", tags=["Exams"])


@router.get("", response_model=List[ExamResponse])
def list_exams(db: Session = Depends(get_db)):
    """List all exams sorted by created_at descending."""
    exams = db.query(Exam).order_by(Exam.created_at.desc()).all()
    return exams


@router.get("/{exam_id}", response_model=ExamDetailResponse)
def get_exam(exam_id: str, db: Session = Depends(get_db)):
    """Retrieve full exam details including questions."""
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    questions = (
        db.query(Question)
        .filter(Question.exam_id == exam_id)
        .order_by(Question.q_index)
        .all()
    )
    exam.questions = questions
    return exam


@router.patch("/{exam_id}/questions", response_model=List[QuestionResponse])
def update_exam_questions(
    exam_id: str,
    updates: List[QuestionUpdate],
    db: Session = Depends(get_db),
):
    """
    Saves user edits or manually filled answer keys from the Pre-Test Preview screen.
    Updates prompt_text, options, correct_option, and key_source ('manual').
    """
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    for update_item in updates:
        q = (
            db.query(Question)
            .filter(Question.id == update_item.id, Question.exam_id == exam_id)
            .first()
        )
        if not q:
            continue

        if update_item.prompt_text is not None:
            q.prompt_text = update_item.prompt_text
        if update_item.options_json is not None:
            q.options_json = update_item.options_json
        if update_item.correct_option is not None:
            q.correct_option = update_item.correct_option.upper().strip()
            q.key_source = update_item.key_source or "manual"
        if update_item.explanation is not None:
            q.explanation = update_item.explanation

    db.commit()

    all_questions = (
        db.query(Question)
        .filter(Question.exam_id == exam_id)
        .order_by(Question.q_index)
        .all()
    )
    exam.has_answer_key = any(bool(q.correct_option) for q in all_questions)
    db.commit()

    return all_questions


@router.delete("/{exam_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_exam(exam_id: str, db: Session = Depends(get_db)):
    """Delete an exam and cascade delete questions and attempts."""
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    db.delete(exam)
    db.commit()
    return None
