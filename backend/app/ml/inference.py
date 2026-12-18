"""
Reusable Fraud Inference Pipeline.

Integrates Model Registry, input validation, and preprocessing to provide
consistent fraud predictions for both V1 (XGBoost) and V2 (LightGBM Pipeline).
"""
import sys
from pathlib import Path
from typing import Dict, List, Any, Union, Optional
from datetime import datetime, timezone
import pandas as pd
import numpy as np

# Add src to path for input_validator
project_root = Path(__file__).parent.parent.parent.parent
src_path = project_root / "src"
if str(src_path) not in sys.path:
    sys.path.insert(0, str(src_path))

from backend.app.ml.model_registry import get_model_registry, ModelNotFoundError
from input_validator import validate_transaction_input


class InferenceError(Exception):
    """Base exception for inference errors."""
    pass


class InvalidInputError(InferenceError):
    """Raised when input data is invalid."""
    pass


class PredictionError(InferenceError):
    """Raised when prediction fails."""
    pass


class InvalidProbabilityError(InferenceError):
    """Raised when model outputs invalid probability."""
    pass


# Risk tier thresholds (application-level categories, not banking policy)
RISK_TIERS = {
    "low": (0.0, 0.15),
    "medium": (0.15, 0.75),
    "high": (0.75, 1.0)
}


def _classify_risk_tier(probability: float) -> str:
    """
    Classify fraud probability into risk tier.
    
    Risk tiers are application-level categories, not verified banking policy.
    
    Args:
        probability: Fraud probability [0, 1]
        
    Returns:
        Risk tier: 'low', 'medium', or 'high'
    """
    if probability < RISK_TIERS["low"][1]:
        return "low"
    elif probability < RISK_TIERS["medium"][1]:
        return "medium"
    else:
        return "high"


def _validate_probability(probability: float) -> None:
    """
    Validate that probability is finite and in valid range.
    
    Args:
        probability: Fraud probability to validate
        
    Raises:
        InvalidProbabilityError: If probability is invalid
    """
    if not np.isfinite(probability):
        raise InvalidProbabilityError(
            f"Model returned non-finite probability: {probability}"
        )
    
    if not (0.0 <= probability <= 1.0):
        raise InvalidProbabilityError(
            f"Model returned probability outside [0, 1]: {probability}"
        )


def _prepare_input_dataframe(
    transaction: Union[Dict[str, Any], List[Dict[str, Any]]],
    model_version: str
) -> pd.DataFrame:
    """
    Prepare input data as validated DataFrame.
    
    Args:
        transaction: Single transaction dict or list of transaction dicts
        model_version: Model version ('v1' or 'v2')
        
    Returns:
        Validated DataFrame with correct feature schema
        
    Raises:
        InvalidInputError: If input is invalid
    """
    # Get registry
    registry = get_model_registry()
    
    # Get expected features
    try:
        expected_features = registry.get_feature_columns(model_version)
    except ModelNotFoundError as e:
        raise InvalidInputError(f"Invalid model version: {e}")
    
    # Convert to DataFrame
    try:
        if isinstance(transaction, dict):
            df = pd.DataFrame([transaction])
        elif isinstance(transaction, list):
            if not transaction:
                raise InvalidInputError("Transaction list cannot be empty")
            df = pd.DataFrame(transaction)
        else:
            raise InvalidInputError(
                f"Transaction must be dict or list of dicts, got {type(transaction)}"
            )
    except Exception as e:
        raise InvalidInputError(f"Failed to convert transaction to DataFrame: {e}")
    
    # Validate using existing validator
    try:
        df_validated = validate_transaction_input(df, expected_features)
    except (ValueError, TypeError) as e:
        raise InvalidInputError(f"Input validation failed: {e}")
    
    return df_validated


