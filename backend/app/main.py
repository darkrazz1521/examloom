"""FastAPI application entry point."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import close_mongo_connection, connect_to_mongo
from app.routers.ai import router as ai_router
from app.routers.auth import router as auth_router
from app.routers.uploads import router as uploads_router
from app.routers.exams import router as exams_router
from app.routers.attempts import router as attempts_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_to_mongo()
    yield
    await close_mongo_connection()


app = FastAPI(
    title="ExamLoom API",
    description="High-performance backend for automated MCQ testing, AI generation, document parsing, and diagnostic grading.",
    version="2.1.0",
    lifespan=lifespan,
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API v1 routes
app.include_router(auth_router, prefix="/api/v1")
app.include_router(uploads_router, prefix="/api/v1")
app.include_router(exams_router, prefix="/api/v1")
app.include_router(attempts_router, prefix="/api/v1")

# Register AI routes at /api/ai (and /api/v1/ai alias)
app.include_router(ai_router, prefix="/api/ai")
app.include_router(ai_router, prefix="/api/v1/ai", include_in_schema=False)


@app.api_route("/api/v1/health", methods=["GET", "HEAD"], tags=["Health"])
async def health_check():
    """Health check endpoint supporting both GET and HEAD probes."""
    from app.database import _db

    return {
        "status": "ok",
        "service": "ExamLoom API",
        "database": "connected" if _db is not None else "unconfigured",
    }


@app.api_route("/", methods=["GET", "HEAD"], tags=["Root"])
async def root():
    return {
        "message": "Welcome to ExamLoom API",
        "docs": "/docs",
        "health": "/api/v1/health",
    }
