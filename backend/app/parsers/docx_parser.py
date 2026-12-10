"""Word-document (.docx) parser via python-docx."""

import io
from typing import Dict, List

from docx import Document

from app.parsers import parse_mcq_text


def parse_docx(content: bytes) -> List[Dict]:
    """Parse a .docx file and return a list of question dicts."""
    doc = Document(io.BytesIO(content))
    paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
    full_text = "\n".join(paragraphs)
    return parse_mcq_text(full_text)


def extract_raw_text(content: bytes) -> str:
    """Return the raw joined text of a .docx (used by answer_detector)."""
    doc = Document(io.BytesIO(content))
    return "\n".join(p.text for p in doc.paragraphs)
