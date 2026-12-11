"""Async HTTP client for the custom ExamLoom-1.5B HF Space / Modal inference API."""

import difflib
import random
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
    hf_token = settings.HF_TOKEN.strip()
    if hf_token:
        headers["Authorization"] = f"Bearer {hf_token}"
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


def _normalize_prompt_for_dedup(prompt: str) -> str:
    return " ".join(re.sub(r"[^a-z0-9\s]", " ", prompt.lower()).split())


def is_near_duplicate(
    prompt: str,
    existing_prompts: List[str],
    threshold: float = 0.75,
) -> bool:
    """Return True if ``prompt`` closely matches any existing prompt (> threshold)."""
    norm_new = _normalize_prompt_for_dedup(prompt)
    if not norm_new:
        return False
    for existing in existing_prompts:
        norm_old = _normalize_prompt_for_dedup(existing)
        if norm_new == norm_old:
            return True
        if difflib.SequenceMatcher(None, norm_new, norm_old).ratio() > threshold:
            return True
    return False


def shuffle_mcq_options(mcq: Dict[str, Any]) -> Dict[str, Any]:
    """
    Randomly permute option texts across A/B/C/D and remap ``correct_option``
    to the new key corresponding to the original correct answer.
    """
    opts_field = "options_json" if "options_json" in mcq else "options"
    options = mcq.get(opts_field)
    if not isinstance(options, dict) or len(options) < 2:
        return mcq

    keys = sorted(options.keys())
    orig_correct = _normalize_correct_option(mcq.get("correct_option"))

    items = [(k, options[k]) for k in keys]
    random.shuffle(items)

    shuffled_options = {
        new_k: text for new_k, (_, text) in zip(keys, items)
    }

    new_correct = orig_correct
    if orig_correct:
        for new_k, (old_k, _) in zip(keys, items):
            if old_k == orig_correct:
                new_correct = new_k
                break

    updated = dict(mcq)
    updated[opts_field] = shuffled_options
    updated["correct_option"] = new_correct
    return updated


async def fetch_wikipedia_extract(topic: str, max_chars: int = 2200) -> str:
    """
    Fetch a plaintext Wikipedia summary/article extract (~2,200 chars) for topic-only
    quiz generation via the MediaWiki API, returning empty string gracefully on miss.
    """
    clean_topic = (topic or "").strip()
    if not clean_topic:
        return ""

    url = "https://en.wikipedia.org/w/api.php"
    params = {
        "action": "query",
        "prop": "extracts",
        "explaintext": "1",
        "exchars": str(max_chars),
        "redirects": "1",
        "format": "json",
        "titles": clean_topic,
    }
    headers = {"User-Agent": "ExamLoom/2.1 (https://github.com/darkrazz1521/examloom)"}

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url, params=params, headers=headers)
            resp.raise_for_status()
            payload = resp.json()
    except Exception:
        return ""

    pages = payload.get("query", {}).get("pages", {})
    if not isinstance(pages, dict):
        return ""

    for page_id, page_data in pages.items():
        if str(page_id) == "-1" or not isinstance(page_data, dict):
            continue
        extract = str(page_data.get("extract", "")).strip()
        if len(extract) >= 80:
            return extract[:max_chars]

    return ""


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
    - Uses Wikipedia mini-RAG when generating from a topic without study_text.
    - Chunks long study text into ~2,000-char chunks in batches of 3-5.
    - Deduplicates near-identical prompts (SequenceMatcher > 0.75) + 1 extra top-up call if short.
    - Shuffles A-D options and remaps correct_option to eliminate Option-A bias.
    """
    target_count = max(1, min(int(count), 15))
    clean_topic = (topic or "").strip() or "General Knowledge"
    req_difficulty = difficulty.strip().lower()
    if req_difficulty not in {"easy", "medium", "hard", "mixed"}:
        req_difficulty = "medium"

    effective_text = (study_text or "").strip()
    if not effective_text and topic and topic.strip():
        wiki_extract = await fetch_wikipedia_extract(topic.strip(), max_chars=2200)
        if wiki_extract:
            effective_text = wiki_extract

    chunks = chunk_study_text(effective_text, max_chars=2000)
    if not chunks:
        chunks = [f"Create exam-grade multiple-choice questions on the topic: {clean_topic}."]

    collected: List[Dict[str, Any]] = []
    accepted_prompts: List[str] = []
    total_latency = 0.0
    had_duplicates = False

    base_calls = max(len(chunks), (target_count + 2) // 3)
    max_calls = base_calls
    call_idx = 0

    while len(collected) < target_count:
        if call_idx >= max_calls:
            # Allow 1 extra top-up call if near-duplicate filtering or partial batch left us short
            if call_idx == base_calls and (had_duplicates or len(collected) < target_count):
                max_calls += 1
            else:
                break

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
                "difficulty": req_difficulty,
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

            if is_near_duplicate(prompt, accepted_prompts, threshold=0.75):
                had_duplicates = True
                continue
            accepted_prompts.append(prompt)

            correct = _normalize_correct_option(raw_q.get("correct_option"))
            model_diff = str(raw_q.get("difficulty") or "").strip().lower()
            if req_difficulty in {"easy", "medium", "hard"}:
                final_diff = req_difficulty
            elif model_diff in {"easy", "medium", "hard"}:
                final_diff = model_diff
            else:
                final_diff = "medium"

            item = shuffle_mcq_options(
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
                    "difficulty": final_diff,
                    "key_source": "ai" if correct else None,
                }
            )
            collected.append(item)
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
    variant = shuffle_mcq_options(
        {
            "prompt_text": str(data.get("prompt_text", "")).strip(),
            "options": _normalize_options(data.get("options")),
            "correct_option": _normalize_correct_option(data.get("correct_option")),
            "explanation": (
                str(data.get("explanation")).strip() if data.get("explanation") else None
            ),
            "topic_tag": str(data.get("topic_tag") or topic_tag or "General").strip(),
            "difficulty": str(data.get("difficulty") or "medium").strip().lower(),
        }
    )
    return variant, round(latency, 3)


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
