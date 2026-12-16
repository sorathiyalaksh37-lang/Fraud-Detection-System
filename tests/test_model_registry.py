"""
Comprehensive tests for Model Registry module.

Tests cover:
- Registry loading
- Model metadata retrieval
- V1 and V2 model loading
- Threshold retrieval
- Feature schema retrieval
- Validation
- Error handling
- Prediction functionality
"""
import pytest
import pandas as pd
import numpy as np
from pathlib import Path

from backend.app.ml.model_registry import (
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
from backend.app.core.config import config


class TestModelRegistryLoading:
    """Test registry loading and initialization."""
    
    def test_registry_loads_successfully(self):
        """Test that registry loads without errors."""
        registry = get_model_registry()
        assert registry is not None
        assert registry._registry_data is not None
    
    def test_registry_has_expected_structure(self):
        """Test registry contains expected top-level keys."""
        data = load_model_registry()
        assert "models" in data
        assert "registry_version" in data
        assert "selection_strategy" in data
    
    def test_registry_contains_both_versions(self):
        """Test registry contains both V1 and V2."""
        data = load_model_registry()
        models = data["models"]
        assert "version_1" in models
        assert "version_2" in models
    
    def test_get_available_models_returns_list(self):
        """Test get_available_models returns expected versions."""
        models = get_available_models()
        assert isinstance(models, list)
        assert "v1" in models
        assert "v2" in models
        assert len(models) == 2


class TestModelMetadata:
    """Test model metadata retrieval."""
    
    def test_get_v1_metadata(self):
        """Test retrieving V1 metadata."""
        registry = get_model_registry()
        metadata = registry.get_model_metadata("v1")
        
        assert metadata["model_version"] == "v1"
        assert metadata["algorithm"] == "XGBClassifier (XGBoost)"
        assert metadata["feature_count"] == 30
        assert metadata["selected_threshold"] == 0.15
    
    def test_get_v2_metadata(self):
        """Test retrieving V2 metadata."""
        registry = get_model_registry()
        metadata = registry.get_model_metadata("v2")
        
        assert metadata["model_version"] == "v2"
        assert "LGBMClassifier" in metadata["algorithm"]
        assert metadata["raw_input_feature_count"] == 30
        assert metadata["model_feature_count"] == 33
        assert metadata["selected_threshold"] == 0.5
    
    def test_get_invalid_model_raises_error(self):
        """Test that requesting invalid model raises ModelNotFoundError."""
        registry = get_model_registry()
        with pytest.raises(ModelNotFoundError):
            registry.get_model_metadata("v99")
    
    def test_get_model_summary_v1(self):
        """Test getting V1 model summary."""
        registry = get_model_registry()
        summary = registry.get_model_summary("v1")
        
        assert summary["model_version"] == "v1"
        assert summary["threshold"] == 0.15
        assert summary["feature_count"] == 30
        assert "test_performance" in summary
        assert "cv_performance" in summary
    
    def test_get_model_summary_v2(self):
        """Test getting V2 model summary."""
        registry = get_model_registry()
        summary = registry.get_model_summary("v2")
        
        assert summary["model_version"] == "v2"
        assert summary["threshold"] == 0.5
        assert summary["feature_count"] == 30  # Raw inputs
        assert "test_performance" in summary


class TestModelConfiguration:
    """Test model configuration loading."""
    
    def test_get_v1_config(self):
        """Test loading V1 configuration."""
        config_data = get_model_config("v1")
        
        assert "final_model_name" in config_data
        assert config_data["locked_threshold"] == 0.15
        assert config_data["feature_count"] == 30
        assert len(config_data["features"]) == 30
    
    def test_get_v2_config(self):
        """Test loading V2 configuration."""
        config_data = get_model_config("v2")
        
        assert config_data["version"] == "v2"
        assert config_data["candidate_threshold"] == 0.5
        assert config_data["feature_config"] == "engineered_33"
        assert "hyperparameters" in config_data
    
    def test_config_caching(self):
        """Test that configs are cached after first load."""
        registry = get_model_registry()
        
        # First load
        config1 = registry.get_model_config("v1")
        
        # Second load should use cache
        config2 = registry.get_model_config("v1")
        
        # Should be the same object
        assert config1 is config2


class TestThresholds:
    """Test threshold retrieval."""
    
    def test_get_v1_threshold(self):
        """Test V1 threshold is 0.15."""
        threshold = get_model_threshold("v1")
        assert threshold == 0.15
    
    def test_get_v2_threshold(self):
        """Test V2 threshold is 0.50."""
        threshold = get_model_threshold("v2")
        assert threshold == 0.5
    
    def test_threshold_is_float(self):
        """Test thresholds are returned as floats."""
        threshold_v1 = get_model_threshold("v1")
        threshold_v2 = get_model_threshold("v2")
        
        assert isinstance(threshold_v1, float)
        assert isinstance(threshold_v2, float)


class TestFeatureSchemas:
    """Test feature schema retrieval."""
    
    def test_get_v1_feature_columns(self):
        """Test V1 has 30 features in correct order."""
        registry = get_model_registry()
        features = registry.get_feature_columns("v1")
        
        assert len(features) == 30
        assert features[0] == "Time"
        assert features[-1] == "Amount"
        assert "V1" in features
        assert "V28" in features
    
    def test_get_v2_feature_columns(self):
        """Test V2 expects 30 raw input features."""
        registry = get_model_registry()
        features = registry.get_feature_columns("v2")
        
        # V2 expects 30 raw inputs (pipeline adds 3 engineered features)
        assert len(features) == 30
        assert features[0] == "Time"
        assert features[-1] == "Amount"
    
    def test_get_v1_input_feature_count(self):
        """Test V1 input feature count."""
        registry = get_model_registry()
        count = registry.get_model_input_feature_count("v1")
        assert count == 30
    
    def test_get_v2_input_feature_count(self):
        """Test V2 input feature count (raw inputs)."""
        registry = get_model_registry()
        count = registry.get_model_input_feature_count("v2")
        assert count == 30  # Raw inputs, not the 33 after pipeline


class TestArtifactValidation:
    """Test artifact validation and integrity checks."""
    
    def test_validate_v1_artifacts(self):
        """Test V1 artifact validation."""
        is_valid, issues = validate_model_artifacts("v1", verify_sha256=True)
        assert is_valid, f"V1 validation failed: {issues}"
        assert len(issues) == 0
    
    def test_validate_v2_artifacts(self):
        """Test V2 artifact validation."""
        is_valid, issues = validate_model_artifacts("v2", verify_sha256=True)
        assert is_valid, f"V2 validation failed: {issues}"
        assert len(issues) == 0
    
    def test_validate_without_sha256(self):
        """Test validation without SHA-256 check."""
        is_valid, issues = validate_model_artifacts("v1", verify_sha256=False)
        assert is_valid
        assert len(issues) == 0
    
    def test_validate_invalid_model_raises_error(self):
        """Test validation of non-existent model."""
        registry = get_model_registry()
        with pytest.raises(ModelNotFoundError):
            registry.validate_model_artifacts("v99")


class TestModelLoading:
    """Test model loading functionality."""
    
    def test_load_v1_model(self):
        """Test loading V1 XGBoost model."""
        model = load_model("v1")
        assert model is not None
        
        from xgboost import XGBClassifier
        assert isinstance(model, XGBClassifier)
    
    def test_load_v2_model(self):
        """Test loading V2 LightGBM Pipeline model."""
        model = load_model("v2")
        assert model is not None
        
        from sklearn.pipeline import Pipeline
        assert isinstance(model, Pipeline)
    
    def test_model_caching(self):
        """Test that models are cached after first load."""
        registry = get_model_registry()
        
        # First load
        model1 = registry.load_model("v1")
        
        # Second load should use cache
        model2 = registry.load_model("v1")
        
        # Should be the same object
        assert model1 is model2
    
    def test_load_invalid_model_raises_error(self):
        """Test loading non-existent model raises error."""
        registry = get_model_registry()
        with pytest.raises(ModelNotFoundError):
            registry.load_model("v99")
    
    def test_repeated_loading_does_not_reload(self):
        """Test that repeated calls don't reload from disk."""
        registry = get_model_registry()
        
        # Clear cache first
        registry._models_cache.clear()
        
        # First load
        model1 = registry.load_model("v1")
        cache_size_1 = len(registry._models_cache)
        
        # Second load
        model2 = registry.load_model("v1")
        cache_size_2 = len(registry._models_cache)
        
        assert cache_size_1 == cache_size_2
        assert model1 is model2


class TestPrediction:
    """Test prediction functionality."""
    
    def test_v1_predict_proba(self):
        """Test V1 probability predictions."""
        registry = get_model_registry()
        
        # Create sample data (30 features)
        X = pd.DataFrame({
            "Time": [0.0],
            "V1": [-1.0],
            "V2": [0.0],
            "V3": [1.0],
            "V4": [0.5],
            "V5": [-0.5],
            "V6": [0.2],
            "V7": [-0.3],
            "V8": [0.1],
            "V9": [-0.1],
            "V10": [0.4],
            "V11": [-0.4],
            "V12": [0.3],
            "V13": [-0.2],
            "V14": [0.6],
            "V15": [-0.6],
            "V16": [0.0],
            "V17": [0.1],
            "V18": [-0.1],
            "V19": [0.2],
            "V20": [-0.2],
            "V21": [0.3],
            "V22": [-0.3],
            "V23": [0.0],
            "V24": [0.1],
            "V25": [-0.1],
            "V26": [0.2],
            "V27": [-0.2],
            "V28": [0.0],
            "Amount": [100.0]
        })
        
        proba = registry.predict_proba("v1", X)
        
        assert isinstance(proba, np.ndarray)
        assert proba.shape == (1,)
        assert 0 <= proba[0] <= 1
    
    def test_v2_predict_proba(self):
        """Test V2 probability predictions."""
        registry = get_model_registry()
        
        # Create sample data (30 raw features)
        X = pd.DataFrame({
            "Time": [0.0],
            "V1": [-1.0],
            "V2": [0.0],
            "V3": [1.0],
            "V4": [0.5],
            "V5": [-0.5],
            "V6": [0.2],
            "V7": [-0.3],
            "V8": [0.1],
            "V9": [-0.1],
            "V10": [0.4],
            "V11": [-0.4],
            "V12": [0.3],
            "V13": [-0.2],
            "V14": [0.6],
            "V15": [-0.6],
            "V16": [0.0],
            "V17": [0.1],
            "V18": [-0.1],
            "V19": [0.2],
            "V20": [-0.2],
            "V21": [0.3],
            "V22": [-0.3],
            "V23": [0.0],
            "V24": [0.1],
            "V25": [-0.1],
            "V26": [0.2],
            "V27": [-0.2],
            "V28": [0.0],
            "Amount": [100.0]
        })
        
        proba = registry.predict_proba("v2", X)
        
        assert isinstance(proba, np.ndarray)
        assert proba.shape == (1,)
        assert 0 <= proba[0] <= 1
    
    def test_v1_predict_with_default_threshold(self):
        """Test V1 binary predictions with default threshold."""
        registry = get_model_registry()
        
        X = pd.DataFrame({
            "Time": [0.0],
            "V1": [-1.0],
            "V2": [0.0],
            "V3": [1.0],
            "V4": [0.5],
            "V5": [-0.5],
            "V6": [0.2],
            "V7": [-0.3],
            "V8": [0.1],
            "V9": [-0.1],
            "V10": [0.4],
            "V11": [-0.4],
            "V12": [0.3],
            "V13": [-0.2],
            "V14": [0.6],
            "V15": [-0.6],
            "V16": [0.0],
            "V17": [0.1],
            "V18": [-0.1],
            "V19": [0.2],
            "V20": [-0.2],
            "V21": [0.3],
            "V22": [-0.3],
            "V23": [0.0],
            "V24": [0.1],
            "V25": [-0.1],
            "V26": [0.2],
            "V27": [-0.2],
            "V28": [0.0],
            "Amount": [100.0]
        })
        
        pred = registry.predict("v1", X)
        
        assert isinstance(pred, np.ndarray)
        assert pred.shape == (1,)
        assert pred[0] in [0, 1]
    
    def test_v2_predict_with_default_threshold(self):
        """Test V2 binary predictions with default threshold."""
        registry = get_model_registry()
        
        X = pd.DataFrame({
            "Time": [0.0],
            "V1": [-1.0],
            "V2": [0.0],
            "V3": [1.0],
            "V4": [0.5],
            "V5": [-0.5],
            "V6": [0.2],
            "V7": [-0.3],
            "V8": [0.1],
            "V9": [-0.1],
            "V10": [0.4],
            "V11": [-0.4],
            "V12": [0.3],
            "V13": [-0.2],
            "V14": [0.6],
            "V15": [-0.6],
            "V16": [0.0],
            "V17": [0.1],
            "V18": [-0.1],
            "V19": [0.2],
            "V20": [-0.2],
            "V21": [0.3],
            "V22": [-0.3],
            "V23": [0.0],
            "V24": [0.1],
            "V25": [-0.1],
            "V26": [0.2],
            "V27": [-0.2],
            "V28": [0.0],
            "Amount": [100.0]
        })
        
        pred = registry.predict("v2", X)
        
        assert isinstance(pred, np.ndarray)
        assert pred.shape == (1,)
        assert pred[0] in [0, 1]
    
    def test_predict_with_wrong_feature_count_raises_error(self):
        """Test that wrong feature count raises error."""
        registry = get_model_registry()
        
        # Only 5 features (should be 30)
        X = pd.DataFrame({
            "Time": [0.0],
            "V1": [-1.0],
            "V2": [0.0],
            "V3": [1.0],
            "V4": [0.5]
        })
        
        with pytest.raises(ValueError, match="Expected 30 features"):
            registry.predict_proba("v1", X)


class TestErrorHandling:
    """Test error handling and edge cases."""
    
    def test_missing_model_version_error(self):
        """Test error message for missing model version."""
        registry = get_model_registry()
        
        with pytest.raises(ModelNotFoundError) as exc_info:
            registry.get_model_metadata("v999")
        
        assert "v999" in str(exc_info.value)
        assert "Available versions" in str(exc_info.value)
    
    def test_model_registry_singleton(self):
        """Test that get_model_registry returns same instance."""
        registry1 = get_model_registry()
        registry2 = get_model_registry()
        
        assert registry1 is registry2


class TestIntegrity:
    """Test that registry module doesn't modify artifacts."""
    
    def test_loading_does_not_modify_artifacts(self):
        """Test that loading models doesn't change artifact files."""
        import hashlib
        
        registry = get_model_registry()
        
        # Compute hashes before
        v1_path = config.PROJECT_ROOT / "artifacts/models/final_fraud_model.pkl"
        v2_path = config.PROJECT_ROOT / "artifacts/models/version_2/final_lightgbm_model.pkl"
        
        def compute_hash(path):
            sha256_hash = hashlib.sha256()
            with open(path, "rb") as f:
                for byte_block in iter(lambda: f.read(4096), b""):
                    sha256_hash.update(byte_block)
            return sha256_hash.hexdigest()
        
        hash_v1_before = compute_hash(v1_path)
        hash_v2_before = compute_hash(v2_path)
        
        # Load models
        registry.load_model("v1")
        registry.load_model("v2")
        
        # Compute hashes after
        hash_v1_after = compute_hash(v1_path)
        hash_v2_after = compute_hash(v2_path)
        
        # Hashes should be unchanged
        assert hash_v1_before == hash_v1_after
        assert hash_v2_before == hash_v2_after
