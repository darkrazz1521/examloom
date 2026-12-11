"""Application settings via pydantic-settings."""

import json
from pathlib import Path
from typing import Annotated, Any, List
from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode

ENV_FILE_PATH = Path(__file__).resolve().parents[1] / ".env"


class Settings(BaseSettings):
    MONGODB_URI: str = ""
    MONGODB_DB_NAME: str = "mcq_exam_platform"
    JWT_SECRET_KEY: str = "examloom-dev-secret-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    EXAMLOOM_LLM_URL: str = (
        "https://darkrazz--examloom-1-5b-api-examloomservice-web-app.us-east.modal.run"
    )
    EXAMLOOM_API_KEY: str = ""
    CORS_ORIGINS: Annotated[List[str], NoDecode] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: Any) -> List[str]:
        """Accept either a JSON array string, a comma-separated string, or a Python list."""
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return []
            if raw.startswith("["):
                parsed = json.loads(raw)
                return [
                    str(item).strip().rstrip("/")
                    for item in parsed
                    if str(item).strip()
                ]
            return [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
        if isinstance(value, list):
            return [
                str(item).strip().rstrip("/") for item in value if str(item).strip()
            ]
        return []

    model_config = {
        "env_file": str(ENV_FILE_PATH),
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }


settings = Settings()
