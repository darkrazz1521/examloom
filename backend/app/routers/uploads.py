"""Uploads and parsing router."""

import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.exam import Exam, Question, SourceType
from app.parsers.csv_parser import parse_csv
from app.parsers.docx_parser import parse_docx, extract_raw_text as docx_raw_text
from app.parsers.pdf_parser import parse_pdf, extract_raw_text as pdf_raw_text
from app.parsers.answer_detector import detect_answers
from app.schemas.exam import ExamDetailResponse

router = APIRouter(prefix="/uploads", tags=["Uploads"])

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB

@router.post("/parse", response_model=ExamDetailResponse)
def parse_upload(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """
    Accepts multipart file (PDF/CSV/DOCX), validates header magic bytes,
    runs parsing pipeline + 4-tier answer detection, saves the exam and
    questions to the database, and returns the full exam with questions.
    """
    filename = file.filename or "uploaded_exam"
    ext = os.path.splitext(filename)[1].lower().lstrip(".")
    
    if ext not in ["pdf", "csv", "docx"]:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Please upload a .pdf, .csv, or .docx file.",
        )
    
    content = file.file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File size exceeds 20 MB limit.")
    
    # Magic byte check
    if ext == "pdf" and not content.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Corrupted or invalid PDF file (magic bytes mismatch).")
    elif ext == "docx" and not content.startswith(b"PK\x03\x04"):
        raise HTTPException(status_code=400, detail="Corrupted or invalid DOCX file (magic bytes mismatch).")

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
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Failed to extract content from file: {str(e)}")

    if not parsed_questions:
        raise HTTPException(status_code=422, detail="No questions could be detected in the uploaded file.")

    # Apply 4-tier answer detection
    processed_questions = detect_answers(parsed_questions, raw_text=raw_text)

    # Derive exam title from filename
    title = os.path.splitext(filename)[0].replace("_", " ").replace("-", " ").title()
    has_any_key = any(bool(q.get("correct_option")) for q in processed_questions)

    # Save Exam and Questions to DB
    new_exam = Exam(
        title=title,
        source_type=source_type,
        has_answer_key=has_any_key,
        total_questions=len(processed_questions),
    )
    db.add(new_exam)
    db.flush()

    for q in processed_questions:
        question_obj = Question(
            exam_id=new_exam.id,
            q_index=q["q_index"],
            prompt_text=q["prompt_text"],
            options_json=q.get("options_json", {}),
            correct_option=q.get("correct_option"),
            key_source=q.get("key_source"),
            explanation=q.get("explanation"),
        )
        db.add(question_obj)

    db.commit()
    
    # Reload with questions
    exam = db.query(Exam).filter(Exam.id == new_exam.id).first()
    questions = db.query(Question).filter(Question.exam_id == exam.id).order_by(Question.q_index).all()
    exam.questions = questions

    return exam


@router.get("/jobs/{job_id}")
def get_job_status(job_id: str):
    """Compatibility endpoint for async jobs returning progress."""
    return {
        "job_id": job_id,
        "status": "completed",
        "progress": 100,
        "stage": "completed"
    }
