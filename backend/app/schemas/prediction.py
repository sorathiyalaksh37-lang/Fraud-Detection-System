"""
Pydantic v2 schemas for fraud detection API.
Handles validation for transaction inputs, predictions, and monitoring.
"""

from pydantic import BaseModel, Field, field_validator, ConfigDict
from typing import List, Optional, Literal
from datetime import datetime


class TransactionInput(BaseModel):
    """
    Input schema for a single credit card transaction.
    
    Contains 30 original features:
    - Time: seconds elapsed since first transaction
    - V1-V28: PCA-transformed features (anonymized)
    - Amount: transaction amount in euros
    """
    model_config = ConfigDict(str_strip_whitespace=True, extra='forbid')
    
    Time: float = Field(..., ge=0, description="Seconds elapsed since first transaction")
    V1: float = Field(..., description="PCA component 1")
    V2: float = Field(..., description="PCA component 2")
    V3: float = Field(..., description="PCA component 3")
    V4: float = Field(..., description="PCA component 4")
    V5: float = Field(..., description="PCA component 5")
    V6: float = Field(..., description="PCA component 6")
    V7: float = Field(..., description="PCA component 7")
    V8: float = Field(..., description="PCA component 8")
    V9: float = Field(..., description="PCA component 9")
    V10: float = Field(..., description="PCA component 10")
    V11: float = Field(..., description="PCA component 11")
    V12: float = Field(..., description="PCA component 12")
    V13: float = Field(..., description="PCA component 13")
    V14: float = Field(..., description="PCA component 14")
    V15: float = Field(..., description="PCA component 15")
    V16: float = Field(..., description="PCA component 16")
    V17: float = Field(..., description="PCA component 17")
    V18: float = Field(..., description="PCA component 18")
    V19: float = Field(..., description="PCA component 19")
    V20: float = Field(..., description="PCA component 20")
    V21: float = Field(..., description="PCA component 21")
    V22: float = Field(..., description="PCA component 22")
    V23: float = Field(..., description="PCA component 23")
    V24: float = Field(..., description="PCA component 24")
    V25: float = Field(..., description="PCA component 25")
    V26: float = Field(..., description="PCA component 26")
    V27: float = Field(..., description="PCA component 27")
    V28: float = Field(..., description="PCA component 28")
    Amount: float = Field(..., ge=0, description="Transaction amount in EUR")
    
    @field_validator('Amount', 'Time')
    @classmethod
    def validate_non_negative(cls, v: float, info) -> float:
        """Ensure Time and Amount are non-negative."""
        if v < 0:
            raise ValueError(f"{info.field_name} must be non-negative, got {v}")
        return v
    
    @field_validator('V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10',
                     'V11', 'V12', 'V13', 'V14', 'V15', 'V16', 'V17', 'V18', 'V19', 'V20',
                     'V21', 'V22', 'V23', 'V24', 'V25', 'V26', 'V27', 'V28')
    @classmethod
    def validate_finite(cls, v: float, info) -> float:
        """Ensure PCA components are finite (not NaN or infinity)."""
        import math
        if not math.isfinite(v):
            raise ValueError(f"{info.field_name} must be finite, got {v}")
        return v


class PredictionResponse(BaseModel):
    """
    Response schema for a single fraud prediction.
    """
    model_config = ConfigDict(str_strip_whitespace=True)
    
    request_id: str = Field(..., description="Unique identifier for this prediction request")
    model_version: str = Field(..., description="Model version used (v1, v2, or both)")
    model_name: str = Field(..., description="Human-readable model name")
    fraud_probability: float = Field(..., ge=0, le=1, description="Probability of fraud [0,1]")
    classification: Literal["fraud", "genuine"] = Field(..., description="Binary classification result")
    threshold_used: float = Field(..., ge=0, le=1, description="Classification threshold applied")
    risk_tier: Literal["low", "medium", "high"] = Field(..., description="Application-level risk tier")
    prediction_timestamp: str = Field(..., description="UTC timestamp of prediction (ISO 8601)")
    latency_ms: float = Field(..., ge=0, description="Prediction latency in milliseconds")
    amount: float = Field(..., ge=0, description="Transaction amount in EUR")


class BatchPredictionRequest(BaseModel):
    """
    Request schema for batch predictions.
    """
    model_config = ConfigDict(str_strip_whitespace=True, extra='forbid')
    
    transactions: List[TransactionInput] = Field(..., min_length=1, max_length=1000, 
                                                  description="List of transactions (max 1000)")
    model_version: Literal["v1", "v2"] = Field(default="v1", description="Model version to use")


class BatchPredictionResponse(BaseModel):
    """
    Response schema for batch predictions.
    """
    model_config = ConfigDict(str_strip_whitespace=True)
    
    batch_id: str = Field(..., description="Unique identifier for this batch")
    total_transactions: int = Field(..., ge=0, description="Total number of transactions processed")
    fraud_count: int = Field(..., ge=0, description="Number of transactions classified as fraud")
    genuine_count: int = Field(..., ge=0, description="Number of transactions classified as genuine")
    avg_fraud_probability: float = Field(..., ge=0, le=1, description="Average fraud probability")
    avg_latency_ms: float = Field(..., ge=0, description="Average prediction latency")
    predictions: List[PredictionResponse] = Field(..., description="Individual prediction results")


