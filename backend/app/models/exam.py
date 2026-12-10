"""Exam and Question domain enums/constants for MongoDB documents."""

import enum


class SourceType(str, enum.Enum):
    pdf = "pdf"
    csv = "csv"
    docx = "docx"
