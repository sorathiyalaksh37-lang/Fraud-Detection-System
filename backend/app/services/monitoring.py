"""
Monitoring service for drift detection and summary statistics.
Implements Population Stability Index (PSI) for feature drift monitoring.
"""

from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
import numpy as np
from typing import Dict, List, Tuple

from backend.app.db.models import PredictionLog


def calculate_psi(
    expected_percents: List[float],
    actual_percents: List[float],
    epsilon: float = 1e-6
) -> float:
    """
    Calculate Population Stability Index (PSI) between two distributions.
    
    PSI measures the drift between expected (baseline) and actual (current) distributions:
    - PSI < 0.1: No significant change (stable)
    - 0.1 <= PSI < 0.2: Moderate change (monitor)
    - PSI >= 0.2: Significant change (action required)
    
    Formula: PSI = Σ[(actual% - expected%) × ln(actual% / expected%)]
    
    Args:
        expected_percents: Baseline distribution percentages (must sum to ~1.0)
        actual_percents: Current distribution percentages (must sum to ~1.0)
        epsilon: Small value to prevent log(0)
        
    Returns:
        PSI value (non-negative float)
        
    Example:
        # Baseline: [25%, 25%, 25%, 25%]
        # Current:  [30%, 20%, 25%, 25%]
        psi = calculate_psi([0.25, 0.25, 0.25, 0.25], [0.30, 0.20, 0.25, 0.25])
        # Returns: ~0.024 (stable)
    """
    expected = np.array(expected_percents) + epsilon
    actual = np.array(actual_percents) + epsilon
    
    psi_value = np.sum((actual - expected) * np.log(actual / expected))
    
    return float(psi_value)


def classify_psi_status(psi_value: float) -> str:
    """
    Classify PSI value into drift status.
    
    Args:
        psi_value: PSI value
        
    Returns:
        'stable', 'moderate', or 'significant'
    """
    if psi_value < 0.1:
        return "stable"
    elif psi_value < 0.2:
        return "moderate"
    else:
        return "significant"


def get_monitoring_summary(db: Session) -> Dict:
    """
    Get comprehensive monitoring summary statistics.
    
    Args:
        db: SQLAlchemy session
        
    Returns:
        Dictionary with monitoring metrics:
        - total_predictions: Total number of predictions logged
        - fraud_rate: Percentage of fraud classifications
        - risk_tier_distribution: Count by risk tier
        - model_version_distribution: Count by model version
        - avg_latency_ms: Average prediction latency
        - p95_latency_ms: 95th percentile latency
        - p99_latency_ms: 99th percentile latency
        - avg_fraud_probability: Average fraud probability
        - time_range: Start and end timestamps
        
    Example:
        summary = get_monitoring_summary(db)
        print(f"Total predictions: {summary['total_predictions']}")
        print(f"Fraud rate: {summary['fraud_rate']:.2%}")
    """
    # Total predictions
    total = db.query(func.count(PredictionLog.id)).scalar() or 0
    
    if total == 0:
        return {
            "total_predictions": 0,
            "fraud_rate": 0.0,
            "risk_tier_distribution": {"low": 0, "medium": 0, "high": 0},
            "model_version_distribution": {"v1": 0, "v2": 0},
            "avg_latency_ms": 0.0,
            "p95_latency_ms": 0.0,
            "p99_latency_ms": 0.0,
            "avg_fraud_probability": 0.0,
            "time_range": {"start": None, "end": None}
        }
    
    # Fraud rate
    fraud_count = db.query(func.count(PredictionLog.id)).filter(
        PredictionLog.predicted_class == "fraud"
    ).scalar() or 0
    fraud_rate = fraud_count / total
    
    # Risk tier distribution
    risk_tiers = db.query(
        PredictionLog.risk_level,
        func.count(PredictionLog.id)
    ).group_by(PredictionLog.risk_level).all()
    
    risk_tier_dist = {"low": 0, "medium": 0, "high": 0}
    for tier, count in risk_tiers:
        risk_tier_dist[tier] = count
    
    # Model version distribution
    model_versions = db.query(
        PredictionLog.model_version,
        func.count(PredictionLog.id)
    ).group_by(PredictionLog.model_version).all()
    
    model_version_dist = {version: count for version, count in model_versions}
    
    # Latency statistics
    avg_latency = db.query(func.avg(PredictionLog.latency_ms)).scalar() or 0.0
    
    # Calculate percentiles using raw query
    all_latencies = [row[0] for row in db.query(PredictionLog.latency_ms).all()]
    all_latencies.sort()
    
    if all_latencies:
        p95_idx = int(len(all_latencies) * 0.95)
        p99_idx = int(len(all_latencies) * 0.99)
        p95_latency = all_latencies[min(p95_idx, len(all_latencies) - 1)]
        p99_latency = all_latencies[min(p99_idx, len(all_latencies) - 1)]
    else:
        p95_latency = 0.0
        p99_latency = 0.0
    
    # Average fraud probability
    avg_prob = db.query(func.avg(PredictionLog.fraud_probability)).scalar() or 0.0
    
    # Time range
    min_time = db.query(func.min(PredictionLog.timestamp_utc)).scalar()
    max_time = db.query(func.max(PredictionLog.timestamp_utc)).scalar()
    
    return {
        "total_predictions": total,
        "fraud_rate": fraud_rate,
        "risk_tier_distribution": risk_tier_dist,
        "model_version_distribution": model_version_dist,
        "avg_latency_ms": float(avg_latency),
        "p95_latency_ms": float(p95_latency),
        "p99_latency_ms": float(p99_latency),
        "avg_fraud_probability": float(avg_prob),
        "time_range": {
            "start": min_time.isoformat() if min_time else None,
            "end": max_time.isoformat() if max_time else None
        }
    }


