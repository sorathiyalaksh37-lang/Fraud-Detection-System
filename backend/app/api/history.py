"""
Prediction history endpoints - query logged predictions with filtering.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime

from backend.app.schemas import PredictionHistoryResponse, PredictionHistoryItem
from backend.app.db.database import get_db
from backend.app.services.prediction_logger import get_prediction_history

router = APIRouter(prefix="/api/v1", tags=["History"])


@router.get("/history", response_model=PredictionHistoryResponse)
def query_prediction_history(
    page: int = Query(1, ge=1, description="Page number (1-indexed)"),
    page_size: int = Query(50, ge=1, le=1000, description="Results per page (max 1000)"),
    model_version: Optional[str] = Query(None, description="Filter by model version (v1, v2)"),
    risk_level: Optional[str] = Query(None, description="Filter by risk level (low, medium, high)"),
    start_date: Optional[str] = Query(None, description="Filter by start date (ISO 8601)"),
    end_date: Optional[str] = Query(None, description="Filter by end date (ISO 8601)"),
    db: Session = Depends(get_db)
):
    """
    Query prediction history with filtering and pagination.
    
    Args:
        page: Page number (1-indexed), default 1
        page_size: Results per page (1-1000), default 50
        model_version: Filter by model version ('v1', 'v2'), optional
        risk_level: Filter by risk level ('low', 'medium', 'high'), optional
        start_date: Filter by minimum timestamp (ISO 8601), optional
        end_date: Filter by maximum timestamp (ISO 8601), optional
        db: Database session (injected)
        
    Returns:
        PredictionHistoryResponse with:
        - total: Total matching records
        - page: Current page number
        - page_size: Results per page
        - predictions: List of prediction history items
        
    Example:
        GET /api/v1/history?page=1&page_size=50&model_version=v1&risk_level=high
        
        Response:
        {
          "total": 123,
          "page": 1,
          "page_size": 50,
          "predictions": [
            {
              "id": 456,
              "request_id": "a1b2c3d4...",
              "timestamp_utc": "2024-12-16T10:30:45.123Z",
              "model_version": "v1",
              "model_name": "XGBClassifier (XGBoost)",
              "fraud_probability": 0.8234,
              "predicted_class": "fraud",
              "risk_level": "high",
              "amount": 1250.00,
              "latency_ms": 15.3
            },
            ...
          ]
        }
    """
    # Validate filters
    if model_version and model_version not in ["v1", "v2"]:
        model_version = None
    
    if risk_level and risk_level not in ["low", "medium", "high"]:
        risk_level = None
    
    # Parse dates
    start_datetime = None
    end_datetime = None
    
    if start_date:
        try:
            start_datetime = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
        except ValueError:
            pass
    
    if end_date:
        try:
            end_datetime = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
        except ValueError:
            pass
    
    # Calculate skip
    skip = (page - 1) * page_size
    
    # Query database
    predictions, total = get_prediction_history(
        db=db,
        skip=skip,
        limit=page_size,
        model_version=model_version,
        risk_level=risk_level,
        start_date=start_datetime,
        end_date=end_datetime
    )
    
    # Convert to response format
    prediction_items = [
        PredictionHistoryItem(
            id=p.id,
            request_id=p.request_id,
            timestamp_utc=p.timestamp_utc.isoformat() + "Z",
            model_version=p.model_version,
            model_name=p.model_name,
            model_sha256_prefix=p.model_sha256_prefix,
            threshold_used=p.threshold_used,
            fraud_probability=p.fraud_probability,
            predicted_class=p.predicted_class,
            risk_level=p.risk_level,
            amount=p.amount,
            latency_ms=p.latency_ms
        )
        for p in predictions
    ]
    
    return PredictionHistoryResponse(
        total=total,
        page=page,
        page_size=page_size,
        predictions=prediction_items
    )
