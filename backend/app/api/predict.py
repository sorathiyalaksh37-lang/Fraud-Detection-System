"""
Prediction endpoints for fraud detection inference.
Handles single and batch transaction scoring.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import time
from datetime import datetime, timezone

from backend.app.schemas import (
    TransactionInput,
    PredictionResponse,
    BatchPredictionRequest,
    BatchPredictionResponse,
)
from backend.app.db.database import get_db
from backend.app.db.models import PredictionLog
from backend.app.ml.inference import (
    predict_transaction,
    predict_batch,
    compare_models,
    InvalidInputError,
)
from backend.app.ml.model_registry import get_model_registry
from backend.app.services.prediction_logger import log_prediction, generate_request_id

router = APIRouter(prefix="/api/v1", tags=["Prediction"])


@router.post("/predict", response_model=PredictionResponse)
def predict_single_transaction(
    transaction: TransactionInput,
    model_version: str = "v1",
    db: Session = Depends(get_db)
):
    """
    Score a single credit card transaction for fraud.
    
    Args:
        transaction: Transaction input with 30 features (Time, V1-V28, Amount)
        model_version: Model to use ('v1' or 'v2'), default 'v1'
        db: Database session (injected)
        
    Returns:
        PredictionResponse with:
        - fraud_probability: Probability of fraud [0, 1]
        - classification: 'fraud' or 'genuine'
        - risk_tier: 'low', 'medium', or 'high'
        - model metadata and timing
        
    Raises:
        HTTPException 400: Invalid model version
        HTTPException 422: Invalid transaction data
        HTTPException 500: Prediction error
        
    Example:
        POST /api/v1/predict?model_version=v1
        {
          "Time": 0.0,
          "V1": -1.359807,
          "V2": -0.072781,
          ...
          "V28": -0.021053,
          "Amount": 149.62
        }
        
        Response:
        {
          "request_id": "a1b2c3d4...",
          "model_version": "v1",
          "model_name": "XGBClassifier (XGBoost)",
          "fraud_probability": 0.0234,
          "classification": "genuine",
          "threshold_used": 0.15,
          "risk_tier": "low",
          "prediction_timestamp": "2024-12-16T10:30:45.123Z",
          "latency_ms": 12.5,
          "amount": 149.62
        }
    """
    # Validate model version
    if model_version not in ["v1", "v2"]:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid model_version '{model_version}'. Must be 'v1' or 'v2'."
        )
    
    # Generate request ID
    request_id = generate_request_id()
    
    # Start timing
    start_time = time.time()
    
    try:
        # Convert Pydantic model to dict
        transaction_dict = transaction.model_dump()
        
        # Predict
        result = predict_transaction(transaction_dict, model_version=model_version)
        
        # Calculate latency
        latency_ms = (time.time() - start_time) * 1000
        
        # Log prediction to database
        registry = get_model_registry()
        model_meta = registry.get_model_metadata(model_version)
        
        log_prediction(
            db=db,
            model_version=model_version,
            model_name=result["model_name"],
            model_sha256=model_meta["sha256_model"],
            threshold_used=result["threshold_used"],
            fraud_probability=result["fraud_probability"],
            predicted_class=result["classification"],
            risk_level=result["risk_tier"],
            amount=transaction.Amount,
            latency_ms=latency_ms,
            request_id=request_id
        )
        
        # Build response
        response = PredictionResponse(
            request_id=request_id,
            model_version=model_version,
            model_name=result["model_name"],
            fraud_probability=result["fraud_probability"],
            classification=result["classification"],
            threshold_used=result["threshold_used"],
            risk_tier=result["risk_tier"],
            prediction_timestamp=datetime.utcnow().isoformat() + "Z",
            latency_ms=latency_ms,
            amount=transaction.Amount
        )
        
        return response
        
    except ValueError as e:
        # Input validation error
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        # Unexpected error
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(e)}"
        )


@router.post("/predict/batch", response_model=BatchPredictionResponse)
def predict_batch_transactions(
    batch_request: BatchPredictionRequest,
    db: Session = Depends(get_db)
):
    """
    Score a batch of credit card transactions for fraud.
    
    Args:
        batch_request: Batch prediction request with:
            - transactions: List of transactions (max 1000)
            - model_version: Model to use ('v1' or 'v2')
        db: Database session (injected)
        
    Returns:
        BatchPredictionResponse with:
        - batch_id: Unique batch identifier
        - Summary statistics (fraud count, avg probability, avg latency)
        - Individual predictions for each transaction
        
    Raises:
        HTTPException 400: Invalid model version or batch size
        HTTPException 422: Invalid transaction data
        HTTPException 500: Prediction error
        
    Example:
        POST /api/v1/predict/batch
        {
          "transactions": [
            {"Time": 0.0, "V1": -1.36, ..., "Amount": 149.62},
            {"Time": 1.0, "V1": 1.19, ..., "Amount": 2.69}
          ],
          "model_version": "v1"
        }
        
        Response:
        {
          "batch_id": "batch_a1b2c3d4...",
          "total_transactions": 2,
          "fraud_count": 0,
          "genuine_count": 2,
          "avg_fraud_probability": 0.0145,
          "avg_latency_ms": 8.3,
          "predictions": [...]
        }
    """
    model_version = batch_request.model_version
    
    # Validate model version
    if model_version not in ["v1", "v2"]:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid model_version '{model_version}'. Must be 'v1' or 'v2'."
        )
    
    # Validate batch size
    if len(batch_request.transactions) > 1000:
        raise HTTPException(
            status_code=400,
            detail=f"Batch size {len(batch_request.transactions)} exceeds maximum of 1000."
        )
    
    # Generate batch ID
    batch_id = f"batch_{generate_request_id()}"
    
    registry = get_model_registry()
    model_meta = registry.get_model_metadata(model_version)
    
    start_time = time.time()
    try:
        transaction_dicts = [tx.model_dump() for tx in batch_request.transactions]
        results = predict_batch(transaction_dicts, model_version=model_version)
    except InvalidInputError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Batch prediction failed: {str(e)}")
    
    total_latency_ms = max((time.time() - start_time) * 1000, 0.001)
    per_tx_latency_ms = total_latency_ms / max(len(results), 1)
    now_utc = datetime.now(timezone.utc)
    now_naive = now_utc.replace(tzinfo=None)
    now_iso = now_utc.isoformat().replace("+00:00", "Z")
    sha_prefix = model_meta["sha256_model"][:16]
    
    predictions = []
    log_entries = []
    fraud_count = 0
    genuine_count = 0
    total_probability = 0.0
    
    for idx, (transaction, result) in enumerate(zip(batch_request.transactions, results)):
        request_id = f"{batch_id}_tx{idx}"
        log_entries.append(
            PredictionLog(
                request_id=request_id,
                timestamp_utc=now_naive,
                model_version=model_version,
                model_name=result["model_name"],
                model_sha256_prefix=sha_prefix,
                threshold_used=result["threshold_used"],
                fraud_probability=result["fraud_probability"],
                predicted_class=result["classification"],
                risk_level=result["risk_tier"],
                amount=transaction.Amount,
                latency_ms=per_tx_latency_ms,
            )
        )
        predictions.append(
            PredictionResponse(
                request_id=request_id,
                model_version=model_version,
                model_name=result["model_name"],
                fraud_probability=result["fraud_probability"],
                classification=result["classification"],
                threshold_used=result["threshold_used"],
                risk_tier=result["risk_tier"],
                prediction_timestamp=now_iso,
                latency_ms=per_tx_latency_ms,
                amount=transaction.Amount,
            )
        )
        if result["classification"] == "fraud":
            fraud_count += 1
        else:
            genuine_count += 1
        total_probability += result["fraud_probability"]
    
    db.add_all(log_entries)
    db.commit()
    
    total_transactions = len(predictions)
    avg_probability = total_probability / total_transactions if total_transactions > 0 else 0.0
    
    return BatchPredictionResponse(
        batch_id=batch_id,
        total_transactions=total_transactions,
        fraud_count=fraud_count,
        genuine_count=genuine_count,
        avg_fraud_probability=avg_probability,
        avg_latency_ms=per_tx_latency_ms,
        predictions=predictions
    )


@router.post("/predict/compare")
def compare_transaction_predictions(
    transaction: TransactionInput,
    db: Session = Depends(get_db)
):
    """
    Compare predictions from both V1 and V2 models on the same transaction.
    
    Useful for understanding model disagreement and risk assessment differences.
    
    Args:
        transaction: Transaction input with 30 features (Time, V1-V28, Amount)
        db: Database session (injected)
        
    Returns:
        Dictionary with:
        - v1: V1 model prediction (threshold 0.15)
        - v2: V2 model prediction (threshold 0.50)
        - models_agree: Boolean (same classification)
        - probability_difference: Absolute difference in fraud probabilities
        - higher_risk_model: Which model predicts higher fraud probability
        - comparison_timestamp: UTC timestamp
        
    Example:
        POST /api/v1/predict/compare
        {
          "Time": 0.0,
          "V1": -1.36, "V2": -0.07, ... "V28": -0.02,
          "Amount": 149.62
        }
        
        Response:
        {
          "v1": {
            "model_version": "v1",
            "fraud_probability": 0.0234,
            "classification": "genuine",
            "risk_tier": "low",
            ...
          },
          "v2": {
            "model_version": "v2",
            "fraud_probability": 0.0145,
            "classification": "genuine",
            "risk_tier": "low",
            ...
          },
          "models_agree": true,
          "probability_difference": 0.0089,
          "higher_risk_model": "v1",
          "comparison_timestamp": "2024-12-16T12:00:00.000Z"
        }
    """
    # Start timing
    start_time = time.time()
    
    try:
        # Convert Pydantic model to dict
        transaction_dict = transaction.model_dump()
        
        # Compare models
        result = compare_models(transaction_dict)
        
        # Calculate latency
        latency_ms = (time.time() - start_time) * 1000
        
        # Log both predictions to database
        registry = get_model_registry()
        
        for version in ["v1", "v2"]:
            pred = result[version]
            model_meta = registry.get_model_metadata(version)
            request_id = f"compare_{generate_request_id()}_{version}"
            
            log_prediction(
                db=db,
                model_version=version,
                model_name=pred["model_name"],
                model_sha256=model_meta["sha256_model"],
                threshold_used=pred["threshold_used"],
                fraud_probability=pred["fraud_probability"],
                predicted_class=pred["classification"],
                risk_level=pred["risk_tier"],
                amount=transaction.Amount,
                latency_ms=pred.get("latency_ms", latency_ms / 2),
                request_id=request_id
            )
        
        # Build response
        response = {
            "v1": result["v1"],
            "v2": result["v2"],
            "models_agree": result["models_agree"],
            "probability_difference": result["probability_difference"],
            "higher_risk_model": result["higher_risk_model"],
            "comparison_timestamp": datetime.utcnow().isoformat() + "Z",
            "total_latency_ms": latency_ms,
            "amount": transaction.Amount
        }
        
        return response
        
    except ValueError as e:
        # Input validation error
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        # Unexpected error
        raise HTTPException(
            status_code=500,
            detail=f"Comparison failed: {str(e)}"
        )