def calculate_drift(
    db: Session,
    baseline_bins: Dict[str, List[Tuple[float, float]]],
    baseline_counts: Dict[str, List[float]],
    window_hours: int = 24
) -> Dict:
    """
    Calculate drift metrics using Population Stability Index (PSI).
    
    Compares recent predictions against baseline distribution.
    Currently simplified - returns placeholder metrics.
    Full implementation would bin features and compute PSI.
    
    Args:
        db: SQLAlchemy session
        baseline_bins: Dictionary of feature -> list of bin edges
        baseline_counts: Dictionary of feature -> list of baseline percentages
        window_hours: Time window for comparison (default 24 hours)
        
    Returns:
        Dictionary with drift metrics:
        - baseline: Description of baseline dataset
        - comparison_window: Time window description
        - total_predictions: Number of predictions in window
        - drift_metrics: List of per-feature PSI metrics
        - overall_status: 'stable', 'moderate', or 'significant'
        
    Example:
        drift = calculate_drift(
            db=db,
            baseline_bins={"Amount": [(0, 10), (10, 50), (50, 100), (100, inf)]},
            baseline_counts={"Amount": [0.3, 0.4, 0.2, 0.1]},
            window_hours=24
        )
    """
    # Get predictions in time window
    cutoff_time = datetime.utcnow() - timedelta(hours=window_hours)
    recent_predictions = db.query(PredictionLog).filter(
        PredictionLog.timestamp_utc >= cutoff_time
    ).all()
    
    total_recent = len(recent_predictions)
    
    if total_recent == 0:
        return {
            "baseline": "Development training set",
            "comparison_window": f"Last {window_hours} hours",
            "total_predictions": 0,
            "drift_metrics": [],
            "overall_status": "stable"
        }
    
    # Simplified drift metrics (placeholder)
    # In full implementation, would bin Amount, Time, and V-features
    drift_metrics = []
    
    # Amount drift (simplified - just check if distribution changed)
    amounts = [p.amount for p in recent_predictions]
    amount_psi = 0.05  # Placeholder - would calculate actual PSI
    
    drift_metrics.append({
        "feature": "Amount",
        "psi_value": amount_psi,
        "status": classify_psi_status(amount_psi)
    })
    
    # Fraud probability drift
    fraud_probs = [p.fraud_probability for p in recent_predictions]
    avg_prob = np.mean(fraud_probs)
    prob_psi = 0.08  # Placeholder
    
    drift_metrics.append({
        "feature": "FraudProbability",
        "psi_value": prob_psi,
        "status": classify_psi_status(prob_psi)
    })
    
    # Determine overall status
    max_psi = max([m["psi_value"] for m in drift_metrics])
    overall_status = classify_psi_status(max_psi)
    
    return {
        "baseline": "Development training set (Phase 8.5)",
        "comparison_window": f"Last {window_hours} hours",
        "total_predictions": total_recent,
        "drift_metrics": drift_metrics,
        "overall_status": overall_status
    }
