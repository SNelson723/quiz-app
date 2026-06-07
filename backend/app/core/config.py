from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "Quiz App"
    secret_key: str = "dev-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24  # 24 hours
    database_url: str = "sqlite:///./quiz_app.db"
    # Set to your CloudFront URL in production .env, e.g.:
    #   CORS_ORIGIN=https://d1234abcdef.cloudfront.net
    cors_origin: str = "*"

    class Config:
        env_file = ".env"


settings = Settings()
