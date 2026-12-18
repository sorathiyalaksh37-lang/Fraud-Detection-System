"""
Integration tests for FastAPI endpoints.
Tests all API routes with various scenarios.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import os

# Set testing environment variable BEFORE imports
os.environ["TESTING"] = "1"

from backend.app.main import app
from backend.app.db.database import get_db
from backend.app.db.models import Base

# Create test database with shared in-memory database
# StaticPool allows multiple connections to the same :memory: database
SQLALCHEMY_DATABASE_URL = "sqlite://"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    """Override database dependency for testing."""
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


# Apply dependency override
app.dependency_overrides[get_db] = override_get_db

# Create tables BEFORE creating TestClient (so lifespan event has tables)
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

# Create test client - this will trigger lifespan
client = TestClient(app)


# Sample transaction data
SAMPLE_TRANSACTION = {
    "Time": 0.0,
    "V1": -1.3598071336738,
    "V2": -0.0727811733098497,
    "V3": 2.53634673796914,
    "V4": 1.37815522427443,
    "V5": -0.338320769942518,
    "V6": 0.462387777762292,
    "V7": 0.239598554061257,
    "V8": 0.0986979012610507,
    "V9": 0.363786969611213,
    "V10": 0.0907941719789316,
    "V11": -0.551599533260813,
    "V12": -0.617800855762348,
    "V13": -0.991389847235408,
    "V14": -0.311169353699879,
    "V15": 1.46817697209427,
    "V16": -0.470400525259478,
    "V17": 0.207971241929242,
    "V18": 0.0257905801985591,
    "V19": 0.403992960255733,
    "V20": 0.251412098239705,
    "V21": -0.018306777944153,
    "V22": 0.277837575558899,
    "V23": -0.110473910188767,
    "V24": 0.0669280749146731,
    "V25": 0.128539358273528,
    "V26": -0.189114843888824,
    "V27": 0.133558376740387,
    "V28": -0.0210530534538215,
    "Amount": 149.62
}


class TestHealthEndpoints:
    """Test health check endpoints."""
    
    def test_health_check(self):
        """Test liveness probe."""
        response = client.get("/health")
        assert response.status_code == 200
        
        data = response.json()
        assert data["status"] == "healthy"
        assert "timestamp" in data
        assert "models_loaded" in data
        assert "database_status" in data
    
    def test_readiness_check(self):
        """Test readiness probe."""
        response = client.get("/ready")
        assert response.status_code == 200
        
        data = response.json()
        assert data["status"] in ["healthy", "unhealthy"]
        assert "timestamp" in data
        assert "models_loaded" in data
        assert "v1" in data["models_loaded"]
        assert "v2" in data["models_loaded"]


class TestRootEndpoint:
    """Test root endpoint."""
    
    def test_root(self):
        """Test root endpoint returns API info."""
        response = client.get("/")
        assert response.status_code == 200
        
        data = response.json()
        assert data["service"] == "Fraud Detection API"
        assert "version" in data
        assert "endpoints" in data


class TestModelsEndpoints:
    """Test model information endpoints."""
    
    def test_list_models(self):
        """Test listing available models."""
        response = client.get("/api/v1/models")
        assert response.status_code == 200
        
        data = response.json()
        assert "models" in data
        assert "disclaimer" in data
        assert len(data["models"]) == 2
        
        # Check V1 model
        v1 = next(m for m in data["models"] if m["version"] == "v1")
        assert v1["algorithm"] == "XGBoost"
        assert v1["threshold"] == 0.15
        assert "sha256_prefix" in v1
        
        # Check V2 model
        v2 = next(m for m in data["models"] if m["version"] == "v2")
        assert v2["algorithm"] == "LightGBM"
        assert v2["threshold"] == 0.50
        assert "sha256_prefix" in v2


class TestPredictEndpoints:
    """Test prediction endpoints."""
    
    def test_predict_v1_genuine(self):
        """Test V1 prediction for genuine transaction."""
        response = client.post(
            "/api/v1/predict?model_version=v1",
            json=SAMPLE_TRANSACTION
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["model_version"] == "v1"
        assert "XGBoost" in data["model_name"]
        assert data["threshold_used"] == 0.15
        assert 0 <= data["fraud_probability"] <= 1
        assert data["classification"] in ["fraud", "genuine"]
        assert data["risk_tier"] in ["low", "medium", "high"]
        assert data["amount"] == 149.62
        assert data["latency_ms"] > 0
        assert "request_id" in data
        assert "prediction_timestamp" in data
    
    def test_predict_v2_genuine(self):
        """Test V2 prediction for genuine transaction."""
        response = client.post(
            "/api/v1/predict?model_version=v2",
            json=SAMPLE_TRANSACTION
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["model_version"] == "v2"
        assert "LightGBM" in data["model_name"] or "LGBM" in data["model_name"]
        assert data["threshold_used"] == 0.50
        assert 0 <= data["fraud_probability"] <= 1
        assert data["classification"] in ["fraud", "genuine"]
        assert data["risk_tier"] in ["low", "medium", "high"]
    
    def test_predict_invalid_model(self):
        """Test prediction with invalid model version."""
        response = client.post(
            "/api/v1/predict?model_version=v3",
            json=SAMPLE_TRANSACTION
        )
        assert response.status_code == 400
        assert "Invalid model_version" in response.json()["detail"]
    
    def test_predict_missing_field(self):
        """Test prediction with missing required field."""
        invalid_transaction = SAMPLE_TRANSACTION.copy()
        del invalid_transaction["Amount"]
        
        response = client.post(
            "/api/v1/predict?model_version=v1",
            json=invalid_transaction
        )
        assert response.status_code == 422
    
    def test_predict_negative_amount(self):
        """Test prediction with negative amount."""
        invalid_transaction = SAMPLE_TRANSACTION.copy()
        invalid_transaction["Amount"] = -10.0
        
        response = client.post(
            "/api/v1/predict?model_version=v1",
            json=invalid_transaction
        )
        assert response.status_code == 422
    
    def test_predict_negative_time(self):
        """Test prediction with negative time."""
        invalid_transaction = SAMPLE_TRANSACTION.copy()
        invalid_transaction["Time"] = -5.0
        
        response = client.post(
            "/api/v1/predict?model_version=v1",
            json=invalid_transaction
        )
        assert response.status_code == 422
    
    def test_batch_predict(self):
        """Test batch prediction."""
        batch_request = {
            "transactions": [SAMPLE_TRANSACTION, SAMPLE_TRANSACTION],
            "model_version": "v1"
        }
        
        response = client.post("/api/v1/predict/batch", json=batch_request)
        assert response.status_code == 200
        
        data = response.json()
        assert data["total_transactions"] == 2
        assert data["fraud_count"] + data["genuine_count"] == 2
        assert 0 <= data["avg_fraud_probability"] <= 1
        assert data["avg_latency_ms"] > 0
        assert len(data["predictions"]) == 2
        assert "batch_id" in data
    
    def test_batch_predict_v2(self):
        """Test batch prediction with V2 model."""
        batch_request = {
            "transactions": [SAMPLE_TRANSACTION],
            "model_version": "v2"
        }
        
        response = client.post("/api/v1/predict/batch", json=batch_request)
        assert response.status_code == 200
        
        data = response.json()
        assert data["total_transactions"] == 1
        assert data["predictions"][0]["model_version"] == "v2"
    
    def test_batch_predict_invalid_model(self):
        """Test batch prediction with invalid model version."""
        batch_request = {
            "transactions": [SAMPLE_TRANSACTION],
            "model_version": "v3"
        }
        
        response = client.post("/api/v1/predict/batch", json=batch_request)
        # Pydantic validation returns 422 for invalid enum values
        assert response.status_code == 422
    
    def test_batch_predict_exceeds_limit(self):
        """Test batch prediction exceeding max size."""
        batch_request = {
            "transactions": [SAMPLE_TRANSACTION] * 1001,
            "model_version": "v1"
        }
        
        response = client.post("/api/v1/predict/batch", json=batch_request)
        # Pydantic validation returns 422 for exceeding max_length
        assert response.status_code == 422
    
    def test_predict_compare(self):
        """Test model comparison endpoint."""
        response = client.post(
            "/api/v1/predict/compare",
            json=SAMPLE_TRANSACTION
        )
        assert response.status_code == 200
        
        data = response.json()
        assert "v1" in data
        assert "v2" in data
        assert "models_agree" in data
        assert "probability_difference" in data
        assert "higher_risk_model" in data
        assert "comparison_timestamp" in data
        
        # Check V1 prediction
        v1 = data["v1"]
        assert v1["model_version"] == "v1"
        assert v1["threshold_used"] == 0.15
        assert 0 <= v1["fraud_probability"] <= 1
        
        # Check V2 prediction
        v2 = data["v2"]
        assert v2["model_version"] == "v2"
        assert v2["threshold_used"] == 0.50
        assert 0 <= v2["fraud_probability"] <= 1
        
        # Check comparison metrics
        assert isinstance(data["models_agree"], bool)
        assert data["probability_difference"] >= 0
        assert data["higher_risk_model"] in ["v1", "v2"]


class TestHistoryEndpoints:
    """Test prediction history endpoints."""
    
    def test_history_empty(self):
        """Test history query with no predictions."""
        response = client.get("/api/v1/history")
        assert response.status_code == 200
        
        data = response.json()
        assert "total" in data
        assert "page" in data
        assert "page_size" in data
        assert "predictions" in data
        assert isinstance(data["predictions"], list)
    
    def test_history_with_predictions(self):
        """Test history query after making predictions."""
        # Make a prediction first
        client.post("/api/v1/predict?model_version=v1", json=SAMPLE_TRANSACTION)
        
        # Query history
        response = client.get("/api/v1/history")
        assert response.status_code == 200
        
        data = response.json()
        assert data["total"] >= 1
        assert len(data["predictions"]) >= 1
    
    def test_history_pagination(self):
        """Test history pagination."""
        response = client.get("/api/v1/history?page=1&page_size=10")
        assert response.status_code == 200
        
        data = response.json()
        assert data["page"] == 1
        assert data["page_size"] == 10
    
    def test_history_filter_model_version(self):
        """Test history filtering by model version."""
        response = client.get("/api/v1/history?model_version=v1")
        assert response.status_code == 200
        
        data = response.json()
        # All results should be v1
        for pred in data["predictions"]:
            assert pred["model_version"] == "v1"
    
    def test_history_filter_risk_level(self):
        """Test history filtering by risk level."""
        response = client.get("/api/v1/history?risk_level=low")
        assert response.status_code == 200
        
        data = response.json()
        # All results should be low risk
        for pred in data["predictions"]:
            assert pred["risk_level"] == "low"


class TestMonitoringEndpoints:
    """Test monitoring endpoints."""
    
    def test_monitoring_summary(self):
        """Test monitoring summary endpoint."""
        response = client.get("/api/v1/monitoring/summary")
        assert response.status_code == 200
        
        data = response.json()
        assert "total_predictions" in data
        assert "fraud_rate" in data
        assert "risk_tier_distribution" in data
        assert "model_version_distribution" in data
        assert "avg_latency_ms" in data
        assert "p95_latency_ms" in data
        assert "p99_latency_ms" in data
        assert "avg_fraud_probability" in data
        assert "time_range" in data
        
        # Check data types
        assert isinstance(data["total_predictions"], int)
        assert 0 <= data["fraud_rate"] <= 1
        assert isinstance(data["risk_tier_distribution"], dict)
        assert "low" in data["risk_tier_distribution"]
        assert "medium" in data["risk_tier_distribution"]
        assert "high" in data["risk_tier_distribution"]
    
    def test_drift_monitoring(self):
        """Test drift monitoring endpoint."""
        response = client.get("/api/v1/monitoring/drift?window_hours=24")
        assert response.status_code == 200
        
        data = response.json()
        assert "baseline" in data
        assert "comparison_window" in data
        assert "total_predictions" in data
        assert "drift_metrics" in data
        assert "overall_status" in data
        
        # Check status values
        assert data["overall_status"] in ["stable", "moderate", "significant"]
        
        # Check drift metrics
        for metric in data["drift_metrics"]:
            assert "feature" in metric
            assert "psi_value" in metric
            assert "status" in metric
            assert metric["psi_value"] >= 0
            assert metric["status"] in ["stable", "moderate", "significant"]
    
    def test_drift_monitoring_custom_window(self):
        """Test drift monitoring with custom time window."""
        response = client.get("/api/v1/monitoring/drift?window_hours=72")
        assert response.status_code == 200
        
        data = response.json()
        assert "72 hours" in data["comparison_window"]
        assert data["drift_state"] in [
            "baseline_not_configured",
            "insufficient_data",
            "available",
            "unavailable",
        ]


class TestSamplesEndpoint:
    """Test verified historical samples endpoint."""

    def test_get_verified_samples(self):
        """Ensure verified sample endpoint returns valid 30-feature payload without crashing."""
        response = client.get("/api/v1/samples")
        assert response.status_code == 200
        data = response.json()
        assert "available" in data
        assert "samples" in data
        assert isinstance(data["samples"], list)

        if data["available"]:
            assert len(data["samples"]) >= 1
            first = data["samples"][0]
            assert "id" in first
            assert "features" in first
            assert len(first["features"]) == 30
            pred_resp = client.post("/api/v1/predict?model_version=v1", json=first["features"])
            assert pred_resp.status_code == 200


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