def predict_transaction(
    transaction: Dict[str, Any],
    model_version: str = "v1"
) -> Dict[str, Any]:
    """
    Predict fraud for a single transaction.
    
    Args:
        transaction: Transaction data with 30 original features
        model_version: Model version to use ('v1' or 'v2')
        
    Returns:
        Dictionary with prediction details:
        - model_version: Model version used
        - model_name: Model algorithm name
        - fraud_probability: Fraud probability [0, 1]
        - classification: 'fraud' or 'genuine'
        - threshold_used: Classification threshold
        - risk_tier: 'low', 'medium', or 'high'
        - prediction_timestamp: ISO 8601 UTC timestamp
        
    Raises:
        InvalidInputError: If input is invalid
        ModelNotFoundError: If model version doesn't exist
        PredictionError: If prediction fails
        InvalidProbabilityError: If probability is invalid
        
    Example:
        >>> transaction = {
        ...     'Time': 0.0,
        ...     'V1': -1.0, 'V2': 0.0, ..., 'V28': 0.0,
        ...     'Amount': 100.0
        ... }
        >>> result = predict_transaction(transaction, model_version='v1')
        >>> print(result['fraud_probability'])
        0.000123
    """
    # Prepare input
    df = _prepare_input_dataframe(transaction, model_version)
    
    # Get registry and model metadata
    registry = get_model_registry()
    
    try:
        metadata = registry.get_model_metadata(model_version)
        threshold = registry.get_model_threshold(model_version)
    except ModelNotFoundError as e:
        raise ModelNotFoundError(f"Invalid model version '{model_version}': {e}")
    
    # Get prediction probability
    try:
        fraud_proba = registry.predict_proba(model_version, df, return_fraud_prob_only=True)
        fraud_probability = float(fraud_proba[0])
    except Exception as e:
        raise PredictionError(f"Prediction failed for {model_version}: {e}")
    
    # Validate probability
    _validate_probability(fraud_probability)
    
    # Apply model-specific threshold for binary classification
    classification = "fraud" if fraud_probability >= threshold else "genuine"
    
    # Classify risk tier (independent of model threshold)
    risk_tier = _classify_risk_tier(fraud_probability)
    
    # Build prediction result
    result = {
        "model_version": model_version,
        "model_name": metadata["algorithm"],
        "fraud_probability": fraud_probability,
        "classification": classification,
        "threshold_used": threshold,
        "risk_tier": risk_tier,
        "prediction_timestamp": datetime.now(timezone.utc).isoformat()
    }
    
    return result


def predict_batch(
    transactions: List[Dict[str, Any]],
    model_version: str = "v1"
) -> List[Dict[str, Any]]:
    """
    Predict fraud for multiple transactions.
    
    Processes all transactions in a single batch for efficiency while
    preserving the original transaction order.
    
    Args:
        transactions: List of transaction dicts with 30 original features
        model_version: Model version to use ('v1' or 'v2')
        
    Returns:
        List of prediction dictionaries (one per transaction, in order)
        
    Raises:
        InvalidInputError: If input is invalid
        ModelNotFoundError: If model version doesn't exist
        PredictionError: If prediction fails
        InvalidProbabilityError: If any probability is invalid
        
    Example:
        >>> transactions = [
        ...     {'Time': 0.0, 'V1': -1.0, ..., 'Amount': 100.0},
        ...     {'Time': 10.0, 'V1': 0.5, ..., 'Amount': 200.0}
        ... ]
        >>> results = predict_batch(transactions, model_version='v2')
        >>> len(results)
        2
    """
    if not transactions:
        raise InvalidInputError("Transaction list cannot be empty")
    
    # Prepare input (all transactions at once)
    df = _prepare_input_dataframe(transactions, model_version)
    
    # Get registry and model metadata
    registry = get_model_registry()
    
    try:
        metadata = registry.get_model_metadata(model_version)
        threshold = registry.get_model_threshold(model_version)
    except ModelNotFoundError as e:
        raise ModelNotFoundError(f"Invalid model version '{model_version}': {e}")
    
    # Get prediction probabilities (batch)
    try:
        fraud_probas = registry.predict_proba(model_version, df, return_fraud_prob_only=True)
    except Exception as e:
        raise PredictionError(f"Batch prediction failed for {model_version}: {e}")
    
    # Build results for each transaction
    results = []
    prediction_timestamp = datetime.now(timezone.utc).isoformat()
    
    for i, fraud_probability in enumerate(fraud_probas):
        fraud_probability = float(fraud_probability)
        
        # Validate probability
        _validate_probability(fraud_probability)
        
        # Apply model-specific threshold
        classification = "fraud" if fraud_probability >= threshold else "genuine"
        
        # Classify risk tier
        risk_tier = _classify_risk_tier(fraud_probability)
        
        # Build result
        result = {
            "model_version": model_version,
            "model_name": metadata["algorithm"],
            "fraud_probability": fraud_probability,
            "classification": classification,
            "threshold_used": threshold,
            "risk_tier": risk_tier,
            "prediction_timestamp": prediction_timestamp
        }
        
        results.append(result)
    
    return results


