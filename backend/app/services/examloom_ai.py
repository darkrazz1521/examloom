"""Async HTTP client for the custom ExamLoom-1.5B Modal inference API."""

import re
from typing import Any, Dict, List, Optional, Tuple

import httpx
from fastapi import HTTPException, status

from app.config import settings


def _build_headers() -> Dict[str, str]:
    headers = {"Content-Type": "application/json"}
    api_key = settings.EXAMLOOM_API_KEY.strip()
    if api_key:
        headers["X-API-Key"] = api_key
    return headers


def chunk_study_text(text: str, max_chars: int = 2000) -> List[str]:
    """Split long study text into ~2,000-character chunks along paragraph/sentence bounds."""
    cleaned = re.sub(r"\n{3,}", "\n\n", text.strip())
    if not cleaned:
        return []
    if len(cleaned) <= max_chars:
        return [cleaned]

    paragraphs = [p.strip() for p in cleaned.split("\n\n") if p.strip()]
    chunks: List[str] = []
    current: List[str] = []
    current_len = 0

    for para in paragraphs:
        if len(para) > max_chars:
            if current:
                chunks.append("\n\n".join(current))
                current = []
                current_len = 0
            # Split oversized paragraph into slices on whitespace
            start = 0
            while start < len(para):
                end = min(start + max_chars, len(para))
                if end < len(para):
                    space_idx = para.rfind(" ", start, end)
                    if space_idx > start + max_chars // 2:
                        end = space_idx
                chunks.append(para[start:end].strip())
                start = end
            continue

        added_len = len(para) + (2 if current else 0)
        if current_len + added_len > max_chars and current:
            chunks.append("\n\n".join(current))
            current = [para]
            current_len = len(para)
        else:
            current.append(para)
            current_len += added_len

    if current:
        chunks.append("\n\n".join(current))

    return [c for c in chunks if c]


def _normalize_options(raw_opts: Any) -> Dict[str, str]:
    if isinstance(raw_opts, dict):
        out: Dict[str, str] = {}
        for k in ("A", "B", "C", "D"):
            val = raw_opts.get(k) or raw_opts.get(k.lower())
            if val is not None and str(val).strip():
                out[k] = str(val).strip()
        return out
    return {}


def _normalize_correct_option(val: Any) -> Optional[str]:
    if val is None:
        return None
    s = str(val).strip().upper()
    if len(s) >= 1 and s[0] in ("A", "B", "C", "D"):
        return s[0]
    return None


async def _call_modal(path: str, payload: Dict[str, Any]) -> Tuple[Dict[str, Any], float]:
    base_url = settings.EXAMLOOM_LLM_URL.rstrip("/")
    url = f"{base_url}{path}"

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(url, json=payload, headers=_build_headers())
            resp.raise_for_status()
            body = resp.json()
    except httpx.TimeoutException as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="ExamLoom AI model timed out while warming up or generating. Please retry.",
        ) from exc
    except httpx.HTTPStatusError as exc:
        detail_msg = exc.response.text[:300] if exc.response is not None else str(exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"ExamLoom AI service returned HTTP {exc.response.status_code}: {detail_msg}",
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unable to reach ExamLoom AI service: {str(exc)}",
        ) from exc

    data = body.get("data")
    if data is None:
        data = body if isinstance(body, dict) else {}
    latency = float(body.get("latency_sec", 0.0) or 0.0)
    return data, latency


