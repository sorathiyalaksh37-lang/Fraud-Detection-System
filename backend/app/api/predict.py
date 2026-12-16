"""
Prediction endpoints for fraud detection inference.
Handles single and batch transaction scoring.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import time
from datetime import datetime

from backend.app.schemas import (
    TransactionInput,
    PredictionResponse,
    BatchPredictionRequest,
    BatchPredictionResponse,
)
from backend.app.db.database import get_db
from backend.app.ml.inference import predict_transaction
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
    
    # Process each transaction
    predictions = []
    fraud_count = 0
    genuine_count = 0
    total_probability = 0.0
    total_latency = 0.0
    
    registry = get_model_registry()
    model_meta = registry.get_model_metadata(model_version)
    
    for idx, transaction in enumerate(batch_request.transactions):
        try:
            # Generate request ID for this transaction
            request_id = f"{batch_id}_tx{idx}"
            
            # Start timing
            start_time = time.time()
            
            # Convert to dict and predict
            transaction_dict = transaction.model_dump()
            result = predict_transaction(transaction_dict, model_version=model_version)
            
            # Calculate latency
            latency_ms = (time.time() - start_time) * 1000
            
            # Log prediction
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
            
            # Build prediction response
            pred_response = PredictionResponse(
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
            
            predictions.append(pred_response)
            
            # Update statistics
            if result["classification"] == "fraud":
                fraud_count += 1
            else:
                genuine_count += 1
            
            total_probability += result["fraud_probability"]
            total_latency += latency_ms
            
        except Exception as e:
            # Skip failed transactions but continue batch
            # In production, might want to return partial results with errors
            continue
    
    # Calculate averages
    total_transactions = len(predictions)
    avg_probability = total_probability / total_transactions if total_transactions > 0 else 0.0
    avg_latency = total_latency / total_transactions if total_transactions > 0 else 0.0
    
    return BatchPredictionResponse(
        batch_id=batch_id,
        total_transactions=total_transactions,
        fraud_count=fraud_count,
        genuine_count=genuine_count,
        avg_fraud_probability=avg_probability,
        avg_latency_ms=avg_latency,
        predictions=predictions
    )
