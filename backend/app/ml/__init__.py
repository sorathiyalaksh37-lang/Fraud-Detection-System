"""Machine Learning module for model registry and inference."""
from .model_registry import (
    ModelRegistry,
    get_model_registry,
    load_model_registry,
    load_model,
    get_model_config,
    get_model_threshold,
    get_available_models,
    validate_model_artifacts,
    ModelRegistryError,
    ModelNotFoundError,
    ModelArtifactError,
)
from .inference import (
    predict_transaction,
    predict_batch,
    get_prediction_details,
    compare_models,
    validate_inference_setup,
    InferenceError,
    InvalidInputError,
    PredictionError,
    InvalidProbabilityError,
    RISK_TIERS,
)

__all__ = [
    # Model Registry
    "ModelRegistry",
    "get_model_registry",
    "load_model_registry",
    "load_model",
    "get_model_config",
    "get_model_threshold",
    "get_available_models",
    "validate_model_artifacts",
    "ModelRegistryError",
    "ModelNotFoundError",
    "ModelArtifactError",
    # Inference
    "predict_transaction",
    "predict_batch",
    "get_prediction_details",
    "compare_models",
    "validate_inference_setup",
    "InferenceError",
    "InvalidInputError",
    "PredictionError",
    "InvalidProbabilityError",
    "RISK_TIERS",
]
