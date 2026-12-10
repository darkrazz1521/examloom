"""
4-tier answer-key detection engine.

Tier 1 – Inline markers   : "Answer: A" / "Ans: (B)" / "Key - C" / "Correct Option: D"
Tier 2 – Marked options   : asterisks, check-marks, or "(correct)" tags on an option
Tier 3 – Answer-key block : a dedicated section at the end of the document mapping
                            question numbers to answer letters
(manual)                  : user-supplied via the PATCH endpoint (not auto-detected)
"""

import re
from typing import Dict, List, Optional

from app.parsers import split_trailing_key_section


# ── public API ────────────────────────────────────────────────────────

def detect_answers(
    questions: List[Dict],
    raw_text: str = "",
) -> List[Dict]:
    """
    Walk through *questions* and try to fill in ``correct_option`` /
    ``key_source`` using tiers 1-3. Returns the mutated list.
    """
    tier3_map = _detect_tier3_answer_key(raw_text, len(questions))

    for q in questions:
        if q.get("correct_option"):
            continue

        idx = q["q_index"]

        # Tier 1 – inline answer marker in prompt text or trailing inside an option
        answer = _detect_tier1_inline(q["prompt_text"])
        if answer:
            q["correct_option"] = answer
            q["key_source"] = "tier1"
            q["prompt_text"] = _clean_answer_marker(q["prompt_text"])
            continue

        opts = q.get("options_json", {})
        opt_inline_answer = None
        for opt_k, opt_v in list(opts.items()):
            found = _detect_tier1_inline(opt_v)
            if found:
                opt_inline_answer = found
                opts[opt_k] = _clean_answer_marker(opt_v)
                break
        if opt_inline_answer:
            q["correct_option"] = opt_inline_answer
            q["key_source"] = "tier1"
            continue

        # Tier 2 – marked option (asterisk, tick, "(correct)")
        answer = _detect_tier2_marked_options(opts)
        if answer:
            q["correct_option"] = answer
            q["key_source"] = "tier2"
            q["options_json"] = _clean_option_markers(opts)
            continue

        # Tier 3 – answer-key section at the end of the doc
        if idx in tier3_map:
            q["correct_option"] = tier3_map[idx]
            q["key_source"] = "tier3"
            continue

    return questions


# ── Tier 1 ────────────────────────────────────────────────────────────

_TIER1_PATTERNS = [
    re.compile(
        r"(?:answer|ans|correct\s*answer|correct\s*option|correct|key)\s*[:=]\s*\(?([A-Da-d])\)?",
        re.I,
    ),
    re.compile(r"\((?:answer|ans|correct|key)\s*[:=]?\s*([A-Da-d])\)", re.I),
    re.compile(r"(?:answer|ans|correct\s*option|key)\s*[-\u2013]\s*\(?([A-Da-d])\)?", re.I),
]


def _detect_tier1_inline(text: str) -> Optional[str]:
    for pat in _TIER1_PATTERNS:
        m = pat.search(text)
        if m:
            return m.group(1).upper()
    return None


def _clean_answer_marker(text: str) -> str:
    for pat in _TIER1_PATTERNS:
        text = pat.sub("", text).strip()
    text = re.sub(r"\(\s*\)", "", text).strip()
    return text


# ── Tier 2 ────────────────────────────────────────────────────────────

def _detect_tier2_marked_options(options: Dict[str, str]) -> Optional[str]:
    for key, value in options.items():
        v = value.strip()
        if v and v[0] in ("*", "\u2192", "\u2713", "\u2714"):
            return key.upper()
        if v and v[-1] in ("*", "\u2713", "\u2714"):
            return key.upper()
        if v.startswith(">>"):
            return key.upper()
        if re.search(r"\(correct\)", v, re.I) or re.search(r"\(answer\)", v, re.I):
            return key.upper()
    return None


def _clean_option_markers(options: Dict[str, str]) -> Dict[str, str]:
    cleaned: Dict[str, str] = {}
    for key, value in options.items():
        v = value.strip().lstrip("*\u2192>>").rstrip("*\u2713\u2714").strip()
        v = re.sub(r"\(correct\)", "", v, flags=re.I)
        v = re.sub(r"\(answer\)", "", v, flags=re.I)
        cleaned[key] = v.strip()
    return cleaned


# ── Tier 3 ────────────────────────────────────────────────────────────

_KEY_SECTION_RE = re.compile(
    r"(?:answer\s*key|answers|answer\s*sheet|solution\s*key|solutions)\s*[:\-]?\s*\n(.*)",
    re.I | re.S,
)
_ENTRY_RE = re.compile(
    r"(?:Q(?:uestion)?\s*)?(\d+)\s*[.):\-\u2013]\s*([A-Da-d])\b", re.I
)


def _detect_tier3_answer_key(raw_text: str, num_questions: int) -> Dict[int, str]:
    if not raw_text:
        return {}

    _, key_section = split_trailing_key_section(raw_text)
    section_text = key_section
    if not section_text:
        normalized = raw_text.replace("\r\n", "\n").replace("\r", "\n")
        m = _KEY_SECTION_RE.search(normalized)
        if m:
            section_text = m.group(1)
        else:
            lines = normalized.strip().split("\n")
            tail_len = min(len(lines), num_questions + 15)
            section_text = "\n".join(lines[-tail_len:])

    answers: Dict[int, str] = {}
    for match in _ENTRY_RE.finditer(section_text):
        q_num = int(match.group(1))
        letter = match.group(2).upper()
        if letter in ("A", "B", "C", "D"):
            answers[q_num] = letter

    threshold = min(3, max(1, int(num_questions * 0.3)))
    if len(answers) >= threshold:
        return answers

    return {}
