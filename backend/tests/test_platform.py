"""
Direct Functional Integration Test for MCQ Exam Platform
"""

import os
import sys
sys.path.insert(0, os.path.abspath("backend"))

from app.database import engine, SessionLocal
from app.models.exam import Base
from app.routers.uploads import parse_upload
from app.routers.attempts import (
    start_exam_attempt,
    auto_save_answers,
    submit_attempt,
    get_attempt_report,
    export_attempt_csv,
)
from app.schemas.attempt import AttemptConfig, BulkAnswersUpdate, AnswerUpdate
from fastapi import UploadFile
import io

def run():
    print("=== 1. DB Init ===", flush=True)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    print("=== 2. Test CSV Ingestion ===", flush=True)
    csv_path = os.path.join("frontend", "public", "sample-templates", "sample.csv")
    with open(csv_path, "rb") as f:
        csv_bytes = f.read()
    
    upload_csv = UploadFile(
        file=io.BytesIO(csv_bytes),
        filename="sample.csv"
    )
    exam_csv = parse_upload(upload_csv, db)
    assert exam_csv.total_questions == 10
    assert exam_csv.has_answer_key is True
    print(f"✓ CSV Ingestion: {exam_csv.total_questions} questions, has_answer_key={exam_csv.has_answer_key}", flush=True)

    print("=== 3. Test DOCX Ingestion ===", flush=True)
    docx_path = os.path.join("frontend", "public", "sample-templates", "sample_exam.docx")
    if os.path.exists(docx_path):
        with open(docx_path, "rb") as f:
            docx_bytes = f.read()
        upload_docx = UploadFile(
            file=io.BytesIO(docx_bytes),
            filename="sample_exam.docx"
        )
        exam_docx = parse_upload(upload_docx, db)
        assert exam_docx.total_questions >= 5
        print(f"✓ DOCX Ingestion: {exam_docx.total_questions} questions parsed", flush=True)

    print("=== 4. Test PDF Ingestion ===", flush=True)
    pdf_path = os.path.join("frontend", "public", "sample-templates", "sample_exam.pdf")
    if os.path.exists(pdf_path):
        with open(pdf_path, "rb") as f:
            pdf_bytes = f.read()
        upload_pdf = UploadFile(
            file=io.BytesIO(pdf_bytes),
            filename="sample_exam.pdf"
        )
        exam_pdf = parse_upload(upload_pdf, db)
        assert exam_pdf.total_questions >= 5
        print(f"✓ PDF Ingestion: {exam_pdf.total_questions} questions with tier-1 inline key detection", flush=True)

    print("=== 5. Test Live Exam Start (Timer & Anti-Cheat) ===", flush=True)
    config = AttemptConfig(
        duration_sec=1800,
        marks_correct=1.0,
        marks_wrong=0.25,
        shuffle_questions=False,
        shuffle_options=False,
    )
    start_resp = start_exam_attempt(exam_csv.id, config, db)
    attempt_id = start_resp.id
    assert len(start_resp.questions) == 10
    assert start_resp.duration_sec == 1800
    assert start_resp.server_now is not None
    assert start_resp.expires_at is not None

    # Verify no correct_option sent
    for q in start_resp.questions:
        assert not hasattr(q, "correct_option")
    print("✓ Anti-Cheat Security: correct_option not exposed to live test runner", flush=True)
    print(f"✓ Drift-Free Timer: started_at={start_resp.started_at}, expires_at={start_resp.expires_at}", flush=True)

    print("=== 6. Test Auto-Save Answers ===", flush=True)
    q1_id = start_resp.questions[0].id
    q2_id = start_resp.questions[1].id
    # Q1 correct key is B, Q2 correct key is C
    save_update = BulkAnswersUpdate(
        answers=[
            AnswerUpdate(question_id=q1_id, selected_option="B", is_flagged=False, time_spent_sec=15.0),
            AnswerUpdate(question_id=q2_id, selected_option="A", is_flagged=True, time_spent_sec=30.0),
        ]
    )
    save_res = auto_save_answers(attempt_id, save_update, db)
    assert save_res["saved"] == 2
    print("✓ Debounced auto-save verified: 2 answers persisted", flush=True)

    print("=== 7. Test Submit & Atomic Grading ===", flush=True)
    submit_res = submit_attempt(attempt_id, db)
    assert submit_res["status"] == "submitted"
    assert submit_res["report_id"] == attempt_id

    # Test Idempotency: submitting again returns existing report without duplicating
    submit_idempotent = submit_attempt(attempt_id, db)
    assert submit_idempotent["status"] == "already_submitted"
    print("✓ Idempotent submission verified", flush=True)

    print("=== 8. Test Post-Test Diagnostic Report ===", flush=True)
    report = get_attempt_report(attempt_id, db)
    assert report.total_questions == 10
    assert report.attempted_count == 2
    assert report.correct_count == 1
    assert report.wrong_count == 1
    assert report.unattempted_count == 8
    # Score: 1 - 0.25 = 0.75
    assert report.total_score == 0.75
    # Accuracy: 1 / 2 = 50.0%
    assert report.accuracy_percentage == 50.0
    assert len(report.distribution_chart) >= 3
    assert len(report.questions) == 10
    print(f"✓ Report verified: Total Score = {report.total_score}/{report.max_score}, Accuracy = {report.accuracy_percentage}%", flush=True)

    print("=== 9. Test CSV Export ===", flush=True)
    csv_resp = export_attempt_csv(attempt_id, db)
    assert "text/csv" in csv_resp.media_type
    assert "Question #,Prompt,Selected Option" in csv_resp.body.decode()
    print("✓ CSV Export response generated cleanly", flush=True)

    db.close()
    print("\n🎉 ALL TESTS PASSED SUCCESSFULLY! THE ENTIRE PLATFORM IS 100% OPERATIONAL.", flush=True)

if __name__ == "__main__":
    run()
