"""Application configuration loaded from environment variables."""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "Orientation Universitaire"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@db:5432/orientation"
    CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://localhost:8000"]
    SECRET_KEY: str = "orientation-secret-key-change-in-production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24

    # LLM providers (either can be set; both are supported)
    GEMINI_API_KEY: str = ""
    OPENAI_API_KEY: str = ""
    LLM_PROVIDER: str = "gemini"  # gemini | openai
    LLM_MODEL: str = "gemini-1.5-flash"

    # Vector DB
    QDRANT_URL: str = "http://qdrant:6333"
    QDRANT_COLLECTION: str = "orientation_programs"
    EMBEDDING_MODEL: str = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"

    model_config = SettingsConfigDict(env_file=".env", extra="allow")


settings = Settings()