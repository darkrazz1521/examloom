"""Exams management router (MongoDB + user-scoped)."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_database
from app.schemas.exam import (
    ExamDetailResponse,
    ExamResponse,
    QuestionResponse,
    QuestionUpdate,
)
from app.services.auth import get_current_user

router = APIRouter(prefix="/exams", tags=["Exams"])


@router.get("", response_model=List[ExamResponse])
async def list_exams(
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """List exams owned by the authenticated user sorted by created_at descending."""
    cursor = (
        db["exams"]
        .find({"user_id": current_user["id"]}, {"questions": 0})
        .sort("created_at", -1)
    )
    docs = await cursor.to_list(length=200)
    return [
        ExamResponse(
            id=doc["_id"],
            title=doc["title"],
            source_type=doc["source_type"],
            has_answer_key=doc.get("has_answer_key", False),
            total_questions=doc.get("total_questions", 0),
            created_at=doc["created_at"],
        )
        for doc in docs
    ]


@router.get("/{exam_id}", response_model=ExamDetailResponse)
async def get_exam(
    exam_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """Retrieve full exam details including ordered questions."""
    exam_doc = await db["exams"].find_one(
        {"_id": exam_id, "user_id": current_user["id"]}
    )
    if not exam_doc:
        raise HTTPException(status_code=404, detail="Exam not found")

    questions = sorted(exam_doc.get("questions", []), key=lambda q: q.get("q_index", 0))
    return ExamDetailResponse(
        id=exam_doc["_id"],
        title=exam_doc["title"],
        source_type=exam_doc["source_type"],
        has_answer_key=exam_doc.get("has_answer_key", False),
        total_questions=exam_doc.get("total_questions", len(questions)),
        created_at=exam_doc["created_at"],
        questions=questions,
    )


@router.patch("/{exam_id}/questions", response_model=List[QuestionResponse])
async def update_exam_questions(
    exam_id: str,
    updates: List[QuestionUpdate],
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """
    Saves user edits or manually filled answer keys from the Pre-Test Preview screen.
    Updates prompt_text, options_json, correct_option, and key_source ('manual').
    """
    exam_doc = await db["exams"].find_one(
        {"_id": exam_id, "user_id": current_user["id"]}
    )
    if not exam_doc:
        raise HTTPException(status_code=404, detail="Exam not found")

    questions = list(exam_doc.get("questions", []))
    updates_by_id = {u.id: u for u in updates}

    for q in questions:
        upd = updates_by_id.get(q["id"])
        if not upd:
            continue
        if upd.prompt_text is not None:
            q["prompt_text"] = upd.prompt_text
        if upd.options_json is not None:
            q["options_json"] = upd.options_json
        if upd.correct_option is not None:
            cleaned = upd.correct_option.upper().strip()
            q["correct_option"] = cleaned if cleaned else None
            q["key_source"] = upd.key_source or "manual"
        if upd.explanation is not None:
            q["explanation"] = upd.explanation

    questions.sort(key=lambda item: item.get("q_index", 0))
    has_any_key = any(bool(q.get("correct_option")) for q in questions)

    await db["exams"].update_one(
        {"_id": exam_id, "user_id": current_user["id"]},
        {"$set": {"questions": questions, "has_answer_key": has_any_key}},
    )

    return [QuestionResponse(**q) for q in questions]


@router.delete("/{exam_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_exam(
    exam_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """Delete an exam owned by the user and cascade delete its attempts."""
    res = await db["exams"].delete_one(
        {"_id": exam_id, "user_id": current_user["id"]}
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Exam not found")

    await db["attempts"].delete_many(
        {"exam_id": exam_id, "user_id": current_user["id"]}
    )
    return None
