"""CSV ingestion with BOM-safe decoding, delimiter detection, and fuzzy header mapping."""

import csv
import io
from typing import Dict, List, Optional

import pandas as pd

# Map many common header spellings -> canonical field name
_HEADER_MAP: Dict[str, str] = {
    # Question text
    "question": "prompt_text",
    "prompt": "prompt_text",
    "question_text": "prompt_text",
    "questiontext": "prompt_text",
    "q": "prompt_text",
    "text": "prompt_text",
    "stem": "prompt_text",
    "prompt_text": "prompt_text",
    # Option A
    "option_a": "A", "opt_a": "A", "choice_a": "A", "option a": "A", "a": "A",
    # Option B
    "option_b": "B", "opt_b": "B", "choice_b": "B", "option b": "B", "b": "B",
    # Option C
    "option_c": "C", "opt_c": "C", "choice_c": "C", "option c": "C", "c": "C",
    # Option D
    "option_d": "D", "opt_d": "D", "choice_d": "D", "option d": "D", "d": "D",
    # Answer
    "answer": "correct_option",
    "correct": "correct_option",
    "key": "correct_option",
    "correct_answer": "correct_option",
    "ans": "correct_option",
    "correct_option": "correct_option",
    # Explanation
    "explanation": "explanation",
    "explain": "explanation",
    "rationale": "explanation",
    "reason": "explanation",
    "solution": "explanation",
}


def _fuzzy_map(header: str) -> Optional[str]:
    """Normalise a raw header string and look it up in the mapping table."""
    normalised = header.strip().lstrip("\ufeff").lower().replace(" ", "_").replace("-", "_")
    return _HEADER_MAP.get(normalised)


def _detect_delimiter(text: str) -> str:
    """Auto-detect CSV delimiter using csv.Sniffer with comma fallback."""
    sample = "\n".join(text.splitlines()[:10])
    try:
        dialect = csv.Sniffer().sniff(sample, delimiters=",;\t|")
        return dialect.delimiter
    except csv.Error:
        return ","


def parse_csv(content: bytes) -> List[Dict]:
    """Parse CSV bytes into a list of question dicts."""
    text = content.decode("utf-8-sig", errors="replace")
    delimiter = _detect_delimiter(text)
    df = pd.read_csv(io.StringIO(text), sep=delimiter)

    # Build column rename map
    rename: Dict[str, str] = {}
    for col in df.columns:
        mapped = _fuzzy_map(str(col))
        if mapped:
            rename[col] = mapped
    df = df.rename(columns=rename)

    questions: List[Dict] = []
    for _, row in df.iterrows():
        options: Dict[str, str] = {}
        for key in ("A", "B", "C", "D"):
            if key in df.columns:
                val = row.get(key, "")
                options[key] = str(val).strip() if pd.notna(val) else ""

        prompt = str(row.get("prompt_text", "")).strip() if pd.notna(row.get("prompt_text")) else ""
        if not prompt:
            continue

        correct: Optional[str] = None
        key_source: Optional[str] = None
        if "correct_option" in df.columns and pd.notna(row.get("correct_option")):
            raw = str(row["correct_option"]).strip().upper()
            if raw in ("A", "B", "C", "D"):
                correct = raw
                key_source = "tier1"

        explanation: Optional[str] = None
        if "explanation" in df.columns and pd.notna(row.get("explanation")):
            explanation = str(row["explanation"]).strip()

        questions.append(
            {
                "q_index": len(questions) + 1,
                "prompt_text": prompt,
                "options_json": options,
                "correct_option": correct,
                "key_source": key_source,
                "explanation": explanation,
            }
        )

    return questions
