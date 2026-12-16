"""
SQLite database configuration and session management.
Handles connection lifecycle and database initialization.
"""

from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.engine import Engine
from pathlib import Path
import os

from backend.app.db.models import Base
from backend.app.core.config import get_project_root


# Enable WAL mode for SQLite (better concurrency)
@event.listens_for(Engine, "connect")
def set_sqlite_pragma(dbapi_conn, connection_record):
    """Enable WAL mode and foreign keys for SQLite."""
    cursor = dbapi_conn.cursor()
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


def get_db_path() -> Path:
    """
    Get the SQLite database path.
    
    Returns:
        Path to the SQLite database file
    """
    # Check if running in test mode
    if os.environ.get("TESTING") == "1":
        # Use in-memory database for tests
        return Path(":memory:")
    
    # Check DATABASE_URL environment variable
    db_url = os.environ.get("DATABASE_URL")
    if db_url and db_url.startswith("sqlite:///"):
        # Extract path from sqlite:/// URL (remove sqlite:/// prefix)
        db_path_str = db_url.replace("sqlite:///", "")
        db_path = Path(db_path_str)
    else:
        # Default to backend directory
        project_root = get_project_root()
        db_path = project_root / "backend" / "fraud_predictions.db"
    
    # Ensure parent directory exists
    db_path.parent.mkdir(parents=True, exist_ok=True)
    
    return db_path


# Create database engine
db_path = get_db_path()
if db_path == Path(":memory:"):
    SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
else:
    SQLALCHEMY_DATABASE_URL = f"sqlite:///{db_path}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},  # Allow multi-threaded access
    echo=False  # Set to True for SQL query debugging
)

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def init_db() -> None:
    """
    Initialize database by creating all tables.
    Safe to call multiple times (creates only if not exists).
    """
    Base.metadata.create_all(bind=engine)


def get_db() -> Session:
    """
    Dependency for FastAPI routes to get database session.
    
    Yields:
        SQLAlchemy Session instance
        
    Example:
        @app.get("/items")
        def read_items(db: Session = Depends(get_db)):
            return db.query(Item).all()
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
