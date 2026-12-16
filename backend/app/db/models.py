"""
SQLAlchemy ORM models for prediction logging and history.
Tracks all fraud detection predictions with comprehensive metadata.
"""

from sqlalchemy import Column, Integer, String, Float, DateTime, Index
from sqlalchemy.orm import declarative_base
from datetime import datetime

Base = declarative_base()


class PredictionLog(Base):
    """
    Audit log for all fraud detection predictions.
    
    Stores complete prediction metadata including:
    - Request identification and timing
    - Model version and configuration
    - Prediction results (probability, classification, risk tier)
    - Transaction amount for analysis
    - Performance metrics (latency)
    
    Indexed for efficient querying by timestamp, model version, and risk level.
    """
    __tablename__ = "prediction_logs"
    
    # Primary Key
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    
    # Request Identification
    request_id = Column(String(64), nullable=False, index=True, unique=True)
    timestamp_utc = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)
    
    # Model Configuration
    model_version = Column(String(10), nullable=False, index=True)  # 'v1', 'v2', 'both'
    model_name = Column(String(100), nullable=False)  # e.g., 'XGBClassifier (XGBoost)'
    model_sha256_prefix = Column(String(16), nullable=False)  # First 16 chars of SHA-256
    threshold_used = Column(Float, nullable=False)
    
    # Prediction Results
    fraud_probability = Column(Float, nullable=False, index=True)
    predicted_class = Column(String(10), nullable=False)  # 'fraud' or 'genuine'
    risk_level = Column(String(10), nullable=False, index=True)  # 'low', 'medium', 'high'
    
    # Transaction Metadata
    amount = Column(Float, nullable=False)
    
    # Performance Metrics
    latency_ms = Column(Float, nullable=False)
    
    # Composite indexes for common queries
    __table_args__ = (
        Index('idx_timestamp_model', 'timestamp_utc', 'model_version'),
        Index('idx_timestamp_risk', 'timestamp_utc', 'risk_level'),
        Index('idx_model_risk', 'model_version', 'risk_level'),
    )
    
    def __repr__(self):
        return (
            f"<PredictionLog(id={self.id}, request_id={self.request_id}, "
            f"model={self.model_version}, class={self.predicted_class}, "
            f"risk={self.risk_level}, prob={self.fraud_probability:.4f})>"
        )
    
    def to_dict(self) -> dict:
        """
        Convert prediction log to dictionary for API responses.
        
        Returns:
            Dictionary with all prediction metadata
        """
        return {
            "id": self.id,
            "request_id": self.request_id,
            "timestamp_utc": self.timestamp_utc.isoformat() if self.timestamp_utc else None,
            "model_version": self.model_version,
            "model_name": self.model_name,
            "model_sha256_prefix": self.model_sha256_prefix,
            "threshold_used": self.threshold_used,
            "fraud_probability": self.fraud_probability,
            "predicted_class": self.predicted_class,
            "risk_level": self.risk_level,
            "amount": self.amount,
            "latency_ms": self.latency_ms,
        }
