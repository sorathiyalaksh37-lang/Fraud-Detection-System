"""
Prediction logging service for SQLite persistence.
Handles asynchronous logging of prediction metadata.
"""

from sqlalchemy.orm import Session
from datetime import datetime
import uuid

from backend.app.db.models import PredictionLog


def generate_request_id() -> str:
    """
    Generate a unique request ID for a prediction.
    
    Returns:
        UUID4 string in hexadecimal format (32 chars)
    """
    return uuid.uuid4().hex


def log_prediction(
    db: Session,
    model_version: str,
    model_name: str,
    model_sha256: str,
    threshold_used: float,
    fraud_probability: float,
    predicted_class: str,
    risk_level: str,
    amount: float,
    latency_ms: float,
    request_id: str = None
) -> PredictionLog:
    """
    Log a prediction to the SQLite database.
    
    Args:
        db: SQLAlchemy session
        model_version: Model version identifier (v1, v2)
        model_name: Human-readable model name
        model_sha256: Full SHA-256 hash of model file
        threshold_used: Classification threshold applied
        fraud_probability: Predicted fraud probability [0,1]
        predicted_class: 'fraud' or 'genuine'
        risk_level: 'low', 'medium', or 'high'
        amount: Transaction amount
        latency_ms: Prediction latency in milliseconds
        request_id: Optional request ID (auto-generated if None)
        
    Returns:
        Created PredictionLog instance
        
    Example:
        log = log_prediction(
            db=db,
            model_version="v1",
            model_name="XGBClassifier (XGBoost)",
            model_sha256="257247ea7f77f36b...",
            threshold_used=0.15,
            fraud_probability=0.023,
            predicted_class="genuine",
            risk_level="low",
            amount=149.62,
            latency_ms=12.5
        )
    """
    if request_id is None:
        request_id = generate_request_id()
    
    # Extract first 16 characters of SHA-256 for storage
    model_sha256_prefix = model_sha256[:16]
    
    # Create prediction log entry
    log_entry = PredictionLog(
        request_id=request_id,
        timestamp_utc=datetime.utcnow(),
        model_version=model_version,
        model_name=model_name,
        model_sha256_prefix=model_sha256_prefix,
        threshold_used=threshold_used,
        fraud_probability=fraud_probability,
        predicted_class=predicted_class,
        risk_level=risk_level,
        amount=amount,
        latency_ms=latency_ms
    )
    
    db.add(log_entry)
    db.commit()
    db.refresh(log_entry)
    
    return log_entry


def get_prediction_history(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    model_version: str = None,
    risk_level: str = None,
    start_date: datetime = None,
    end_date: datetime = None
) -> tuple[list[PredictionLog], int]:
    """
    Query prediction history with filtering and pagination.
    
    Args:
        db: SQLAlchemy session
        skip: Number of records to skip (pagination)
        limit: Maximum number of records to return
        model_version: Filter by model version (v1, v2, both)
        risk_level: Filter by risk level (low, medium, high)
        start_date: Filter by minimum timestamp
        end_date: Filter by maximum timestamp
        
    Returns:
        Tuple of (list of PredictionLog entries, total count)
        
    Example:
        predictions, total = get_prediction_history(
            db=db,
            skip=0,
            limit=50,
            model_version="v1",
            risk_level="high"
        )
    """
    query = db.query(PredictionLog)
    
    # Apply filters
    if model_version:
        query = query.filter(PredictionLog.model_version == model_version)
    
    if risk_level:
        query = query.filter(PredictionLog.risk_level == risk_level)
    
    if start_date:
        query = query.filter(PredictionLog.timestamp_utc >= start_date)
    
    if end_date:
        query = query.filter(PredictionLog.timestamp_utc <= end_date)
    
    # Get total count before pagination
    total = query.count()
    
    # Apply pagination and ordering
    predictions = query.order_by(PredictionLog.timestamp_utc.desc()).offset(skip).limit(limit).all()
    
    return predictions, total