class ModelInfo(BaseModel):
    """
    Metadata for a single model.
    """
    model_config = ConfigDict(str_strip_whitespace=True)
    
    version: str = Field(..., description="Model version identifier (v1, v2)")
    name: str = Field(..., description="Human-readable model name")
    algorithm: str = Field(..., description="ML algorithm (XGBoost, LightGBM)")
    threshold: float = Field(..., ge=0, le=1, description="Classification threshold")
    sha256_prefix: str = Field(..., description="First 16 chars of model file SHA-256")
    trained_date: Optional[str] = Field(None, description="Training completion date")
    test_pr_auc: Optional[float] = Field(None, description="Test set PR-AUC score")
    test_recall_at_precision_95: Optional[float] = Field(None, description="Recall at 95% precision")


class ModelsListResponse(BaseModel):
    """
    Response schema for listing available models.
    """
    model_config = ConfigDict(str_strip_whitespace=True)
    
    models: List[ModelInfo] = Field(..., description="List of available models")
    disclaimer: str = Field(..., description="Production readiness disclaimer")


class HealthResponse(BaseModel):
    """
    Response schema for health check endpoints.
    """
    model_config = ConfigDict(str_strip_whitespace=True)
    
    status: Literal["healthy", "unhealthy"] = Field(..., description="Service health status")
    timestamp: str = Field(..., description="Health check timestamp (ISO 8601)")
    models_loaded: dict = Field(..., description="Loaded models status (v1, v2)")
    database_status: str = Field(..., description="Database connection status")


class PredictionHistoryItem(BaseModel):
    """
    Single item in prediction history.
    """
    model_config = ConfigDict(str_strip_whitespace=True)
    
    id: int
    request_id: str
    timestamp_utc: str
    model_version: str
    model_name: str
    model_sha256_prefix: Optional[str] = None
    threshold_used: Optional[float] = None
    fraud_probability: float
    predicted_class: str
    risk_level: str
    amount: float
    latency_ms: float


class PredictionHistoryResponse(BaseModel):
    """
    Response schema for prediction history queries.
    """
    model_config = ConfigDict(str_strip_whitespace=True)
    
    total: int = Field(..., ge=0, description="Total number of matching records")
    page: int = Field(..., ge=1, description="Current page number")
    page_size: int = Field(..., ge=1, description="Results per page")
    predictions: List[PredictionHistoryItem] = Field(..., description="Prediction history items")


class MonitoringSummaryResponse(BaseModel):
    """
    Response schema for monitoring summary statistics.
    """
    model_config = ConfigDict(str_strip_whitespace=True)
    
    total_predictions: int = Field(..., ge=0, description="Total predictions logged")
    fraud_rate: float = Field(..., ge=0, le=1, description="Overall fraud classification rate")
    risk_tier_distribution: dict = Field(..., description="Count of predictions by risk tier")
    model_version_distribution: dict = Field(..., description="Count of predictions by model version")
    avg_latency_ms: float = Field(..., ge=0, description="Average prediction latency")
    p95_latency_ms: float = Field(..., ge=0, description="95th percentile latency")
    p99_latency_ms: float = Field(..., ge=0, description="99th percentile latency")
    avg_fraud_probability: float = Field(..., ge=0, le=1, description="Average fraud probability")
    time_range: dict = Field(..., description="Start and end timestamps of data")


class DriftMetric(BaseModel):
    """
    Population Stability Index (PSI) for a single feature.
    """
    model_config = ConfigDict(str_strip_whitespace=True)
    
    feature: str = Field(..., description="Feature name")
    psi_value: float = Field(..., ge=0, description="PSI value (0=no drift, >0.2=significant)")
    status: Literal["stable", "moderate", "significant"] = Field(..., description="Drift status")


class DriftResponse(BaseModel):
    """
    Response schema for drift monitoring.
    """
    model_config = ConfigDict(str_strip_whitespace=True)
    
    baseline: str = Field(..., description="Baseline dataset description")
    comparison_window: str = Field(..., description="Time window of comparison data")
    total_predictions: int = Field(..., ge=0, description="Number of predictions in window")
    drift_metrics: List[DriftMetric] = Field(..., description="PSI metrics per feature")
    overall_status: Literal["stable", "moderate", "significant"] = Field(..., description="Overall drift status")
    drift_state: Literal[
        "baseline_not_configured",
        "insufficient_data",
        "available",
        "unavailable",
    ] = Field(
        default="baseline_not_configured",
        description="Honest state of drift measurement availability",
    )
    baseline_configured: bool = Field(
        default=False,
        description="Whether a verified reference feature distribution baseline is configured",
    )
    minimum_samples_required: int = Field(
        default=30,
        ge=1,
        description="Minimum number of predictions required in window before PSI is reported",
    )
    status_message: Optional[str] = Field(
        default=None,
        description="Plain-language explanation of current drift monitoring state",
    )
