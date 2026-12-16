"""
Core configuration for the Fraud Detection System backend.

Provides dynamic path resolution and project root detection.
"""
import os
from pathlib import Path
from typing import Optional


def get_project_root() -> Path:
    """
    Dynamically resolve the project root directory.
    
    Resolution order:
    1. FRAUD_PROJECT_ROOT environment variable (if set)
    2. Walk up from this file until we find artifacts/ directory
    3. Fall back to current working directory
    
    Returns:
        Path: Absolute path to project root
    """
    # Check environment variable first
    env_root = os.getenv("FRAUD_PROJECT_ROOT")
    if env_root:
        root = Path(env_root).resolve()
        if root.exists() and (root / "artifacts").exists():
            return root
    
    # Walk up from current file
    current = Path(__file__).resolve()
    for parent in [current] + list(current.parents):
        if (parent / "artifacts").exists() and (parent / "src").exists():
            return parent
    
    # Fall back to current working directory
    cwd = Path.cwd()
    if (cwd / "artifacts").exists():
        return cwd
    
    raise RuntimeError(
        "Could not locate project root. Ensure you're running from the project "
        "directory or set FRAUD_PROJECT_ROOT environment variable."
    )


class Config:
    """Global configuration for backend application."""
    
    def __init__(self):
        self.PROJECT_ROOT = get_project_root()
        
        # Model registry path
        self.MODEL_REGISTRY_PATH = self.PROJECT_ROOT / "artifacts" / "models" / "model_registry.json"
        
        # Model artifact paths (resolved from registry at runtime)
        self.MODELS_DIR = self.PROJECT_ROOT / "artifacts" / "models"
        
        # Ensure src is importable for v2_preprocessing
        self.SRC_DIR = self.PROJECT_ROOT / "src"
        
        # API configuration
        self.API_V1_PREFIX = "/api/v1"
        self.PROJECT_NAME = "Fraud Detection System"
        self.VERSION = "1.0.0"
    
    def __repr__(self) -> str:
        return (
            f"Config(PROJECT_ROOT={self.PROJECT_ROOT}, "
            f"REGISTRY={self.MODEL_REGISTRY_PATH.exists()})"
        )


# Global config instance
config = Config()
