"""
Database package for Fraud Detection System.
Handles SQLite persistence for prediction logging and history.
"""

from backend.app.db.models import PredictionLog, Base
from backend.app.db.database import get_db, init_db, engine

__all__ = [
    "PredictionLog",
    "Base",
    "get_db",
    "init_db",
    "engine",
]