def get_prediction_details(
    transaction: Dict[str, Any],
    model_version: str = "v1",
    include_model_info: bool = True
) -> Dict[str, Any]:
    """
    Get detailed prediction information for a single transaction.
    
    Extends basic prediction with additional model metadata.
    
    Args:
        transaction: Transaction data with 30 original features
        model_version: Model version to use ('v1' or 'v2')
        include_model_info: Include model metadata in response
        
    Returns:
        Dictionary with prediction and optional model details
        
    Raises:
        Same as predict_transaction()
    """
    # Get basic prediction
    result = predict_transaction(transaction, model_version)
    
    # Add model info if requested
    if include_model_info:
        registry = get_model_registry()
        metadata = registry.get_model_metadata(model_version)
        
        result["model_info"] = {
            "status": metadata["status"],
            "feature_count": registry.get_model_input_feature_count(model_version),
            "training_date": metadata["training_date_utc"],
            "threshold_basis": metadata["threshold_selection_basis"]
        }
    
    return result


def compare_models(
    transaction: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Compare predictions from both V1 and V2 models.
    
    Useful for understanding model disagreement and risk assessment differences.
    
    Args:
        transaction: Transaction data with 30 original features
        
    Returns:
        Dictionary with predictions from both models and comparison metrics
        
    Example:
        >>> transaction = {...}
        >>> comparison = compare_models(transaction)
        >>> print(comparison['v1']['classification'])
        'fraud'
        >>> print(comparison['v2']['classification'])
        'genuine'
        >>> print(comparison['models_agree'])
        False
    """
    import time as _time
    t1 = _time.perf_counter()
    v1_pred = predict_transaction(transaction, model_version="v1")
    v1_pred["latency_ms"] = (_time.perf_counter() - t1) * 1000.0

    t2 = _time.perf_counter()
    v2_pred = predict_transaction(transaction, model_version="v2")
    v2_pred["latency_ms"] = (_time.perf_counter() - t2) * 1000.0
    
    # Compare
    models_agree = v1_pred["classification"] == v2_pred["classification"]
    prob_difference = abs(v1_pred["fraud_probability"] - v2_pred["fraud_probability"])
    
    # Build comparison result
    result = {
        "v1": v1_pred,
        "v2": v2_pred,
        "models_agree": models_agree,
        "probability_difference": prob_difference,
        "higher_risk_model": "v1" if v1_pred["fraud_probability"] > v2_pred["fraud_probability"] else "v2"
    }
    
    return result


def validate_inference_setup() -> Dict[str, Any]:
    """
    Validate that inference pipeline is properly configured.
    
    Checks:
    - Model registry accessible
    - Both models loadable
    - Feature schemas correct
    - Thresholds correct
    
    Returns:
        Validation results dictionary
        
    Raises:
        InferenceError: If validation fails
    """
    try:
        registry = get_model_registry()
        
        # Check both models
        validation_results = {
            "registry_loaded": True,
            "models": {}
        }
        
        for version in ["v1", "v2"]:
            try:
                # Load model
                model = registry.load_model(version)
                
                # Get metadata
                threshold = registry.get_model_threshold(version)
                features = registry.get_feature_columns(version)
                
                # Validate artifacts
                is_valid, issues = registry.validate_model_artifacts(version, verify_sha256=True)
                
                validation_results["models"][version] = {
                    "loadable": True,
                    "threshold": threshold,
                    "feature_count": len(features),
                    "artifacts_valid": is_valid,
                    "issues": issues
                }
            except Exception as e:
                validation_results["models"][version] = {
                    "loadable": False,
                    "error": str(e)
                }
        
        # Check if both models are valid
        all_valid = all(
            m.get("loadable", False) and m.get("artifacts_valid", False)
            for m in validation_results["models"].values()
        )
        
        validation_results["all_valid"] = all_valid
        
        return validation_results
        
    except Exception as e:
        raise InferenceError(f"Inference validation failed: {e}")
