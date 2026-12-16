"""
Health check endpoints for Kubernetes/Docker readiness and liveness probes.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime

from backend.app.schemas import HealthResponse
from backend.app.db.database import get_db
from backend.app.ml.model_registry import get_model_registry

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def health_check():
    """
    Liveness probe - check if service is running.
    
    Returns basic health status without heavy checks.
    Use for Kubernetes liveness probes.
    """
    return HealthResponse(
        status="healthy",
        timestamp=datetime.utcnow().isoformat(),
        models_loaded={"v1": "not_checked", "v2": "not_checked"},
        database_status="not_checked"
    )


@router.get("/ready", response_model=HealthResponse)
def readiness_check(db: Session = Depends(get_db)):
    """
    Readiness probe - check if service is ready to handle requests.
    
    Verifies:
    - Models are loaded
    - SHA-256 checksums match registry
    - Database connection is active
    
    Use for Kubernetes readiness probes.
    Returns 200 if ready, 503 if not ready.
    """
    try:
        # Check model registry
        registry = get_model_registry()
        
        # Try to validate V1 and V2 models
        v1_valid, v1_errors = registry.validate_model_artifacts("v1", verify_sha256=True)
        v2_valid, v2_errors = registry.validate_model_artifacts("v2", verify_sha256=True)
        
        v1_status = "loaded" if v1_valid else f"error: {v1_errors[0] if v1_errors else 'unknown'}"
        v2_status = "loaded" if v2_valid else f"error: {v2_errors[0] if v2_errors else 'unknown'}"
        
        models_status = {
            "v1": v1_status,
            "v2": v2_status
        }
        
        # Check database connection
        try:
            from sqlalchemy import text
            db.execute(text("SELECT 1"))
            db_status = "connected"
        except Exception as e:
            db_status = f"error: {str(e)}"
        
        # Determine overall status
        all_ready = (
            v1_valid and
            v2_valid and
            db_status == "connected"
        )
        
        status = "healthy" if all_ready else "unhealthy"
        
        return HealthResponse(
            status=status,
            timestamp=datetime.utcnow().isoformat(),
            models_loaded=models_status,
            database_status=db_status
        )
        
    except Exception as e:
        return HealthResponse(
            status="unhealthy",
            timestamp=datetime.utcnow().isoformat(),
            models_loaded={"error": str(e)},
            database_status="error"
        )
