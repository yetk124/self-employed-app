"""환경변수 설정. 항목별 설명은 .env.example 참고."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "sqlite:///./dev.db"

    auth_mode: str = "dev"  # dev | supabase
    supabase_url: str = ""
    supabase_jwt_secret: str = ""

    cors_origins: str = "http://localhost:5173,https://*.vercel.app"

    google_vision_api_key: str = ""

    # OpenAI 호환 API (Gemini, Groq, OpenAI)
    llm_base_url: str = "https://generativelanguage.googleapis.com/v1beta/openai"
    llm_api_key: str = ""
    llm_model: str = "gemini-2.0-flash"

    embed_base_url: str = ""
    embed_api_key: str = ""
    embed_model: str = ""

    # 이 점수(0~1) 이상이면 영수증 품목에 식자재를 자동으로 연결한다
    match_auto_threshold: float = 0.78

    vapid_private_key: str = ""
    vapid_subject: str = "mailto:admin@example.com"
    cron_secret: str = ""

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def llm_enabled(self) -> bool:
        return bool(self.llm_api_key)

    @property
    def embedding_enabled(self) -> bool:
        return bool(self.embed_api_key and self.embed_model)


@lru_cache
def get_settings() -> Settings:
    return Settings()
