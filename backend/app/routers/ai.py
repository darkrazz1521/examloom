"""AI endpoints proxying to ExamLoom-1.5B Modal service."""

import os
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.parsers.text_extractor import extract_document_text
from app.schemas.ai import (
    CleanParseRequest,
    CleanParseResponse,
    DistractorsRequest,
    DistractorsResponse,
    GenerateQuizResponse,
    GeneratedQuestionItem,
    SolveExplainRequest,
    SolveExplainResponse,
    VariantRequest,
    VariantResponse,
)
from app.services import examloom_ai
from app.services.auth import get_current_user

router = APIRouter(tags=["ExamLoom AI"])

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB
SUPPORTED_AI_EXTS = {"pdf", "docx", "pptx", "txt", "csv"}


@router.post("/generate-quiz", response_model=GenerateQuizResponse)
async def generate_quiz(
    file: Optional[UploadFile] = File(None),
    topic: Optional[str] = Form(None),
    study_text: Optional[str] = Form(None),
    count: int = Form(5),
    difficulty: str = Form("medium"),
    current_user: dict = Depends(get_current_user),
):
    """
    Generate MCQs from uploaded study material (.pdf, .docx, .pptx, .txt, .csv),
    pasted study text, or a topic prompt via ExamLoom-1.5B on Modal.
    """
    if count < 1 or count > 15:
        raise HTTPException(
            status_code=400, detail="Question count must be between 1 and 15."
        )

    diff = difficulty.strip().lower()
    if diff not in {"easy", "medium", "hard", "mixed"}:
        diff = "medium"

    extracted_text = (study_text or "").strip()
    derived_title = (topic or "").strip()

    if file is not None and file.filename:
        filename = file.filename
        ext = os.path.splitext(filename)[1].lower().lstrip(".")
        if ext not in SUPPORTED_AI_EXTS:
            raise HTTPException(
                status_code=400,
                detail="Unsupported study material format. Upload .pdf, .docx, .pptx, .txt, or .csv.",
            )
        content = await file.read()
        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(status_code=400, detail="File size exceeds 20 MB limit.")

        try:
            doc_text = extract_document_text(content, ext).strip()
        except Exception as exc:
            raise HTTPException(
                status_code=422,
                detail=f"Failed to read text from .{ext} file: {str(exc)}",
            ) from exc

        if not doc_text:
            raise HTTPException(
                status_code=422,
                detail="No readable text could be extracted from the uploaded file.",
            )

        extracted_text = f"{extracted_text}\n\n{doc_text}".strip() if extracted_text else doc_text
        if not derived_title:
            derived_title = (
                os.path.splitext(filename)[0].replace("_", " ").replace("-", " ").title()
            )

    clean_topic = (topic or "").strip() or derived_title or "Study Quiz"
    if not extracted_text and not (topic or "").strip():
        raise HTTPException(
            status_code=400,
            detail="Please provide a topic, study text, or upload a study document.",
        )

    questions, latency = await examloom_ai.generate_quiz_questions(
        study_text=extracted_text,
        topic=clean_topic,
        count=count,
        difficulty=diff,
    )

    if not questions:
        raise HTTPException(
            status_code=502,
            detail="ExamLoom AI could not extract or generate valid MCQs from the provided input.",
        )

    quiz_title = (
        derived_title
        if derived_title
        else f"{clean_topic} ({diff.title()})"
    )

    return GenerateQuizResponse(
        title=quiz_title,
        topic=clean_topic,
        difficulty=diff,
        total_questions=len(questions),
        questions=[GeneratedQuestionItem(**q) for q in questions],
        latency_sec=latency,
    )


@router.post("/solve-explain", response_model=SolveExplainResponse)
async def solve_explain(
    payload: SolveExplainRequest,
    current_user: dict = Depends(get_current_user),
):
    """Solve an MCQ and generate a concise explanation (auto-solve or mistake explanation)."""
    res, latency = await examloom_ai.solve_and_explain(
        prompt_text=payload.prompt_text,
        options=payload.options,
        topic_tag=payload.topic_tag or "General",
        selected_option=payload.selected_option,
    )
    return SolveExplainResponse(**res, latency_sec=latency)


@router.post("/variant", response_model=VariantResponse)
async def variant_mcq(
    payload: VariantRequest,
    current_user: dict = Depends(get_current_user),
):
    """Generate a fresh practice variant of an existing MCQ."""
    res, latency = await examloom_ai.generate_variant(
        prompt_text=payload.prompt_text,
        options=payload.options,
        correct_option=payload.correct_option,
        topic_tag=payload.topic_tag or "General",
    )
    return VariantResponse(**res, latency_sec=latency)


@router.post("/distractors", response_model=DistractorsResponse)
async def distractors(
    payload: DistractorsRequest,
    current_user: dict = Depends(get_current_user),
):
    """Generate 3 plausible wrong distractors for a question and correct answer."""
    items, latency = await examloom_ai.generate_distractors(
        prompt_text=payload.prompt_text,
        correct_answer=payload.correct_answer,
        topic_tag=payload.topic_tag or "General",
    )
    return DistractorsResponse(distractors=items, latency_sec=latency)


@router.post("/clean-parse", response_model=CleanParseResponse)
async def clean_parse(
    payload: CleanParseRequest,
    current_user: dict = Depends(get_current_user),
):
    """Clean-parse a messy raw MCQ block into structured fields."""
    res, latency = await examloom_ai.clean_parse(payload.raw_text)
    return CleanParseResponse(**res, latency_sec=latency)
