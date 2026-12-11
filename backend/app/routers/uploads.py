"""Uploads and parsing router (MongoDB + user-scoped + AI clean-parse fallback)."""

import os
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_database
from app.models.exam import SourceType
from app.parsers import parse_mcq_text
from app.parsers.answer_detector import detect_answers
from app.parsers.csv_parser import parse_csv
from app.parsers.docx_parser import extract_raw_text as docx_raw_text
from app.parsers.docx_parser import parse_docx
from app.parsers.pdf_parser import extract_raw_text as pdf_raw_text
from app.parsers.pdf_parser import parse_pdf
from app.parsers.text_extractor import extract_pptx_text, extract_txt_text
from app.schemas.exam import ExamDetailResponse
from app.services.auth import get_current_user
from app.services.examloom_ai import clean_parse_fallback_blocks

router = APIRouter(prefix="/uploads", tags=["Uploads"])

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB


@router.post("/parse", response_model=ExamDetailResponse)
async def parse_upload(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """
    Accepts multipart file (PDF/CSV/DOCX/PPTX/TXT), validates header magic bytes,
    runs regex parsing pipeline + 4-tier answer detection (falling back to Modal
    /v1/clean-parse when regex yields no structured questions), saves the exam
    and embedded questions scoped to the user in MongoDB, and returns full exam.
    """
    filename = file.filename or "uploaded_exam"
    ext = os.path.splitext(filename)[1].lower().lstrip(".")

    if ext not in ["pdf", "csv", "docx", "pptx", "txt"]:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Please upload a .pdf, .csv, .docx, .pptx, or .txt file.",
        )

    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File size exceeds 20 MB limit.")

    # Magic byte check
    if ext == "pdf" and not content.startswith(b"%PDF"):
        raise HTTPException(
            status_code=400,
            detail="Corrupted or invalid PDF file (magic bytes mismatch).",
        )
    elif ext in ("docx", "pptx") and not content.startswith(b"PK\x03\x04"):
        raise HTTPException(
            status_code=400,
            detail=f"Corrupted or invalid .{ext.upper()} file (magic bytes mismatch).",
        )

    # Ingestion per format
    parsed_questions = []
    raw_text = ""
    source_type = SourceType(ext)

    try:
        if ext == "csv":
            parsed_questions = parse_csv(content)
        elif ext == "docx":
            raw_text = docx_raw_text(content)
            parsed_questions = parse_docx(content)
        elif ext == "pdf":
            raw_text = pdf_raw_text(content)
            parsed_questions = parse_pdf(content)
        elif ext == "pptx":
            raw_text = extract_pptx_text(content)
            parsed_questions = parse_mcq_text(raw_text)
        elif ext == "txt":
            raw_text = extract_txt_text(content)
            parsed_questions = parse_mcq_text(raw_text)
    except Exception as e:
        raise HTTPException(
            status_code=422, detail=f"Failed to extract content from file: {str(e)}"
        ) from e

    # Apply 4-tier answer detection on regex results first
    if parsed_questions:
        processed_questions = detect_answers(parsed_questions, raw_text=raw_text)
    elif raw_text.strip():
        # Smart AI fallback for messy / unstructured MCQ text
        processed_questions = await clean_parse_fallback_blocks(raw_text)
    else:
        processed_questions = []

    if not processed_questions:
        raise HTTPException(
            status_code=422, detail="No questions could be detected in the uploaded file."
        )

    # Derive exam title from filename
    title = os.path.splitext(filename)[0].replace("_", " ").replace("-", " ").title()
    has_any_key = any(bool(q.get("correct_option")) for q in processed_questions)

    exam_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)

    questions_docs = [
        {
            "id": str(uuid.uuid4()),
            "exam_id": exam_id,
            "q_index": q["q_index"],
            "prompt_text": q["prompt_text"],
            "options_json": q.get("options_json", {}),
            "correct_option": q.get("correct_option"),
            "key_source": q.get("key_source"),
            "explanation": q.get("explanation"),
        }
        for q in processed_questions
    ]

    exam_doc = {
        "_id": exam_id,
        "user_id": current_user["id"],
        "title": title,
        "source_type": source_type.value,
        "has_answer_key": has_any_key,
        "total_questions": len(questions_docs),
        "created_at": now,
        "questions": questions_docs,
    }
    await db["exams"].insert_one(exam_doc)

    return ExamDetailResponse(
        id=exam_id,
        title=title,
        source_type=source_type.value,
        has_answer_key=has_any_key,
        total_questions=len(questions_docs),
        created_at=now,
        questions=questions_docs,
    )


@router.get("/jobs/{job_id}")
async def get_job_status(
    job_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Compatibility endpoint for async jobs returning progress."""
    return {
        "job_id": job_id,
        "status": "completed",
        "progress": 100,
        "stage": "completed",
    }
