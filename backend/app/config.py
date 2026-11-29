from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "ACPT API"
    app_version: str = "0.2.0"
    environment: str = "development"
    database_url: str = "postgresql+psycopg://acpt:change-this-password@localhost:5432/acpt"
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173,https://acpt.tj,https://www.acpt.tj"
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")
    @property
    def cors_origins(self):
        return [x.strip() for x in self.allowed_origins.split(",") if x.strip()]

settings = Settings()
