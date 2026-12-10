"""Attempt status enum for MongoDB documents."""

import enum


class AttemptStatus(str, enum.Enum):
    active = "active"
    submitted = "submitted"
    expired = "expired"
