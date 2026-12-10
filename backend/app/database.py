"""SQLAlchemy engine and session factory."""

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker
from app.config import settings
from app.models.exam import Base

# If URL has aiosqlite, convert to standard sqlite
db_url = settings.DATABASE_URL.replace("+aiosqlite", "")

connect_args = {}
if "sqlite" in db_url:
    connect_args["check_same_thread"] = False

engine = create_engine(
    db_url,
    echo=False,
    connect_args=connect_args,
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


def init_db():
    """Create tables and apply lightweight additive column migrations for SQLite."""
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    if "attempt_answers" in inspector.get_table_names():
        columns = {col["name"] for col in inspector.get_columns("attempt_answers")}
        if "option_map" not in columns:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE attempt_answers ADD COLUMN option_map JSON"))


def get_db():
    """FastAPI dependency that yields a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
