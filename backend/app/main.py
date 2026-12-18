"""
FastAPI application for Fraud Detection System.
Provides RESTful API endpoints for model inference, history, and monitoring.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from backend.app.api import health, models, predict, history, monitoring, samples
from backend.app.core.settings import settings
from backend.app.db.database import init_db
from backend.app.ml.model_registry import get_model_registry


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan handler.
    
    Startup:
    - Initialize database (create tables if not exist)
    - Load and validate ML models
    
    Shutdown:
    - Clean up resources
    """
    # Startup
    print("🚀 Starting Fraud Detection API...")
    
    # Initialize database
    print("📊 Initializing database...")
    init_db()
    
    # Load and validate models
    print("🤖 Loading ML models...")
    registry = get_model_registry()
    
    # Load and validate models
    print("🤖 Loading ML models...")
    registry = get_model_registry()
    
    for version in ("v1", "v2"):
        try:
            meta = registry.get_model_metadata(version)
            threshold = registry.get_model_threshold(version)
            registry.load_model(version, verify_artifacts=True)
            print(f"✓ {version.upper()} Model loaded: {meta['algorithm']} (threshold={threshold})")
            print(f"  SHA-256: {meta['sha256_model'][:16]}...")
        except Exception as e:
            print(f"✗ {version.upper()} Model failed: {e}")
            raise RuntimeError(f"Failed to load {version} model on startup: {e}") from e
    
    print("✓ Fraud Detection API ready!")
    
    yield
    
    # Shutdown
    print("🛑 Shutting down Fraud Detection API...")


# Create FastAPI application
app = FastAPI(
    title="Fraud Detection API",
    description=(
        "RESTful API for credit card fraud detection using XGBoost (V1) and LightGBM (V2) models. "
        "Provides single and batch transaction scoring, prediction history, and drift monitoring. "
        "\n\n**⚠️ PROTOTYPE ONLY**: Not cleared for production banking deployment."
    ),
    version="9.4.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

# CORS middleware (adjust origins for production)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(dict.fromkeys([
        *settings.get_cors_origins(),
        "http://localhost:3000",  # React frontend (Docker/nginx)
        "http://localhost:5173",  # Vite dev server
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ])),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(health.router)
app.include_router(models.router)
app.include_router(predict.router)
app.include_router(history.router)
app.include_router(monitoring.router)
app.include_router(samples.router)


@app.get("/", tags=["Root"])
def root():
    """
    Root endpoint - API information.
    """
    return {
        "service": "Fraud Detection API",
        "version": "9.4.0",
        "status": "operational",
        "documentation": "/docs",
        "health_check": "/health",
        "readiness_check": "/ready",
        "endpoints": {
            "models": "/api/v1/models",
            "predict": "/api/v1/predict",
            "batch_predict": "/api/v1/predict/batch",
            "history": "/api/v1/history",
            "monitoring_summary": "/api/v1/monitoring/summary",
            "drift": "/api/v1/monitoring/drift"
        },
        "disclaimer": "PROTOTYPE ONLY - Not for production banking deployment"
    }


if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        "backend.app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
