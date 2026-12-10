"""Attempts, Live Exam Runner, and Grading Router (MongoDB + user-scoped)."""

import random
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_database
from app.models.attempt import AttemptStatus
from app.schemas.attempt import (
    AttemptConfig,
    AttemptStartResponse,
    AttemptSummaryItem,
    BulkAnswersUpdate,
    ChartCategoryData,
    FullReportResponse,
    QuestionReportItem,
)
from app.schemas.exam import QuestionExamView
from app.services.auth import get_current_user
from app.services.grading import grade_answer
from app.services.timer import get_server_now

router = APIRouter(tags=["Attempts"])


def ensure_utc(dt: datetime | None) -> datetime | None:
    """Ensure a datetime object is timezone-aware in UTC."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def format_seconds(seconds: float) -> str:
    """Format seconds into HH:MM:SS or MM:SS."""
    sec = int(round(seconds))
    mins, s = divmod(sec, 60)
    hrs, m = divmod(mins, 60)
    if hrs > 0:
        return f"{hrs:02d}:{m:02d}:{s:02d}"
    return f"{m:02d}:{s:02d}"


def _resolve_mapped_selection(
    selected_option: Optional[str],
    option_map: Optional[Dict[str, str]],
) -> Optional[str]:
    """Map a displayed option letter back to the original question option key."""
    if selected_option is None:
        return None
    sel = selected_option.upper()
    if option_map:
        return option_map.get(sel, sel)
    return sel


def _reconstruct_displayed_options_and_key(
    question_doc: Dict[str, Any],
    option_map: Optional[Dict[str, str]],
) -> Tuple[Dict[str, str], Optional[str]]:
    """
    Reconstruct the options dict as displayed to the student and map
    ``correct_option`` into the corresponding displayed letter.
    """
    orig_options = dict(question_doc.get("options_json", {}))
    orig_correct = question_doc.get("correct_option")

    if not option_map:
        return orig_options, orig_correct

    displayed_options = {
        disp_k: orig_options.get(orig_k, "")
        for disp_k, orig_k in option_map.items()
        if orig_k in orig_options
    }
    if orig_correct is None:
        return displayed_options, None

    orig_to_disp = {
        orig_k.upper(): disp_k.upper() for disp_k, orig_k in option_map.items()
    }
    displayed_correct = orig_to_disp.get(orig_correct.upper(), orig_correct)
    return displayed_options, displayed_correct


def _build_attempt_metrics(
    attempt_doc: Dict[str, Any],
    questions: List[Dict[str, Any]],
) -> Tuple[dict, List[QuestionReportItem]]:
    """Compute canonical grading counts, scores, and per-question report items."""
    answers_by_qid: Dict[str, Dict[str, Any]] = attempt_doc.get("answers", {})
    marks_correct = float(attempt_doc.get("marks_correct", 1.0))
    marks_wrong = float(attempt_doc.get("marks_wrong", 0.0))

    total_q = len(questions)
    attempted_count = 0
    correct_count = 0
    wrong_count = 0
    unattempted_count = 0
    ungraded_count = 0
    graded_question_count = 0
    total_score = 0.0

    report_questions: List[QuestionReportItem] = []

    for q in questions:
        qid = q["id"]
        ans = answers_by_qid.get(qid) or {}
        selected = ans.get("selected_option")
        option_map = ans.get("option_map")
        time_spent = float(ans.get("time_spent_sec", 0.0))
        flagged = bool(ans.get("is_flagged", False))
        orig_correct = q.get("correct_option")

        displayed_options, displayed_correct = _reconstruct_displayed_options_and_key(
            q, option_map
        )
        mapped_selected = _resolve_mapped_selection(selected, option_map)

        if orig_correct is None:
            verdict = "UNGRADED"
            ungraded_count += 1
            awarded = 0.0
            is_corr = None
            if selected is not None:
                attempted_count += 1
        else:
            graded_question_count += 1
            if mapped_selected is None:
                verdict = "UNATTEMPTED"
                unattempted_count += 1
                awarded = 0.0
                is_corr = None
            elif mapped_selected.upper() == orig_correct.upper():
                verdict = "CORRECT"
                attempted_count += 1
                correct_count += 1
                awarded = marks_correct
                is_corr = True
                total_score += awarded
            else:
                verdict = "WRONG"
                attempted_count += 1
                wrong_count += 1
                awarded = -marks_wrong
                is_corr = False
                total_score += awarded

        report_questions.append(
            QuestionReportItem(
                question_id=qid,
                q_index=q["q_index"],
                prompt_text=q["prompt_text"],
                options_json=displayed_options,
                selected_option=selected,
                correct_option=displayed_correct,
                is_correct=is_corr,
                verdict=verdict,
                marks_awarded=awarded,
                time_spent_sec=time_spent,
                is_flagged=flagged,
                explanation=q.get("explanation"),
            )
        )

    max_score = graded_question_count * marks_correct
    graded_attempted = correct_count + wrong_count
    accuracy = (
        round((correct_count / graded_attempted) * 100, 1)
        if graded_attempted > 0
        else 0.0
    )
    completion_rate = (
        round((attempted_count / total_q) * 100, 1) if total_q > 0 else 0.0
    )

    metrics = {
        "total_questions": total_q,
        "attempted_count": attempted_count,
        "correct_count": correct_count,
        "wrong_count": wrong_count,
        "unattempted_count": unattempted_count,
        "ungraded_count": ungraded_count,
        "total_score": round(total_score, 2),
        "max_score": round(max_score, 2),
        "accuracy_percentage": accuracy,
        "completion_rate_percentage": completion_rate,
    }
    return metrics, report_questions


@router.get("/attempts", response_model=List[AttemptSummaryItem])
async def list_recent_attempts(
    limit: int = 20,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """List recent submitted attempts owned by the user for Dashboard history."""
    cursor = (
        db["attempts"]
        .find({"user_id": current_user["id"], "status": AttemptStatus.submitted.value})
        .sort("submitted_at", -1)
        .limit(limit)
    )
    attempts = await cursor.to_list(length=limit)
    if not attempts:
        return []

    exam_ids = list({a["exam_id"] for a in attempts})
    exams_cursor = db["exams"].find(
        {"_id": {"$in": exam_ids}, "user_id": current_user["id"]}
    )
    exam_docs = await exams_cursor.to_list(length=len(exam_ids))
    exams_by_id = {e["_id"]: e for e in exam_docs}

    summaries: List[AttemptSummaryItem] = []
    for attempt in attempts:
        exam = exams_by_id.get(attempt["exam_id"])
        if not exam:
            continue
        questions = sorted(exam.get("questions", []), key=lambda q: q.get("q_index", 0))
        metrics, _ = _build_attempt_metrics(attempt, questions)

        summaries.append(
            AttemptSummaryItem(
                attempt_id=attempt["_id"],
                exam_id=exam["_id"],
                exam_title=exam["title"],
                total_score=metrics["total_score"],
                max_score=metrics["max_score"],
                accuracy_percentage=metrics["accuracy_percentage"],
                correct_count=metrics["correct_count"],
                wrong_count=metrics["wrong_count"],
                unattempted_count=metrics["unattempted_count"],
                total_questions=metrics["total_questions"],
                submitted_at=ensure_utc(
                    attempt.get("submitted_at") or attempt["started_at"]
                ),
            )
        )

    return summaries


@router.post("/exams/{exam_id}/attempts", response_model=AttemptStartResponse)
async def start_exam_attempt(
    exam_id: str,
    config: AttemptConfig,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """
    Start exam: sets started_at = NOW(), expires_at = started_at + duration_sec,
    creates attempt with embedded answers (including option_map when shuffled),
    and returns questions STRIPPED of correct_option.
    """
    exam = await db["exams"].find_one(
        {"_id": exam_id, "user_id": current_user["id"]}
    )
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    raw_questions = sorted(exam.get("questions", []), key=lambda q: q.get("q_index", 0))
    if not raw_questions:
        raise HTTPException(
            status_code=400, detail="Cannot start attempt on exam with 0 questions."
        )

    now = get_server_now()
    expires = now + timedelta(seconds=config.duration_sec)
    attempt_id = str(uuid.uuid4())

    question_list = list(raw_questions)
    if config.shuffle_questions:
        random.shuffle(question_list)

    client_questions: List[QuestionExamView] = []
    saved_answers_client: Dict[str, dict] = {}
    stored_answers: Dict[str, dict] = {}
    question_order: List[str] = []

    for idx, q in enumerate(question_list, start=1):
        qid = q["id"]
        question_order.append(qid)
        orig_options = dict(q.get("options_json", {}))
        option_map: Optional[Dict[str, str]] = None

        if config.shuffle_options and len(orig_options) > 1:
            disp_keys = sorted(orig_options.keys())
            shuffled_orig_keys = list(disp_keys)
            random.shuffle(shuffled_orig_keys)
            options = {
                disp_k: orig_options[orig_k]
                for disp_k, orig_k in zip(disp_keys, shuffled_orig_keys)
            }
            option_map = {
                disp_k: orig_k
                for disp_k, orig_k in zip(disp_keys, shuffled_orig_keys)
            }
        else:
            options = orig_options

        stored_answers[qid] = {
            "selected_option": None,
            "option_map": option_map,
            "is_flagged": False,
            "time_spent_sec": 0.0,
            "is_correct": None,
        }

        client_questions.append(
            QuestionExamView(
                id=qid,
                q_index=idx,
                prompt_text=q["prompt_text"],
                options_json=options,
            )
        )
        saved_answers_client[qid] = {
            "selected_option": None,
            "is_flagged": False,
            "time_spent_sec": 0.0,
        }

    attempt_doc = {
        "_id": attempt_id,
        "user_id": current_user["id"],
        "exam_id": exam_id,
        "duration_sec": config.duration_sec,
        "marks_correct": config.marks_correct,
        "marks_wrong": config.marks_wrong,
        "started_at": now,
        "expires_at": expires,
        "submitted_at": None,
        "status": AttemptStatus.active.value,
        "question_order": question_order,
        "answers": stored_answers,
    }
    await db["attempts"].insert_one(attempt_doc)

    return AttemptStartResponse(
        id=attempt_id,
        exam_id=exam["_id"],
        exam_title=exam["title"],
        duration_sec=config.duration_sec,
        marks_correct=config.marks_correct,
        marks_wrong=config.marks_wrong,
        started_at=ensure_utc(now),
        expires_at=ensure_utc(expires),
        server_now=ensure_utc(now),
        status=AttemptStatus.active.value,
        questions=client_questions,
        saved_answers=saved_answers_client,
    )


@router.get("/attempts/{attempt_id}/state")
async def get_attempt_state(
    attempt_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """Fetch current state of attempt for recovery / refresh."""
    attempt = await db["attempts"].find_one(
        {"_id": attempt_id, "user_id": current_user["id"]}
    )
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")

    now = get_server_now()
    saved = {
        qid: {
            "selected_option": ans.get("selected_option"),
            "is_flagged": bool(ans.get("is_flagged", False)),
            "time_spent_sec": float(ans.get("time_spent_sec", 0.0)),
        }
        for qid, ans in attempt.get("answers", {}).items()
    }

    return {
        "id": attempt["_id"],
        "exam_id": attempt["exam_id"],
        "status": attempt["status"],
        "started_at": ensure_utc(attempt["started_at"]),
        "expires_at": ensure_utc(attempt["expires_at"]),
        "server_now": ensure_utc(now),
        "duration_sec": attempt["duration_sec"],
        "saved_answers": saved,
    }


@router.put("/attempts/{attempt_id}/answers")
async def auto_save_answers(
    attempt_id: str,
    payload: BulkAnswersUpdate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """
    Debounced auto-save persisting selected_option (including explicit null clears),
    is_flagged, and time_spent_sec.
    """
    attempt = await db["attempts"].find_one(
        {"_id": attempt_id, "user_id": current_user["id"]}
    )
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")

    if attempt["status"] != AttemptStatus.active.value:
        return {
            "saved": 0,
            "status": attempt["status"],
            "message": "Attempt is not active",
        }

    existing_answers: Dict[str, Any] = attempt.get("answers", {})
    set_fields: Dict[str, Any] = {}
    saved_count = 0

    for ans_update in payload.answers:
        qid = ans_update.question_id
        if qid in existing_answers:
            if "selected_option" in ans_update.model_fields_set:
                if (
                    ans_update.selected_option is not None
                    and ans_update.selected_option.strip()
                ):
                    set_fields[f"answers.{qid}.selected_option"] = (
                        ans_update.selected_option.upper().strip()
                    )
                else:
                    set_fields[f"answers.{qid}.selected_option"] = None
            if (
                "is_flagged" in ans_update.model_fields_set
                and ans_update.is_flagged is not None
            ):
                set_fields[f"answers.{qid}.is_flagged"] = ans_update.is_flagged
            if (
                "time_spent_sec" in ans_update.model_fields_set
                and ans_update.time_spent_sec is not None
            ):
                set_fields[f"answers.{qid}.time_spent_sec"] = ans_update.time_spent_sec
            saved_count += 1
        else:
            sel = (
                ans_update.selected_option.upper().strip()
                if ans_update.selected_option and ans_update.selected_option.strip()
                else None
            )
            set_fields[f"answers.{qid}"] = {
                "selected_option": sel,
                "option_map": None,
                "is_flagged": bool(ans_update.is_flagged),
                "time_spent_sec": ans_update.time_spent_sec or 0.0,
                "is_correct": None,
            }
            saved_count += 1

    if set_fields:
        await db["attempts"].update_one(
            {"_id": attempt_id, "user_id": current_user["id"]},
            {"$set": set_fields},
        )

    return {"saved": saved_count, "status": "ok"}


@router.post("/attempts/{attempt_id}/submit")
async def submit_attempt(
    attempt_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """
    Idempotent submission; grades all answers atomically on server
    using persisted option_map when options were shuffled; returns report_id.
    """
    attempt = await db["attempts"].find_one(
        {"_id": attempt_id, "user_id": current_user["id"]}
    )
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")

    if attempt["status"] == AttemptStatus.submitted.value:
        return {"report_id": attempt["_id"], "status": "already_submitted"}

    exam = await db["exams"].find_one(
        {"_id": attempt["exam_id"], "user_id": current_user["id"]}
    )
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    now = get_server_now()
    questions_by_id = {q["id"]: q for q in exam.get("questions", [])}
    answers: Dict[str, Any] = attempt.get("answers", {})
    set_fields: Dict[str, Any] = {
        "submitted_at": now,
        "status": AttemptStatus.submitted.value,
    }

    for qid, ans in answers.items():
        q = questions_by_id.get(qid)
        if not q:
            continue
        mapped_selected = _resolve_mapped_selection(
            ans.get("selected_option"), ans.get("option_map")
        )
        is_corr, _ = grade_answer(
            selected_option=mapped_selected,
            correct_option=q.get("correct_option"),
            marks_correct=float(attempt["marks_correct"]),
            marks_wrong=float(attempt["marks_wrong"]),
        )
        set_fields[f"answers.{qid}.is_correct"] = is_corr

    await db["attempts"].update_one(
        {"_id": attempt_id, "user_id": current_user["id"]},
        {"$set": set_fields},
    )

    return {"report_id": attempt["_id"], "status": "submitted"}


@router.get("/attempts/{attempt_id}/report", response_model=FullReportResponse)
async def get_attempt_report(
    attempt_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """
    Returns full KPI summary, charts dataset, and ordered question-by-question
    right/wrong review payload.
    """
    attempt = await db["attempts"].find_one(
        {"_id": attempt_id, "user_id": current_user["id"]}
    )
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")

    exam = await db["exams"].find_one(
        {"_id": attempt["exam_id"], "user_id": current_user["id"]}
    )
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    questions = sorted(exam.get("questions", []), key=lambda q: q.get("q_index", 0))
    metrics, report_questions = _build_attempt_metrics(attempt, questions)

    submitted_time = ensure_utc(attempt.get("submitted_at") or get_server_now())
    started_time = ensure_utc(attempt["started_at"])

    time_taken_sec = min(
        max(0.0, (submitted_time - started_time).total_seconds()),
        float(attempt["duration_sec"]),
    )

    distribution_chart = [
        ChartCategoryData(
            name="Correct", value=metrics["correct_count"], fill="#16A34A"
        ),
        ChartCategoryData(
            name="Wrong", value=metrics["wrong_count"], fill="#E11D48"
        ),
        ChartCategoryData(
            name="Unattempted", value=metrics["unattempted_count"], fill="#78716C"
        ),
    ]
    if metrics["ungraded_count"] > 0:
        distribution_chart.append(
            ChartCategoryData(
                name="Ungraded", value=metrics["ungraded_count"], fill="#D97706"
            )
        )

    return FullReportResponse(
        report_id=attempt["_id"],
        attempt_id=attempt["_id"],
        exam_id=exam["_id"],
        exam_title=exam["title"],
        source_type=exam["source_type"],
        submitted_at=submitted_time,
        status=attempt["status"],
        total_score=metrics["total_score"],
        max_score=metrics["max_score"],
        total_questions=metrics["total_questions"],
        attempted_count=metrics["attempted_count"],
        correct_count=metrics["correct_count"],
        wrong_count=metrics["wrong_count"],
        unattempted_count=metrics["unattempted_count"],
        ungraded_count=metrics["ungraded_count"],
        accuracy_percentage=metrics["accuracy_percentage"],
        completion_rate_percentage=metrics["completion_rate_percentage"],
        duration_sec=attempt["duration_sec"],
        time_taken_sec=time_taken_sec,
        time_taken_formatted=format_seconds(time_taken_sec),
        allotted_time_formatted=format_seconds(attempt["duration_sec"]),
        marks_correct=float(attempt["marks_correct"]),
        marks_wrong=float(attempt["marks_wrong"]),
        distribution_chart=distribution_chart,
        questions=report_questions,
    )


@router.get("/attempts/{attempt_id}/export/csv")
async def export_attempt_csv(
    attempt_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """Export raw attempt results to CSV format."""
    rep = await get_attempt_report(attempt_id, current_user, db)

    rows = [
        "Question #,Prompt,Selected Option,Correct Option,Verdict,Marks Awarded,Time Spent (s)"
    ]
    for q in rep.questions:
        prompt_escaped = '"' + q.prompt_text.replace('"', '""') + '"'
        sel = q.selected_option or "None"
        corr = q.correct_option or "No Key"
        rows.append(
            f"{q.q_index},{prompt_escaped},{sel},{corr},{q.verdict},{q.marks_awarded},{q.time_spent_sec:.1f}"
        )

    csv_data = "\n".join(rows)
    return PlainTextResponse(
        content=csv_data,
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="exam_attempt_{attempt_id[:8]}.csv"'
        },
    )