async def generate_quiz_questions(
    study_text: str,
    topic: str,
    count: int = 5,
    difficulty: str = "medium",
) -> Tuple[List[Dict[str, Any]], float]:
    """
    Generate up to ``count`` (1-15) MCQs via Modal ``/v1/generate-mcq``.
    Long study text is chunked into ~2,000-char chunks and queried in batches of 3-5.
    """
    target_count = max(1, min(int(count), 15))
    clean_topic = (topic or "").strip() or "General Knowledge"
    chunks = chunk_study_text(study_text, max_chars=2000)

    if not chunks:
        # Topic-only generation
        chunks = [f"Create exam-grade multiple-choice questions on the topic: {clean_topic}."]

    collected: List[Dict[str, Any]] = []
    seen_prompts: set[str] = set()
    total_latency = 0.0

    # Determine batch calls (max 5 questions per Modal call, bounded attempts)
    max_calls = max(len(chunks), (target_count + 2) // 3) + 2
    call_idx = 0

    while len(collected) < target_count and call_idx < max_calls:
        chunk_text = chunks[call_idx % len(chunks)]
        remaining = target_count - len(collected)
        if remaining <= 5:
            batch_count = remaining
        elif remaining <= 8:
            batch_count = 4
        else:
            batch_count = 5

        data, latency = await _call_modal(
            "/v1/generate-mcq",
            {
                "study_text": chunk_text,
                "topic": clean_topic,
                "count": batch_count,
                "difficulty": difficulty,
            },
        )
        total_latency += latency

        raw_questions = data.get("questions", []) if isinstance(data, dict) else []
        for raw_q in raw_questions:
            if not isinstance(raw_q, dict):
                continue
            prompt = str(raw_q.get("prompt_text", "")).strip()
            options = _normalize_options(raw_q.get("options") or raw_q.get("options_json"))
            if not prompt or len(options) < 2:
                continue

            norm_key = prompt.lower()
            if norm_key in seen_prompts:
                continue
            seen_prompts.add(norm_key)

            correct = _normalize_correct_option(raw_q.get("correct_option"))
            collected.append(
                {
                    "q_index": len(collected) + 1,
                    "prompt_text": prompt,
                    "options_json": options,
                    "correct_option": correct,
                    "explanation": (
                        str(raw_q.get("explanation")).strip()
                        if raw_q.get("explanation")
                        else None
                    ),
                    "topic_tag": str(raw_q.get("topic_tag") or clean_topic).strip(),
                    "difficulty": str(raw_q.get("difficulty") or difficulty).strip(),
                    "key_source": "ai" if correct else None,
                }
            )
            if len(collected) >= target_count:
                break

        call_idx += 1

    return collected, round(total_latency, 3)


async def solve_and_explain(
    prompt_text: str,
    options: Dict[str, str],
    topic_tag: str = "General",
    selected_option: Optional[str] = None,
) -> Tuple[Dict[str, Any], float]:
    data, latency = await _call_modal(
        "/v1/solve-explain",
        {
            "prompt_text": prompt_text,
            "options": options,
            "topic_tag": topic_tag or "General",
            "selected_option": selected_option.upper() if selected_option else None,
        },
    )
    return {
        "correct_option": _normalize_correct_option(data.get("correct_option")),
        "explanation": str(data.get("explanation", "")).strip(),
        "topic_tag": str(data.get("topic_tag") or topic_tag or "General").strip(),
    }, round(latency, 3)


async def generate_variant(
    prompt_text: str,
    options: Dict[str, str],
    correct_option: str,
    topic_tag: str = "General",
) -> Tuple[Dict[str, Any], float]:
    data, latency = await _call_modal(
        "/v1/variant-mcq",
        {
            "prompt_text": prompt_text,
            "options": options,
            "correct_option": correct_option.upper(),
            "topic_tag": topic_tag or "General",
        },
    )
    return {
        "prompt_text": str(data.get("prompt_text", "")).strip(),
        "options": _normalize_options(data.get("options")),
        "correct_option": _normalize_correct_option(data.get("correct_option")),
        "explanation": (
            str(data.get("explanation")).strip() if data.get("explanation") else None
        ),
        "topic_tag": str(data.get("topic_tag") or topic_tag or "General").strip(),
        "difficulty": str(data.get("difficulty") or "medium").strip(),
    }, round(latency, 3)


async def generate_distractors(
    prompt_text: str,
    correct_answer: str,
    topic_tag: str = "General",
) -> Tuple[List[str], float]:
    data, latency = await _call_modal(
        "/v1/distractors",
        {
            "prompt_text": prompt_text,
            "correct_answer": correct_answer,
            "topic_tag": topic_tag or "General",
        },
    )
    raw = data.get("distractors", []) if isinstance(data, dict) else []
    distractors = [str(item).strip() for item in raw if str(item).strip()][:3]
    return distractors, round(latency, 3)


async def clean_parse(raw_text: str) -> Tuple[Dict[str, Any], float]:
    data, latency = await _call_modal(
        "/v1/clean-parse",
        {"raw_text": raw_text},
    )
    return {
        "prompt_text": str(data.get("prompt_text", "")).strip(),
        "options": _normalize_options(data.get("options")),
        "correct_option": _normalize_correct_option(data.get("correct_option")),
        "explanation": (
            str(data.get("explanation")).strip() if data.get("explanation") else None
        ),
        "topic_tag": str(data.get("topic_tag") or "General").strip(),
        "difficulty": str(data.get("difficulty") or "medium").strip(),
    }, round(latency, 3)


async def clean_parse_fallback_blocks(raw_text: str, max_blocks: int = 8) -> List[Dict[str, Any]]:
    """
    Smart fallback when regex MCQ extraction fails on messy/unstructured text.
    Splits raw text into candidate blocks and runs Modal ``/v1/clean-parse``.
    """
    blocks = [b.strip() for b in re.split(r"\n\s*\n+", raw_text.strip()) if len(b.strip()) >= 25]
    if len(blocks) <= 1:
        blocks = chunk_study_text(raw_text, max_chars=1200)

    parsed: List[Dict[str, Any]] = []
    seen: set[str] = set()
    for block in blocks[:max_blocks]:
        try:
            res, _ = await clean_parse(block)
        except HTTPException:
            continue
        prompt = res.get("prompt_text", "").strip()
        opts = res.get("options") or {}
        if not prompt or len(opts) < 2:
            continue
        if prompt.lower() in seen:
            continue
        seen.add(prompt.lower())
        corr = res.get("correct_option")
        parsed.append(
            {
                "q_index": len(parsed) + 1,
                "prompt_text": prompt,
                "options_json": opts,
                "correct_option": corr,
                "key_source": "ai" if corr else None,
                "explanation": res.get("explanation"),
            }
        )
    return parsed
