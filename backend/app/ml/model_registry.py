"""
Model Registry Module - Single Source of Truth for Fraud Detection Models.

Manages loading, validation, and metadata for Version 1 (XGBoost) and 
Version 2 (LightGBM Pipeline) models without modifying any artifacts.
"""
import json
import hashlib
import sys
from pathlib import Path
from typing import Dict, Any, Optional, List, Tuple
import joblib
import pandas as pd
import numpy as np

from backend.app.core.config import config


class ModelRegistryError(Exception):
    """Base exception for model registry errors."""
    pass


class ModelNotFoundError(ModelRegistryError):
    """Raised when requested model version does not exist."""
    pass


class ModelArtifactError(ModelRegistryError):
    """Raised when model artifact is missing or corrupted."""
    pass


class ModelRegistry:
    """
    Model Registry managing Version 1 (XGBoost) and Version 2 (LightGBM) models.
    
    Single source of truth for model metadata, paths, thresholds, and configurations.
    Does not modify any artifacts or retrain models.
    """
    
    def __init__(self):
        """Initialize registry and ensure src is importable for V2."""
        self.project_root = config.PROJECT_ROOT
        self.registry_path = config.MODEL_REGISTRY_PATH
        
        # Ensure both project root (for `src.v2_preprocessing`) and `src` are importable
        project_root_str = str(self.project_root)
        src_dir = str(config.SRC_DIR)
        for path_entry in (src_dir, project_root_str):
            if path_entry not in sys.path:
                sys.path.insert(0, path_entry)
        
        # Load registry
        self._registry_data: Optional[Dict[str, Any]] = None
        self._models_cache: Dict[str, Any] = {}
        self._configs_cache: Dict[str, Dict[str, Any]] = {}
        
        self._load_registry()
    
    def _load_registry(self) -> None:
        """Load model registry JSON."""
        if not self.registry_path.exists():
            raise ModelRegistryError(
                f"Model registry not found at {self.registry_path}. "
                "Ensure Phase 8.5 is complete."
            )
        
        with open(self.registry_path, 'r') as f:
            self._registry_data = json.load(f)
    
    def get_registry_data(self) -> Dict[str, Any]:
        """Get complete registry data."""
        if self._registry_data is None:
            self._load_registry()
        return self._registry_data
    
    def get_available_models(self) -> List[str]:
        """
        Get list of available model versions.
        
        Returns:
            List of model version identifiers (e.g., ['v1', 'v2'])
        """
        registry = self.get_registry_data()
        models = registry.get("models", {})
        return [
            models[key]["model_version"] 
            for key in models.keys()
            if "model_version" in models[key]
        ]
    
    def get_model_metadata(self, model_version: str) -> Dict[str, Any]:
        """
        Get complete metadata for a model version.
        
        Args:
            model_version: Model version identifier ('v1' or 'v2')
            
        Returns:
            Dictionary containing all model metadata
            
        Raises:
            ModelNotFoundError: If model version doesn't exist
        """
        registry = self.get_registry_data()
        models = registry.get("models", {})
        
        # Map v1/v2 to version_1/version_2 keys
        version_key = f"version_{model_version.replace('v', '')}"
        
        if version_key not in models:
            available = self.get_available_models()
            raise ModelNotFoundError(
                f"Model version '{model_version}' not found. "
                f"Available versions: {available}"
            )
        
        return models[version_key]
    
    def get_model_config(self, model_version: str) -> Dict[str, Any]:
        """
        Load model configuration JSON.
        
        Args:
            model_version: Model version identifier ('v1' or 'v2')
            
        Returns:
            Dictionary containing model configuration
            
        Raises:
            ModelNotFoundError: If config file doesn't exist
        """
        # Check cache first
        if model_version in self._configs_cache:
            return self._configs_cache[model_version]
        
        metadata = self.get_model_metadata(model_version)
        config_path = self.project_root / metadata["config_path"]
        
        if not config_path.exists():
            raise ModelNotFoundError(
                f"Config file not found for {model_version} at {config_path}"
            )
        
        with open(config_path, 'r') as f:
            config_data = json.load(f)
        
        # Cache for future use
        self._configs_cache[model_version] = config_data
        return config_data
    
    def get_model_threshold(self, model_version: str) -> float:
        """
        Get the locked classification threshold for a model version.
        
        Args:
            model_version: Model version identifier ('v1' or 'v2')
            
        Returns:
            Classification threshold as float
        """
        metadata = self.get_model_metadata(model_version)
        return float(metadata["selected_threshold"])
    
    def get_feature_columns(self, model_version: str) -> List[str]:
        """
        Get ordered feature column names for a model version.
        
        Args:
            model_version: Model version identifier ('v1' or 'v2')
            
        Returns:
            Ordered list of feature column names
        """
        metadata = self.get_model_metadata(model_version)
        
        if model_version == "v1":
            # V1 uses 30 original features
            return metadata["feature_order"]
        else:
            # V2 uses 30 raw inputs (pipeline transforms to 33 internally)
            # Return the raw input features expected
            return metadata["feature_order"][:30]  # First 30 are raw inputs
    
    def get_model_input_feature_count(self, model_version: str) -> int:
        """
        Get expected input feature count for prediction.
        
        Args:
            model_version: Model version identifier ('v1' or 'v2')
            
        Returns:
            Number of expected input features
        """
        metadata = self.get_model_metadata(model_version)
        
        if model_version == "v1":
            return metadata["feature_count"]
        else:
            # V2 expects 30 raw inputs
            return metadata["raw_input_feature_count"]
    
    def validate_model_artifacts(self, model_version: str, verify_sha256: bool = True) -> Tuple[bool, List[str]]:
        """
        Validate that model artifacts exist and optionally verify integrity.
        
        Args:
            model_version: Model version identifier ('v1' or 'v2')
            verify_sha256: If True, verify SHA-256 checksums against registry
            
        Returns:
            Tuple of (is_valid, list_of_issues)
        """
        issues = []
        metadata = self.get_model_metadata(model_version)
        
        # Check model artifact exists
        model_path = self.project_root / metadata["artifact_path"]
        if not model_path.exists():
            issues.append(f"Model artifact missing: {model_path}")
        elif verify_sha256 and "sha256_model" in metadata:
            # Verify model checksum
            expected_hash = metadata["sha256_model"]
            actual_hash = self._compute_sha256(model_path)
            if actual_hash != expected_hash:
                issues.append(
                    f"Model SHA-256 mismatch: expected {expected_hash[:16]}..., "
                    f"got {actual_hash[:16]}..."
                )
        
        # Check config exists
        config_path = self.project_root / metadata["config_path"]
        if not config_path.exists():
            issues.append(f"Config file missing: {config_path}")
        elif verify_sha256 and "sha256_config" in metadata:
            # Verify config checksum
            expected_hash = metadata["sha256_config"]
            actual_hash = self._compute_sha256(config_path)
            if actual_hash != expected_hash:
                issues.append(
                    f"Config SHA-256 mismatch: expected {expected_hash[:16]}..., "
                    f"got {actual_hash[:16]}..."
                )
        
        return (len(issues) == 0, issues)
    
    def _compute_sha256(self, file_path: Path) -> str:
        """Compute SHA-256 hash of a file."""
        sha256_hash = hashlib.sha256()
        with open(file_path, "rb") as f:
            for byte_block in iter(lambda: f.read(4096), b""):
                sha256_hash.update(byte_block)
        return sha256_hash.hexdigest()
    
    def load_model(self, model_version: str, verify_artifacts: bool = True) -> Any:
        """
        Load a model from disk.
        
        Args:
            model_version: Model version identifier ('v1' or 'v2')
            verify_artifacts: If True, verify artifacts before loading
            
        Returns:
            Loaded model object (XGBClassifier for v1, Pipeline for v2)
            
        Raises:
            ModelNotFoundError: If model doesn't exist
            ModelArtifactError: If artifacts are corrupted or missing
        """
        # Check cache first
        if model_version in self._models_cache:
            return self._models_cache[model_version]
        
        # Validate artifacts
        if verify_artifacts:
            is_valid, issues = self.validate_model_artifacts(model_version, verify_sha256=True)
            if not is_valid:
                raise ModelArtifactError(
                    f"Model artifacts validation failed for {model_version}:\n" +
                    "\n".join(f"  - {issue}" for issue in issues)
                )
        
        # Get model path
        metadata = self.get_model_metadata(model_version)
        model_path = self.project_root / metadata["artifact_path"]
        
        # Ensure NumPy 2.x pickles (`numpy._core`) remain loadable under NumPy 1.x
        if not hasattr(np, "_core") and "numpy._core" not in sys.modules:
            sys.modules["numpy._core"] = np.core
            sys.modules.setdefault("numpy._core.multiarray", np.core.multiarray)

        # Load model
        try:
            model = joblib.load(model_path)
        except Exception as e:
            raise ModelArtifactError(
                f"Failed to load model {model_version} from {model_path}: {e}"
            )
        
        # Verify model type
        if model_version == "v1":
            # V1 should be XGBClassifier
            from xgboost import XGBClassifier
            if not isinstance(model, XGBClassifier):
                raise ModelArtifactError(
                    f"V1 model is not XGBClassifier, got {type(model)}"
                )
        else:
            # V2 should be a Pipeline
            from sklearn.pipeline import Pipeline
            if not isinstance(model, Pipeline):
                raise ModelArtifactError(
                    f"V2 model is not Pipeline, got {type(model)}"
                )
        
        # Cache model
        self._models_cache[model_version] = model
        return model
    
    def predict_proba(
        self, 
        model_version: str, 
        X: pd.DataFrame,
        return_fraud_prob_only: bool = True
    ) -> np.ndarray:
        """
        Generate probability predictions for input data.
        
        Args:
            model_version: Model version identifier ('v1' or 'v2')
            X: Input features as DataFrame with correct column order
            return_fraud_prob_only: If True, return only fraud probabilities (class 1)
            
        Returns:
            Array of probabilities (fraud class only if return_fraud_prob_only=True)
        """
        model = self.load_model(model_version)
        
        # Verify feature count
        expected_features = self.get_model_input_feature_count(model_version)
        if X.shape[1] != expected_features:
            raise ValueError(
                f"Expected {expected_features} features for {model_version}, "
                f"got {X.shape[1]}"
            )
        
        # Get predictions
        proba = model.predict_proba(X)
        
        if return_fraud_prob_only:
            return proba[:, 1]  # Fraud probability (class 1)
        return proba
    
    def predict(
        self,
        model_version: str,
        X: pd.DataFrame,
        threshold: Optional[float] = None
    ) -> np.ndarray:
        """
        Generate class predictions for input data.
        
        Args:
            model_version: Model version identifier ('v1' or 'v2')
            X: Input features as DataFrame
            threshold: Custom threshold (if None, uses model's locked threshold)
            
        Returns:
            Array of binary predictions (0 or 1)
        """
        # Get fraud probabilities
        fraud_proba = self.predict_proba(model_version, X, return_fraud_prob_only=True)
        
        # Get threshold
        if threshold is None:
            threshold = self.get_model_threshold(model_version)
        
        # Apply threshold
        return (fraud_proba >= threshold).astype(int)
    
    def get_model_summary(self, model_version: str) -> Dict[str, Any]:
        """
        Get a comprehensive summary of model metadata.
        
        Args:
            model_version: Model version identifier ('v1' or 'v2')
            
        Returns:
            Dictionary with key model information
        """
        metadata = self.get_model_metadata(model_version)
        
        summary = {
            "model_version": model_version,
            "status": metadata["status"],
            "algorithm": metadata["algorithm"],
            "threshold": metadata["selected_threshold"],
            "threshold_basis": metadata["threshold_selection_basis"],
            "feature_count": self.get_model_input_feature_count(model_version),
            "training_date": metadata["training_date_utc"],
            "artifact_path": metadata["artifact_path"],
            "config_path": metadata["config_path"],
            "test_performance": metadata.get("historical_test_performance", {}),
            "cv_performance": metadata.get("cross_validation_performance", {}),
            "limitations": metadata.get("known_limitations", [])
        }
        
        return summary


