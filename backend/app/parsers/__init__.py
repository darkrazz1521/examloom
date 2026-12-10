"""
Parsers package.

Provides a shared ``parse_mcq_text`` helper used by both the DOCX and PDF
parsers to split raw text into structured question dicts, separating
trailing answer-key sections and inline Answer / Explanation lines.
"""

import re
from typing import Dict, List, Optional, Tuple


_KEY_HEADING_RE = re.compile(
    r"^\s*(?:answer\s*key|answers|answer\s*sheet|solution\s*key|solutions)\s*[:\-]?\s*$",
    re.IGNORECASE | re.MULTILINE,
)

_INLINE_ANS_EXACT_RE = re.compile(
    r"^\s*\(?\s*(?:answer|ans|correct\s*answer|correct\s*option|correct|key)\s*"
    r"(?:[:=\-\u2013]\s*|\s+)\(?([A-Da-d])\)?\.?\s*\)?\s*(.*)$",
    re.IGNORECASE,
)

_INLINE_ANS_EMBEDDED_RE = re.compile(
    r"\s*\(?\s*(?:answer|ans|correct\s*answer|correct\s*option|correct|key)\s*"
    r"[:=\-\u2013]\s*\(?([A-Da-d])\)?\.?\s*\)?\s*$",
    re.IGNORECASE,
)

_EXPLANATION_LINE_RE = re.compile(
    r"^\s*(?:explanation|explain|rationale|reason|solution)\s*[:\-]\s*(.*)$",
    re.IGNORECASE,
)


def split_trailing_key_section(text: str) -> Tuple[str, str]:
    """Split document text into (question_body, trailing_key_section)."""
    normalized = text.replace("\r\n", "\n").replace("\r", "\n")
    m = _KEY_HEADING_RE.search(normalized)
    if m:
        return normalized[: m.start()], normalized[m.start() :]
    return normalized, ""


def parse_mcq_text(text: str) -> List[Dict]:
    """
    Split numbered MCQ text into a list of question dicts.

    Separates trailing Answer Key / Solutions sections first so numbered key
    entries never become phantom questions, handles inline Answer/Explanation
    lines cleanly without leaking into Option D, and discards blocks with
    fewer than 2 parsed options.
    """
    body_text, _ = split_trailing_key_section(text)
    lines = body_text.split("\n")

    questions: List[Dict] = []
    current_q: Optional[int] = None
    current_options: Dict[str, str] = {}
    current_text_lines: List[str] = []
    current_inline_answer: Optional[str] = None
    current_explanation_lines: List[str] = []
    in_explanation: bool = False

    q_start_re = re.compile(
        r"^\s*(?:Q(?:uestion)?\s*)?(\d+)\s*[.):\-]\s*(.*)", re.IGNORECASE
    )
    opt_re = re.compile(r"^\s*([A-Da-d])\s*[.):\-]\s*(.*)")

    def _flush() -> None:
        nonlocal current_inline_answer
        if current_q is not None and current_text_lines and len(current_options) >= 2:
            cleaned_options = dict(current_options)

            # Check if an inline answer marker was appended on the same line as the last option
            if current_inline_answer is None and cleaned_options:
                last_k = list(cleaned_options.keys())[-1]
                m_emb = _INLINE_ANS_EMBEDDED_RE.search(cleaned_options[last_k])
                if m_emb:
                    current_inline_answer = m_emb.group(1).upper()
                    cleaned_options[last_k] = _INLINE_ANS_EMBEDDED_RE.sub(
                        "", cleaned_options[last_k]
                    ).strip()

            explanation = " ".join(current_explanation_lines).strip() or None
            questions.append(
                {
                    "q_index": len(questions) + 1,
                    "prompt_text": " ".join(current_text_lines).strip(),
                    "options_json": cleaned_options,
                    "correct_option": current_inline_answer,
                    "key_source": "tier1" if current_inline_answer else None,
                    "explanation": explanation,
                }
            )

    for line in lines:
        line_stripped = line.strip()
        if not line_stripped:
            continue

        # Check standalone inline answer line before option/continuation parsing
        if current_q is not None and current_options:
            ans_match = _INLINE_ANS_EXACT_RE.match(line_stripped)
            if ans_match:
                current_inline_answer = ans_match.group(1).upper()
                trailing = ans_match.group(2).strip()
                if trailing:
                    exp_m = _EXPLANATION_LINE_RE.match(trailing)
                    if exp_m:
                        in_explanation = True
                        if exp_m.group(1).strip():
                            current_explanation_lines.append(exp_m.group(1).strip())
                continue

            exp_match = _EXPLANATION_LINE_RE.match(line_stripped)
            if exp_match:
                in_explanation = True
                if exp_match.group(1).strip():
                    current_explanation_lines.append(exp_match.group(1).strip())
                continue

        q_match = q_start_re.match(line_stripped)
        opt_match = opt_re.match(line_stripped)

        # An option line takes priority over a question-start line to avoid
        # misreading "A. something" as question 'A'.
        if opt_match and current_q is not None and not in_explanation:
            key = opt_match.group(1).upper()
            val = opt_match.group(2).strip()
            current_options[key] = val

        elif q_match and not opt_match:
            _flush()
            rest = q_match.group(2).strip()
            current_text_lines = [rest] if rest else []
            current_options = {}
            current_q = int(q_match.group(1))
            current_inline_answer = None
            current_explanation_lines = []
            in_explanation = False

        elif current_q is not None and in_explanation:
            current_explanation_lines.append(line_stripped)

        elif current_q is not None and not current_options:
            # Continuation of question text (before any options appear)
            current_text_lines.append(line_stripped)

        elif current_q is not None and current_options:
            # Continuation of the last option text (until answer/explanation starts)
            if current_inline_answer is None:
                last_key = list(current_options.keys())[-1]
                current_options[last_key] += " " + line_stripped

    _flush()
    return questions
