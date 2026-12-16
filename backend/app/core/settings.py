"""
Application settings for Fraud Detection System.
Manages environment variables and configuration.
"""

import os
from typing import List


class Settings:
    """Application configuration settings."""
    
    # API Configuration
    APP_NAME: str = "Fraud Detection API"
    APP_VERSION: str = "9.6.0"
    DEBUG: bool = os.getenv("DEBUG", "False").lower() == "true"
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
    
    # Database Configuration
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///backend/fraud_predictions.db")
    
    # CORS Configuration
    @staticmethod
    def get_cors_origins() -> List[str]:
        """Get CORS origins from environment or use defaults."""
        origins_str = os.getenv("CORS_ORIGINS", "")
        if origins_str:
            return [origin.strip() for origin in origins_str.split(",")]
        return [
            "http://localhost:3000",
            "http://localhost:5173",
            "http://127.0.0.1:3000",
            "http://127.0.0.1:5173",
        ]
    
    # Security Configuration
    API_KEY: str = os.getenv("API_KEY", "")  # Empty = no authentication required
    API_KEY_HEADER: str = "X-API-Key"
    API_KEY_NAME: str = "api_key"  # For query parameter
    
    # Rate Limiting Configuration
    RATE_LIMIT_ENABLED: bool = os.getenv("RATE_LIMIT_ENABLED", "False").lower() == "true"
    RATE_LIMIT_REQUESTS: int = int(os.getenv("RATE_LIMIT_REQUESTS", "100"))
    RATE_LIMIT_WINDOW: int = int(os.getenv("RATE_LIMIT_WINDOW", "60"))  # seconds


settings = Settings()
