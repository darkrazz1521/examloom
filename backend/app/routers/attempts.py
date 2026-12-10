"""Attempts, Live Exam Runner, and Grading Router."""

import random
from datetime import datetime, timezone, timedelta
from typing import Dict, List, Optional, Tuple
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.exam import Exam, Question
from app.models.attempt import Attempt, AttemptAnswer, AttemptStatus
from app.schemas.exam import QuestionExamView
from app.schemas.attempt import (
    AttemptConfig,
    AttemptStartResponse,
    AttemptSummaryItem,
    BulkAnswersUpdate,
    FullReportResponse,
    QuestionReportItem,
    ChartCategoryData,
)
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
    q: Question,
    option_map: Optional[Dict[str, str]],
) -> Tuple[Dict[str, str], Optional[str]]:
    """
    Reconstruct the options dict as displayed to the student and map
    ``q.correct_option`` into the corresponding displayed letter.
    """
    if not option_map:
        return dict(q.options_json), q.correct_option

    displayed_options = {
        disp_k: q.options_json.get(orig_k, "")
        for disp_k, orig_k in option_map.items()
        if orig_k in q.options_json
    }
    if q.correct_option is None:
        return displayed_options, None

    orig_to_disp = {orig_k.upper(): disp_k.upper() for disp_k, orig_k in option_map.items()}
    displayed_correct = orig_to_disp.get(q.correct_option.upper(), q.correct_option)
    return displayed_options, displayed_correct


def _build_attempt_metrics(
    attempt: Attempt,
    questions: List[Question],
    answers_by_qid: Dict[str, AttemptAnswer],
) -> Tuple[dict, List[QuestionReportItem]]:
    """Compute canonical grading counts, scores, and per-question report items."""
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
        ans = answers_by_qid.get(q.id)
        selected = ans.selected_option if ans else None
        option_map = ans.option_map if ans else None
        time_spent = ans.time_spent_sec if ans else 0.0
        flagged = ans.is_flagged if ans else False

        displayed_options, displayed_correct = _reconstruct_displayed_options_and_key(
            q, option_map
        )
        mapped_selected = _resolve_mapped_selection(selected, option_map)

        if q.correct_option is None:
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
            elif mapped_selected.upper() == q.correct_option.upper():
                verdict = "CORRECT"
                attempted_count += 1
                correct_count += 1
                awarded = attempt.marks_correct
                is_corr = True
                total_score += awarded
            else:
                verdict = "WRONG"
                attempted_count += 1
                wrong_count += 1
                awarded = -attempt.marks_wrong
                is_corr = False
                total_score += awarded

        report_questions.append(
            QuestionReportItem(
                question_id=q.id,
                q_index=q.q_index,
                prompt_text=q.prompt_text,
                options_json=displayed_options,
                selected_option=selected,
                correct_option=displayed_correct,
                is_correct=is_corr,
                verdict=verdict,
                marks_awarded=awarded,
                time_spent_sec=time_spent,
                is_flagged=flagged,
                explanation=q.explanation,
            )
        )

    max_score = graded_question_count * attempt.marks_correct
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
def list_recent_attempts(limit: int = 20, db: Session = Depends(get_db)):
    """List recent submitted attempts with score summaries for Dashboard history."""
    attempts = (
        db.query(Attempt)
        .filter(Attempt.status == AttemptStatus.submitted)
        .order_by(Attempt.submitted_at.desc())
        .limit(limit)
        .all()
    )

    summaries: List[AttemptSummaryItem] = []
    for attempt in attempts:
        exam = db.query(Exam).filter(Exam.id == attempt.exam_id).first()
        if not exam:
            continue
        questions = (
            db.query(Question)
            .filter(Question.exam_id == exam.id)
            .order_by(Question.q_index)
            .all()
        )
        answers = (
            db.query(AttemptAnswer)
            .filter(AttemptAnswer.attempt_id == attempt.id)
            .all()
        )
        answers_by_qid = {a.question_id: a for a in answers}
        metrics, _ = _build_attempt_metrics(attempt, questions, answers_by_qid)

        summaries.append(
            AttemptSummaryItem(
                attempt_id=attempt.id,
                exam_id=exam.id,
                exam_title=exam.title,
                total_score=metrics["total_score"],
                max_score=metrics["max_score"],
                accuracy_percentage=metrics["accuracy_percentage"],
                correct_count=metrics["correct_count"],
                wrong_count=metrics["wrong_count"],
                unattempted_count=metrics["unattempted_count"],
                total_questions=metrics["total_questions"],
                submitted_at=ensure_utc(attempt.submitted_at or attempt.started_at),
            )
        )

    return summaries


