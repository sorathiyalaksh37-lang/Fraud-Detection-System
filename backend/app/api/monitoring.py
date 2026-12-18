"""
Monitoring endpoints for drift detection and performance metrics.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from backend.app.schemas import MonitoringSummaryResponse, DriftResponse, DriftMetric
from backend.app.db.database import get_db
from backend.app.services.monitoring import get_monitoring_summary, calculate_drift

router = APIRouter(prefix="/api/v1/monitoring", tags=["Monitoring"])


@router.get("/summary", response_model=MonitoringSummaryResponse)
def get_summary(db: Session = Depends(get_db)):
    """
    Get comprehensive monitoring summary statistics.
    
    Returns:
        MonitoringSummaryResponse with:
        - total_predictions: Total predictions logged
        - fraud_rate: Percentage of fraud classifications
        - risk_tier_distribution: Count by risk tier (low/medium/high)
        - model_version_distribution: Count by model version (v1/v2)
        - Latency statistics (avg, p95, p99)
        - avg_fraud_probability: Average fraud probability
        - time_range: Start and end timestamps
        
    Example:
        GET /api/v1/monitoring/summary
        
        Response:
        {
          "total_predictions": 1523,
          "fraud_rate": 0.0234,
          "risk_tier_distribution": {
            "low": 1420,
            "medium": 85,
            "high": 18
          },
          "model_version_distribution": {
            "v1": 1200,
            "v2": 323
          },
          "avg_latency_ms": 12.5,
          "p95_latency_ms": 18.3,
          "p99_latency_ms": 24.1,
          "avg_fraud_probability": 0.0345,
          "time_range": {
            "start": "2024-12-15T00:00:00Z",
            "end": "2024-12-16T10:30:45Z"
          }
        }
    """
    summary = get_monitoring_summary(db)
    
    return MonitoringSummaryResponse(
        total_predictions=summary["total_predictions"],
        fraud_rate=summary["fraud_rate"],
        risk_tier_distribution=summary["risk_tier_distribution"],
        model_version_distribution=summary["model_version_distribution"],
        avg_latency_ms=summary["avg_latency_ms"],
        p95_latency_ms=summary["p95_latency_ms"],
        p99_latency_ms=summary["p99_latency_ms"],
        avg_fraud_probability=summary["avg_fraud_probability"],
        time_range=summary["time_range"]
    )


@router.get("/drift", response_model=DriftResponse)
def get_drift_metrics(
    window_hours: int = Query(24, ge=1, le=168, description="Time window in hours (1-168)"),
    db: Session = Depends(get_db)
):
    """
    Get drift metrics using Population Stability Index (PSI).
    
    Compares recent predictions against baseline distribution from training data.
    
    PSI Interpretation:
    - PSI < 0.1: Stable (no significant drift)
    - 0.1 <= PSI < 0.2: Moderate drift (monitor)
    - PSI >= 0.2: Significant drift (action required)
    
    Args:
        window_hours: Time window for comparison (1-168 hours), default 24
        db: Database session (injected)
        
    Returns:
        DriftResponse with:
        - baseline: Description of baseline dataset
        - comparison_window: Time window description
        - total_predictions: Number of predictions in window
        - drift_metrics: Per-feature PSI metrics
        - overall_status: 'stable', 'moderate', or 'significant'
        
    Example:
        GET /api/v1/monitoring/drift?window_hours=24
        
        Response:
        {
          "baseline": "Development training set (Phase 8.5)",
          "comparison_window": "Last 24 hours",
          "total_predictions": 523,
          "drift_metrics": [
            {
              "feature": "Amount",
              "psi_value": 0.05,
              "status": "stable"
            },
            {
              "feature": "FraudProbability",
              "psi_value": 0.08,
              "status": "stable"
            }
          ],
          "overall_status": "stable"
        }
    """
    # Simplified baseline (would load from artifacts in production)
    baseline_bins = {}
    baseline_counts = {}
    
    drift = calculate_drift(
        db=db,
        baseline_bins=baseline_bins,
        baseline_counts=baseline_counts,
        window_hours=window_hours
    )
    
    # Convert to response format
    drift_metrics = [
        DriftMetric(
            feature=m["feature"],
            psi_value=m["psi_value"],
            status=m["status"]
        )
        for m in drift["drift_metrics"]
    ]
    
    return DriftResponse(
        baseline=drift["baseline"],
        comparison_window=drift["comparison_window"],
        total_predictions=drift["total_predictions"],
        drift_metrics=drift_metrics,
        overall_status=drift["overall_status"],
        drift_state=drift.get("drift_state", "baseline_not_configured"),
        baseline_configured=drift.get("baseline_configured", False),
        minimum_samples_required=drift.get("minimum_samples_required", 30),
        status_message=drift.get("status_message"),
    )
