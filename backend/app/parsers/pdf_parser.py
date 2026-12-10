"""PDF parser using PyMuPDF with pdfplumber fallback."""

import io
from typing import Dict, List

from app.parsers import parse_mcq_text


def parse_pdf(content: bytes) -> List[Dict]:
    """Parse a PDF file and return a list of question dicts."""
    text = _extract_with_pymupdf(content)
    if not text.strip():
        text = _extract_with_pdfplumber(content)
    if not text.strip():
        return []
    return parse_mcq_text(text)


def extract_raw_text(content: bytes) -> str:
    """Return full raw text from PDF (used by answer_detector)."""
    text = _extract_with_pymupdf(content)
    if not text.strip():
        text = _extract_with_pdfplumber(content)
    return text


# ── extraction helpers ────────────────────────────────────────────────

def _extract_with_pymupdf(content: bytes) -> str:
    try:
        import pymupdf

        doc = pymupdf.open(stream=content, filetype="pdf")
        parts = [page.get_text() for page in doc]
        doc.close()
        return "\n".join(parts)
    except Exception:
        return ""


def _extract_with_pdfplumber(content: bytes) -> str:
    try:
        import pdfplumber

        parts: List[str] = []
        with pdfplumber.open(io.BytesIO(content)) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    parts.append(page_text)
        return "\n".join(parts)
    except Exception:
        return ""