@router.post("/exams/{exam_id}/attempts", response_model=AttemptStartResponse)
def start_exam_attempt(
    exam_id: str,
    config: AttemptConfig,
    db: Session = Depends(get_db),
):
    """
    Start exam: sets started_at = NOW(), expires_at = started_at + duration_sec,
    creates attempt and initial answer rows (with option_map when shuffled),
    and returns questions STRIPPED of correct_option.
    """
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    raw_questions = (
        db.query(Question)
        .filter(Question.exam_id == exam_id)
        .order_by(Question.q_index)
        .all()
    )
    if not raw_questions:
        raise HTTPException(
            status_code=400, detail="Cannot start attempt on exam with 0 questions."
        )

    now = get_server_now()
    expires = now + timedelta(seconds=config.duration_sec)

    attempt = Attempt(
        exam_id=exam_id,
        duration_sec=config.duration_sec,
        marks_correct=config.marks_correct,
        marks_wrong=config.marks_wrong,
        started_at=now,
        expires_at=expires,
        status=AttemptStatus.active,
    )
    db.add(attempt)
    db.flush()

    question_list = list(raw_questions)
    if config.shuffle_questions:
        random.shuffle(question_list)

    client_questions: List[QuestionExamView] = []
    saved_answers: Dict[str, dict] = {}

    for idx, q in enumerate(question_list, start=1):
        orig_options = dict(q.options_json)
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

        ans_row = AttemptAnswer(
            attempt_id=attempt.id,
            question_id=q.id,
            selected_option=None,
            option_map=option_map,
            is_flagged=False,
            time_spent_sec=0.0,
        )
        db.add(ans_row)

        client_questions.append(
            QuestionExamView(
                id=q.id,
                q_index=idx,
                prompt_text=q.prompt_text,
                options_json=options,
            )
        )
        saved_answers[q.id] = {
            "selected_option": None,
            "is_flagged": False,
            "time_spent_sec": 0.0,
        }

    db.commit()

    return AttemptStartResponse(
        id=attempt.id,
        exam_id=exam.id,
        exam_title=exam.title,
        duration_sec=attempt.duration_sec,
        marks_correct=attempt.marks_correct,
        marks_wrong=attempt.marks_wrong,
        started_at=ensure_utc(attempt.started_at),
        expires_at=ensure_utc(attempt.expires_at),
        server_now=ensure_utc(now),
        status=attempt.status.value,
        questions=client_questions,
        saved_answers=saved_answers,
    )