# Singleton instance
_registry_instance: Optional[ModelRegistry] = None


def get_model_registry() -> ModelRegistry:
    """
    Get or create the global ModelRegistry instance.
    
    Returns:
        ModelRegistry singleton instance
    """
    global _registry_instance
    if _registry_instance is None:
        _registry_instance = ModelRegistry()
    return _registry_instance


# Convenience functions
def load_model_registry() -> Dict[str, Any]:
    """Load and return raw registry data."""
    registry = get_model_registry()
    return registry.get_registry_data()


def load_model(model_version: str) -> Any:
    """Load a specific model version."""
    registry = get_model_registry()
    return registry.load_model(model_version)


def get_model_config(model_version: str) -> Dict[str, Any]:
    """Get configuration for a specific model version."""
    registry = get_model_registry()
    return registry.get_model_config(model_version)


def get_model_threshold(model_version: str) -> float:
    """Get locked threshold for a specific model version."""
    registry = get_model_registry()
    return registry.get_model_threshold(model_version)


def get_available_models() -> List[str]:
    """Get list of available model versions."""
    registry = get_model_registry()
    return registry.get_available_models()


def validate_model_artifacts(model_version: str, verify_sha256: bool = True) -> Tuple[bool, List[str]]:
    """Validate model artifacts exist and are intact."""
    registry = get_model_registry()
    return registry.validate_model_artifacts(model_version, verify_sha256)
