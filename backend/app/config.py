from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "ACPT API"
    app_version: str = "0.3.0"
    environment: str = "development"
    database_url: str = "postgresql+psycopg://acpt:change-this-password@localhost:5432/acpt"
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173,https://acpt.tj,https://www.acpt.tj"
    jwt_secret: str = "CHANGE_THIS_SECRET_BEFORE_DEPLOYMENT"
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 30
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")
    @property
    def cors_origins(self):
        return [x.strip() for x in self.allowed_origins.split(",") if x.strip()]

settings = Settings()
