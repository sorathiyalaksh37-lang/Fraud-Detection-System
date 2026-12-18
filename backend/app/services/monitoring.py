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


MINIMUM_DRIFT_SAMPLES = 30


def calculate_drift(
    db: Session,
    baseline_bins: Dict[str, List[Tuple[float, float]]],
    baseline_counts: Dict[str, List[float]],
    window_hours: int = 24
) -> Dict:
    """
    Calculate drift metrics using Population Stability Index (PSI).
    
    Never fabricates placeholder PSI scores:
    - If no explicit reference baseline is supplied, reports 'baseline_not_configured'.
    - If fewer than MINIMUM_DRIFT_SAMPLES predictions exist in window, reports 'insufficient_data'.
    - Only returns PSI metrics ('available') when both valid baseline bins/counts
      and sufficient recent predictions exist.
    """
    cutoff_time = datetime.utcnow() - timedelta(hours=window_hours)
    recent_predictions = db.query(PredictionLog).filter(
        PredictionLog.timestamp_utc >= cutoff_time
    ).all()
    
    total_recent = len(recent_predictions)
    baseline_configured = bool(baseline_bins and baseline_counts)
    
    if not baseline_configured:
        return {
            "baseline": "Not configured (no reference distribution loaded)",
            "comparison_window": f"Last {window_hours} hours",
            "total_predictions": total_recent,
            "drift_metrics": [],
            "overall_status": "stable",
            "drift_state": "baseline_not_configured",
            "baseline_configured": False,
            "minimum_samples_required": MINIMUM_DRIFT_SAMPLES,
            "status_message": (
                "No verified feature reference baseline is configured on this server. "
                "PSI drift metrics will appear once a reference baseline distribution is loaded."
            ),
        }
    
    if total_recent < MINIMUM_DRIFT_SAMPLES:
        return {
            "baseline": "Configured reference distribution",
            "comparison_window": f"Last {window_hours} hours",
            "total_predictions": total_recent,
            "drift_metrics": [],
            "overall_status": "stable",
            "drift_state": "insufficient_data",
            "baseline_configured": True,
            "minimum_samples_required": MINIMUM_DRIFT_SAMPLES,
            "status_message": (
                f"Found {total_recent} prediction(s) in the last {window_hours} hours. "
                f"At least {MINIMUM_DRIFT_SAMPLES} predictions are required to compute reliable PSI."
            ),
        }
    
    drift_metrics = []
    
    if "Amount" in baseline_bins and "Amount" in baseline_counts:
        amount_edges = [baseline_bins["Amount"][0][0]] + [b[1] for b in baseline_bins["Amount"]]
        amount_expected = baseline_counts["Amount"]
        amounts = np.array([float(p.amount) for p in recent_predictions], dtype=float)
        amount_hist, _ = np.histogram(amounts, bins=amount_edges)
        amount_actual = (amount_hist / max(amount_hist.sum(), 1)).tolist()
        amount_psi = max(0.0, calculate_psi(amount_expected, amount_actual))
        drift_metrics.append({
            "feature": "Amount",
            "psi_value": round(amount_psi, 6),
            "status": classify_psi_status(amount_psi)
        })
    
    if "FraudProbability" in baseline_bins and "FraudProbability" in baseline_counts:
        prob_edges = [baseline_bins["FraudProbability"][0][0]] + [
            b[1] for b in baseline_bins["FraudProbability"]
        ]
        prob_expected = baseline_counts["FraudProbability"]
        fraud_probs = np.array([float(p.fraud_probability) for p in recent_predictions], dtype=float)
        prob_hist, _ = np.histogram(np.clip(fraud_probs, 0.0, 1.0), bins=prob_edges)
        prob_actual = (prob_hist / max(prob_hist.sum(), 1)).tolist()
        prob_psi = max(0.0, calculate_psi(prob_expected, prob_actual))
        drift_metrics.append({
            "feature": "FraudProbability",
            "psi_value": round(prob_psi, 6),
            "status": classify_psi_status(prob_psi)
        })
    
    max_psi = max((m["psi_value"] for m in drift_metrics), default=0.0)
    overall_status = classify_psi_status(max_psi)
    
    return {
        "baseline": "Development training set (Phase 8.5)",
        "comparison_window": f"Last {window_hours} hours",
        "total_predictions": total_recent,
        "drift_metrics": drift_metrics,
        "overall_status": overall_status,
        "drift_state": "available" if drift_metrics else "baseline_not_configured",
        "baseline_configured": True,
        "minimum_samples_required": MINIMUM_DRIFT_SAMPLES,
        "status_message": "Actual PSI drift measurements computed against configured reference baseline.",
    }
