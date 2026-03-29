from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import List
from pydantic import field_validator


class Settings(BaseSettings):
    # Default Backend Config
    ENVIRONMENT: str = "DEV"
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    DEBUG: bool = True

    # AWS Config
    AWS_ACCESS_KEY_ID: str
    AWS_SECRET_ACCESS_KEY: str
    AWS_REGION: str = "ap-south-1"
    ITUTOR_AWS_BUCKET_NAME: str

    # Database Config
    DB_HOST: str = "localhost"
    DB_PORT: int = 5432
    DB_USER: str = "postgres"
    DB_PASSWORD: str = ""
    DB_NAME: str = "b2b_agent"
    DB_MIN_SIZE: int = 1
    DB_MAX_SIZE: int = 5

    # Redis Config
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_USERNAME: str = ""
    REDIS_PASSWORD: str = ""
    REDIS_DB: int = 0

    # OpenAI Config
    OPENAI_API_KEY: str

    # Loki Config
    LOKI_ENABLED: bool = False
    LOKI_URL: str = ""
    LOKI_USERNAME: str = ""
    LOKI_PASSWORD: str = ""

    # Slack alert configuration
    SLACK_ALERTS_ENABLED: bool = False
    SLACK_API_TOKEN: str = ""
    SLACK_WEBHOOK_URL: str = ""
    SLACK_CHANNEL: str = "#alerts"
    SLACK_MENTION_USERS: List[str] = []

    NCLUDE_API_BASE_URL:str = ""
    NCLUDE_PRIVILEGE_KEY:str = ""

    RECEIVE_DOCUMENT_URL:str = ""
    
    TURNIO_TOKEN:str = ""
    
    TASK_ACK_TIMEOUT: int = 300
    
    API_BASE_URL:str = ""
    X_AGENT_SERVICE_KEY:str = ""

    @field_validator("LOKI_ENABLED", "SLACK_ALERTS_ENABLED", mode="before")
    @classmethod
    def parse_boolean(cls, value):
        if isinstance(value, bool):
            return value
        if isinstance(value, str):
            return value.lower() in ("true", "t", "yes", "y", "1")
        return False

    class Config:
        env_file = ".env"


@lru_cache()
def get_settings():
    return Settings()
