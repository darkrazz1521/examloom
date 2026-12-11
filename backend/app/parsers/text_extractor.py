"""Unified multi-format document text extractor (.pdf, .docx, .pptx, .txt, .csv)."""

import io
from typing import List

from app.parsers.csv_parser import _detect_delimiter
from app.parsers.docx_parser import extract_raw_text as extract_docx_text
from app.parsers.pdf_parser import extract_raw_text as extract_pdf_text


def extract_pptx_text(content: bytes) -> str:
    """Extract slide titles, bullet paragraphs, and table text from a .pptx deck."""
    from pptx import Presentation

    prs = Presentation(io.BytesIO(content))
    slides_text: List[str] = []

    for idx, slide in enumerate(prs.slides, start=1):
        lines: List[str] = []
        title_shape = getattr(slide.shapes, "title", None)
        if title_shape is not None and getattr(title_shape, "text", "").strip():
            lines.append(f"Slide {idx}: {title_shape.text.strip()}")
        else:
            lines.append(f"Slide {idx}")

        for shape in slide.shapes:
            if title_shape is not None and shape == title_shape:
                continue
            if getattr(shape, "has_text_frame", False):
                for paragraph in shape.text_frame.paragraphs:
                    txt = paragraph.text.strip()
                    if txt:
                        lines.append(txt)
            if getattr(shape, "has_table", False):
                for row in shape.table.rows:
                    cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                    if cells:
                        lines.append(" | ".join(cells))

        if len(lines) > 1 or (title_shape is not None and getattr(title_shape, "text", "").strip()):
            slides_text.append("\n".join(lines))

    return "\n\n".join(slides_text)


def extract_txt_text(content: bytes) -> str:
    """Decode plain text bytes safely."""
    for encoding in ("utf-8-sig", "utf-8", "latin-1"):
        try:
            return content.decode(encoding)
        except UnicodeDecodeError:
            continue
    return content.decode("utf-8", errors="replace")


def extract_csv_text(content: bytes) -> str:
    """Convert CSV bytes to clean readable lines for study-material AI generation."""
    import csv

    raw = content.decode("utf-8-sig", errors="replace")
    delim = _detect_delimiter(raw)
    reader = csv.reader(io.StringIO(raw), delimiter=delim)
    lines: List[str] = []
    for row in reader:
        cleaned = [cell.strip() for cell in row if cell.strip()]
        if cleaned:
            lines.append(" — ".join(cleaned))
    return "\n".join(lines)


def extract_document_text(content: bytes, ext: str) -> str:
    """Extract readable plain text from .pdf, .docx, .pptx, .txt, or .csv bytes."""
    clean_ext = ext.lower().lstrip(".")
    if clean_ext == "pdf":
        return extract_pdf_text(content)
    if clean_ext == "docx":
        return extract_docx_text(content)
    if clean_ext == "pptx":
        return extract_pptx_text(content)
    if clean_ext == "txt":
        return extract_txt_text(content)
    if clean_ext == "csv":
        return extract_csv_text(content)
    raise ValueError(f"Unsupported document extension: .{clean_ext}")
