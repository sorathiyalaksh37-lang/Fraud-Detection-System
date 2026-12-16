"""
Models information endpoints - list available models and metadata.
"""

from fastapi import APIRouter

from backend.app.schemas import ModelsListResponse, ModelInfo
from backend.app.ml.model_registry import get_model_registry

router = APIRouter(prefix="/api/v1", tags=["Models"])


@router.get("/models", response_model=ModelsListResponse)
def list_models():
    """
    List all available fraud detection models with metadata.
    
    Returns:
        ModelsListResponse with:
        - V1 (XGBoost) metadata
        - V2 (LightGBM) metadata
        - Production readiness disclaimer
        
    Example response:
        {
          "models": [
            {
              "version": "v1",
              "name": "XGBClassifier (XGBoost)",
              "algorithm": "XGBoost",
              "threshold": 0.15,
              "sha256_prefix": "257247ea7f77f36b",
              "trained_date": "2024-12-15",
              "test_pr_auc": 0.8186,
              "test_recall_at_precision_95": 0.7523
            },
            {
              "version": "v2",
              "name": "LightGBM Pipeline",
              "algorithm": "LightGBM",
              "threshold": 0.50,
              "sha256_prefix": "60cf9516ac8374a8",
              "trained_date": "2024-12-15",
              "test_pr_auc": 0.8252,
              "test_recall_at_precision_95": 0.7801
            }
          ],
          "disclaimer": "These models are prototypes..."
        }
    """
    registry = get_model_registry()
    registry_data = registry.get_registry_data()
    
    # Get V1 metadata from registry
    v1_data = registry_data["models"]["version_1"]
    v1_info = ModelInfo(
        version="v1",
        name=v1_data["algorithm"],
        algorithm="XGBoost",
        threshold=v1_data["selected_threshold"],
        sha256_prefix=v1_data["sha256_model"][:16],
        trained_date=v1_data.get("training_date_utc", "2026-12-13")[:10],
        test_pr_auc=v1_data["historical_test_performance"].get("pr_auc"),
        test_recall_at_precision_95=v1_data["historical_test_performance"].get("recall")
    )
    
    # Get V2 metadata from registry
    v2_data = registry_data["models"]["version_2"]
    v2_info = ModelInfo(
        version="v2",
        name=v2_data["algorithm"],
        algorithm="LightGBM",
        threshold=v2_data["selected_threshold"],
        sha256_prefix=v2_data["sha256_model"][:16],
        trained_date=v2_data.get("training_date_utc", "2026-12-15")[:10],
        test_pr_auc=v2_data["historical_test_performance"].get("pr_auc"),
        test_recall_at_precision_95=v2_data["historical_test_performance"].get("recall")
    )
    
    disclaimer = (
        "These models are prototypes for demonstration purposes only. "
        "They are NOT cleared for production banking deployment without completing "
        "the 12 pre-production validation gates outlined in NEXT_PHASE_ROADMAP.md. "
        "Use only in controlled development/testing environments."
    )
    
    return ModelsListResponse(
        models=[v1_info, v2_info],
        disclaimer=disclaimer
    )
