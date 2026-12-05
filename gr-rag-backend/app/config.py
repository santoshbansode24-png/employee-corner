from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

load_dotenv(override=True)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    supabase_url: str
    supabase_service_role_key: str

    gemini_api_key: str
    gemini_embedding_model: str = "gemini-embedding-001"
    gemini_embedding_dim: int = 768
    gemini_primary_llm: str = "gemini-3.5-flash-lite"
    gemini_fallback_llm: str = "gemini-2.5-flash"

    admin_api_key: str = "change-this-strong-admin-key"
    allowed_origins: str = "https://employeecorner.veeruapp.in,http://localhost:3000"
    rate_limit_query: str = "20/minute"
    rate_limit_upload: str = "5/hour"

    max_upload_mb: int = 15
    max_user_pdf_pages: int = 100
    max_context_chunks: int = 4
    max_output_tokens: int = 550
    cache_similarity_threshold: float = 0.95

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]


settings = Settings()