@router.get("/attempts/{attempt_id}/state")
def get_attempt_state(attempt_id: str, db: Session = Depends(get_db)):
    """Fetch current state of attempt for recovery / refresh."""
    attempt = db.query(Attempt).filter(Attempt.id == attempt_id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")

    answers = (
        db.query(AttemptAnswer)
        .filter(AttemptAnswer.attempt_id == attempt_id)
        .all()
    )

    now = get_server_now()
    saved = {
        a.question_id: {
            "selected_option": a.selected_option,
            "is_flagged": a.is_flagged,
            "time_spent_sec": a.time_spent_sec,
        }
        for a in answers
    }

    return {
        "id": attempt.id,
        "exam_id": attempt.exam_id,
        "status": attempt.status.value,
        "started_at": ensure_utc(attempt.started_at),
        "expires_at": ensure_utc(attempt.expires_at),
        "server_now": ensure_utc(now),
        "duration_sec": attempt.duration_sec,
        "saved_answers": saved,
    }


@router.put("/attempts/{attempt_id}/answers")
def auto_save_answers(
    attempt_id: str,
    payload: BulkAnswersUpdate,
    db: Session = Depends(get_db),
):
    """
    Debounced auto-save persisting selected_option (including explicit null clears),
    is_flagged, and time_spent_sec.
    """
    attempt = db.query(Attempt).filter(Attempt.id == attempt_id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")

    if attempt.status != AttemptStatus.active:
        return {
            "saved": 0,
            "status": attempt.status.value,
            "message": "Attempt is not active",
        }

    saved_count = 0
    for ans_update in payload.answers:
        existing = (
            db.query(AttemptAnswer)
            .filter(
                AttemptAnswer.attempt_id == attempt_id,
                AttemptAnswer.question_id == ans_update.question_id,
            )
            .first()
        )
        if existing:
            if "selected_option" in ans_update.model_fields_set:
                if ans_update.selected_option is not None and ans_update.selected_option.strip():
                    existing.selected_option = ans_update.selected_option.upper().strip()
                else:
                    existing.selected_option = None
            if "is_flagged" in ans_update.model_fields_set and ans_update.is_flagged is not None:
                existing.is_flagged = ans_update.is_flagged
            if "time_spent_sec" in ans_update.model_fields_set and ans_update.time_spent_sec is not None:
                existing.time_spent_sec = ans_update.time_spent_sec
            saved_count += 1
        else:
            new_ans = AttemptAnswer(
                attempt_id=attempt_id,
                question_id=ans_update.question_id,
                selected_option=(
                    ans_update.selected_option.upper().strip()
                    if ans_update.selected_option and ans_update.selected_option.strip()
                    else None
                ),
                is_flagged=bool(ans_update.is_flagged),
                time_spent_sec=ans_update.time_spent_sec or 0.0,
            )
            db.add(new_ans)
            saved_count += 1

    db.commit()
    return {"saved": saved_count, "status": "ok"}


@router.post("/attempts/{attempt_id}/submit")
def submit_attempt(attempt_id: str, db: Session = Depends(get_db)):
    """
    Idempotent submission; grades all answers atomically on server
    using persisted option_map when options were shuffled; returns report_id.
    """
    attempt = db.query(Attempt).filter(Attempt.id == attempt_id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")

    if attempt.status == AttemptStatus.submitted:
        return {"report_id": attempt.id, "status": "already_submitted"}

    now = get_server_now()

    answers = (
        db.query(AttemptAnswer)
        .filter(AttemptAnswer.attempt_id == attempt_id)
        .all()
    )

    questions = db.query(Question).filter(Question.exam_id == attempt.exam_id).all()
    questions_by_id = {q.id: q for q in questions}

    for ans in answers:
        q = questions_by_id.get(ans.question_id)
        if not q:
            continue
        mapped_selected = _resolve_mapped_selection(ans.selected_option, ans.option_map)
        is_corr, _ = grade_answer(
            selected_option=mapped_selected,
            correct_option=q.correct_option,
            marks_correct=attempt.marks_correct,
            marks_wrong=attempt.marks_wrong,
        )
        ans.is_correct = is_corr

    attempt.submitted_at = now
    attempt.status = AttemptStatus.submitted
    db.commit()

    return {"report_id": attempt.id, "status": "submitted"}


@router.get("/attempts/{attempt_id}/report", response_model=FullReportResponse)
def get_attempt_report(attempt_id: str, db: Session = Depends(get_db)):
    """
    Returns full KPI summary, charts dataset, and ordered question-by-question
    right/wrong review payload.
    """
    attempt = db.query(Attempt).filter(Attempt.id == attempt_id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")

    exam = db.query(Exam).filter(Exam.id == attempt.exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    questions = (
        db.query(Question)
        .filter(Question.exam_id == exam.id)
        .order_by(Question.q_index)
        .all()
    )

    answers = (
        db.query(AttemptAnswer)
        .filter(AttemptAnswer.attempt_id == attempt_id)
        .all()
    )
    answers_by_qid = {a.question_id: a for a in answers}

    metrics, report_questions = _build_attempt_metrics(attempt, questions, answers_by_qid)

    submitted_time = ensure_utc(attempt.submitted_at or get_server_now())
    started_time = ensure_utc(attempt.started_at)

    time_taken_sec = min(
        max(0.0, (submitted_time - started_time).total_seconds()),
        float(attempt.duration_sec),
    )

    distribution_chart = [
        ChartCategoryData(name="Correct", value=metrics["correct_count"], fill="#059669"),
        ChartCategoryData(name="Wrong", value=metrics["wrong_count"], fill="#E11D48"),
        ChartCategoryData(name="Unattempted", value=metrics["unattempted_count"], fill="#94A3B8"),
    ]
    if metrics["ungraded_count"] > 0:
        distribution_chart.append(
            ChartCategoryData(name="Ungraded", value=metrics["ungraded_count"], fill="#D97706")
        )

    return FullReportResponse(
        report_id=attempt.id,
        attempt_id=attempt.id,
        exam_id=exam.id,
        exam_title=exam.title,
        source_type=exam.source_type.value,
        submitted_at=submitted_time,
        status=attempt.status.value,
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
        duration_sec=attempt.duration_sec,
        time_taken_sec=time_taken_sec,
        time_taken_formatted=format_seconds(time_taken_sec),
        allotted_time_formatted=format_seconds(attempt.duration_sec),
        marks_correct=attempt.marks_correct,
        marks_wrong=attempt.marks_wrong,
        distribution_chart=distribution_chart,
        questions=report_questions,
    )


@router.get("/attempts/{attempt_id}/export/csv")
def export_attempt_csv(attempt_id: str, db: Session = Depends(get_db)):
    """Export raw attempt results to CSV format."""
    rep = get_attempt_report(attempt_id, db)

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
