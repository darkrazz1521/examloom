"""Routers package."""

from app.routers.uploads import router as uploads_router
from app.routers.exams import router as exams_router
from app.routers.attempts import router as attempts_router

__all__ = ["uploads_router", "exams_router", "attempts_router"]
