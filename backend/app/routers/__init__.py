"""Routers package."""

from app.routers.ai import router as ai_router
from app.routers.auth import router as auth_router
from app.routers.attempts import router as attempts_router
from app.routers.exams import router as exams_router
from app.routers.uploads import router as uploads_router

__all__ = ["ai_router", "auth_router", "uploads_router", "exams_router", "attempts_router"]
