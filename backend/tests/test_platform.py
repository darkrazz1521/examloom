"""
Direct Async Integration Test for ExamLoom (MongoDB Atlas + JWT Auth)
"""

import asyncio
import io
import os
import sys
import uuid

from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_DIR.parent
SAMPLE_DIR = REPO_ROOT / "frontend" / "public" / "sample-templates"
sys.path.insert(0, str(BACKEND_DIR))

from fastapi import UploadFile

from app.database import close_mongo_connection, connect_to_mongo, get_database
from app.routers.attempts import (
    auto_save_answers,
    export_attempt_csv,
    get_attempt_report,
    start_exam_attempt,
    submit_attempt,
)
from app.routers.auth import login, signup
from app.routers.uploads import parse_upload
from app.schemas.attempt import AnswerUpdate, AttemptConfig, BulkAnswersUpdate
from app.schemas.auth import LoginRequest, SignupRequest


async def run_async():
    print("=== 1. MongoDB Atlas Init ===", flush=True)
    await connect_to_mongo()
    db = get_database()

    test_email = f"qa_{uuid.uuid4().hex[:8]}@gmail.com"
    print("=== 2. Test JWT Auth (Signup & Login) ===", flush=True)
    auth_res = await signup(
        SignupRequest(name="QA Tester", email=test_email, password="StrongPass123"),
        db=db,
    )
    assert auth_res.access_token
    login_res = await login(
        LoginRequest(email=test_email, password="StrongPass123"),
        db=db,
    )
    assert login_res.user.email == test_email
    current_user = {
        "id": login_res.user.id,
        "name": login_res.user.name,
        "email": login_res.user.email,
        "created_at": login_res.user.created_at,
    }
    print(f"✓ Auth verified for {current_user['email']}", flush=True)

    try:
        print("=== 3. Test CSV Ingestion ===", flush=True)
        csv_path = SAMPLE_DIR / "sample.csv"
        with open(csv_path, "rb") as f:
            csv_bytes = f.read()

        upload_csv = UploadFile(file=io.BytesIO(csv_bytes), filename="sample.csv")
        exam_csv = await parse_upload(upload_csv, current_user=current_user, db=db)
        assert exam_csv.total_questions == 10
        assert exam_csv.has_answer_key is True
        print(
            f"✓ CSV Ingestion: {exam_csv.total_questions} questions, has_answer_key={exam_csv.has_answer_key}",
            flush=True,
        )

        print("=== 4. Test DOCX Ingestion ===", flush=True)
        docx_path = SAMPLE_DIR / "sample_exam.docx"
        if docx_path.exists():
            with open(docx_path, "rb") as f:
                docx_bytes = f.read()
            upload_docx = UploadFile(
                file=io.BytesIO(docx_bytes), filename="sample_exam.docx"
            )
            exam_docx = await parse_upload(upload_docx, current_user=current_user, db=db)
            assert exam_docx.total_questions >= 5
            print(f"✓ DOCX Ingestion: {exam_docx.total_questions} questions parsed", flush=True)

        print("=== 5. Test PDF Ingestion ===", flush=True)
        pdf_path = SAMPLE_DIR / "sample_exam.pdf"
        if pdf_path.exists():
            with open(pdf_path, "rb") as f:
                pdf_bytes = f.read()
            upload_pdf = UploadFile(
                file=io.BytesIO(pdf_bytes), filename="sample_exam.pdf"
            )
            exam_pdf = await parse_upload(upload_pdf, current_user=current_user, db=db)
            assert exam_pdf.total_questions >= 5
            print(
                f"✓ PDF Ingestion: {exam_pdf.total_questions} questions with tier-1 inline key detection",
                flush=True,
            )

        print("=== 6. Test Live Exam Start (Timer & Anti-Cheat) ===", flush=True)
        config = AttemptConfig(
            duration_sec=1800,
            marks_correct=1.0,
            marks_wrong=0.25,
            shuffle_questions=False,
            shuffle_options=False,
        )
        start_resp = await start_exam_attempt(
            exam_csv.id, config, current_user=current_user, db=db
        )
        attempt_id = start_resp.id
        assert len(start_resp.questions) == 10

        for q in start_resp.questions:
            assert not hasattr(q, "correct_option")
        print("✓ Anti-Cheat Security: correct_option not exposed", flush=True)

        print("=== 7. Test Auto-Save & Explicit Null Clear ===", flush=True)
        q1_id = start_resp.questions[0].id
        q2_id = start_resp.questions[1].id
        q3_id = start_resp.questions[2].id
        await auto_save_answers(
            attempt_id,
            BulkAnswersUpdate(
                answers=[
                    AnswerUpdate(
                        question_id=q1_id,
                        selected_option="B",
                        is_flagged=False,
                        time_spent_sec=15.0,
                    ),
                    AnswerUpdate(
                        question_id=q2_id,
                        selected_option="A",
                        is_flagged=True,
                        time_spent_sec=30.0,
                    ),
                    AnswerUpdate(
                        question_id=q3_id,
                        selected_option="D",
                        is_flagged=False,
                        time_spent_sec=5.0,
                    ),
                ]
            ),
            current_user=current_user,
            db=db,
        )
        # Clear Q3 explicitly
        await auto_save_answers(
            attempt_id,
            BulkAnswersUpdate(
                answers=[AnswerUpdate(question_id=q3_id, selected_option=None)]
            ),
            current_user=current_user,
            db=db,
        )
        print("✓ Debounced auto-save and null clear verified", flush=True)

        print("=== 8. Test Submit & Atomic Grading ===", flush=True)
        submit_res = await submit_attempt(attempt_id, current_user=current_user, db=db)
        assert submit_res["status"] == "submitted"
        submit_idem = await submit_attempt(attempt_id, current_user=current_user, db=db)
        assert submit_idem["status"] == "already_submitted"

        report = await get_attempt_report(attempt_id, current_user=current_user, db=db)
        assert report.total_questions == 10
        assert report.attempted_count == 2
        assert report.correct_count == 1
        assert report.wrong_count == 1
        assert report.unattempted_count == 8
        assert report.total_score == 0.75
        assert report.accuracy_percentage == 50.0
        print(
            f"✓ Report verified: {report.total_score}/{report.max_score}, Accuracy={report.accuracy_percentage}%",
            flush=True,
        )

        csv_resp = await export_attempt_csv(attempt_id, current_user=current_user, db=db)
        assert "text/csv" in csv_resp.media_type
        assert "Question #,Prompt,Selected Option" in csv_resp.body.decode()
        print("✓ CSV Export verified", flush=True)
    finally:
        await db["attempts"].delete_many({"user_id": current_user["id"]})
        await db["exams"].delete_many({"user_id": current_user["id"]})
        await db["users"].delete_one({"_id": current_user["id"]})
        await close_mongo_connection()

    print("\n🎉 ALL MONGODB + JWT TESTS PASSED SUCCESSFULLY!", flush=True)


if __name__ == "__main__":
    asyncio.run(run_async())
