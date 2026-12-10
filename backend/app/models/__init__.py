"""Domain enums for MongoDB documents."""

from app.models.attempt import AttemptStatus  # noqa: F401
from app.models.exam import SourceType  # noqa: F401

__all__ = [
    "SourceType",
    "AttemptStatus",
]
