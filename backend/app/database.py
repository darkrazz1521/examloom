"""MongoDB Atlas async connection and lifecycle helpers via Motor."""

from typing import Optional
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo import ASCENDING, DESCENDING

from app.config import settings

_client: Optional[AsyncIOMotorClient] = None
_db: Optional[AsyncIOMotorDatabase] = None


async def init_indexes(db: AsyncIOMotorDatabase) -> None:
    """Create required MongoDB indexes on application startup."""
    await db["users"].create_index([("email", ASCENDING)], unique=True)
    await db["exams"].create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
    await db["attempts"].create_index(
        [("user_id", ASCENDING), ("status", ASCENDING), ("submitted_at", DESCENDING)]
    )
    await db["attempts"].create_index([("user_id", ASCENDING), ("exam_id", ASCENDING)])


async def connect_to_mongo() -> None:
    """Establish MongoDB Atlas connection and verify health."""
    global _client, _db
    if not settings.MONGODB_URI.strip():
        print(
            "⚠️  MONGODB_URI is not set in backend/.env. "
            "Configure MONGODB_URI to enable database operations.",
            flush=True,
        )
        _client = None
        _db = None
        return

    _client = AsyncIOMotorClient(
        settings.MONGODB_URI.strip(),
        tz_aware=True,
        serverSelectionTimeoutMS=8000,
    )
    _db = _client[settings.MONGODB_DB_NAME]
    await _db.command("ping")
    await init_indexes(_db)


async def close_mongo_connection() -> None:
    """Close MongoDB client gracefully."""
    global _client, _db
    if _client is not None:
        _client.close()
    _client = None
    _db = None


def get_database() -> AsyncIOMotorDatabase:
    """FastAPI dependency returning active Motor database handle."""
    if _db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database unavailable. Configure MONGODB_URI in backend/.env and restart.",
        )
    return _db
