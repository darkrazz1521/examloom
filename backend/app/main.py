"""FastAPI application entry point."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine, init_db
from app.routers.uploads import router as uploads_router
from app.routers.exams import router as exams_router
from app.routers.attempts import router as attempts_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield
    engine.dispose()


app = FastAPI(
    title="ExamLoom API",
    description="High-performance backend for automated MCQ testing, document parsing, and diagnostic grading.",
    version="1.0.0",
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
app.include_router(uploads_router, prefix="/api/v1")
app.include_router(exams_router, prefix="/api/v1")
app.include_router(attempts_router, prefix="/api/v1")


@app.get("/api/v1/health", tags=["Health"])
def health_check():
    """Health check endpoint."""
    return {"status": "ok", "service": "ExamLoom API"}


@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Welcome to ExamLoom API",
        "docs": "/docs",
        "health": "/api/v1/health",
    }
