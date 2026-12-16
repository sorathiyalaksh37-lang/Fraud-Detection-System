"""
Leakage-Safe Preprocessing Pipeline Module

This module provides reusable preprocessing components for the fraud detection system.
All transformers are sklearn-compatible and designed to prevent data leakage.

Usage:
    from src.preprocessing import build_preprocessing_pipeline
    
    pipeline = build_preprocessing_pipeline(config='engineered')
    X_transformed = pipeline.fit_transform(X_train)
    X_test_transformed = pipeline.transform(X_test)
"""

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler, RobustScaler
from typing import List, Optional, Union


class AmountLogTransformer(BaseEstimator, TransformerMixin):
    """
    Transform Amount feature using log1p to reduce skewness.
    
    Creates a new feature 'Amount_log' = log(1 + Amount).
    The original Amount feature is preserved.
    """
    
    def __init__(self):
        pass
    
    def fit(self, X, y=None):
        """Fit method (no parameters to learn)."""
        return self
    
    def transform(self, X):
        """
        Transform Amount to Amount_log.
        
        Parameters:
            X: DataFrame with 'Amount' column
            
        Returns:
            DataFrame with 'Amount_log' column added
        """
        X_copy = X.copy()
        if 'Amount' not in X_copy.columns:
            raise ValueError("'Amount' column not found in input data")
        
        X_copy['Amount_log'] = np.log1p(X_copy['Amount'])
        
        # Verify no NaN or Inf
        if X_copy['Amount_log'].isna().any():
            raise ValueError("Amount_log contains NaN values")
        if np.isinf(X_copy['Amount_log']).any():
            raise ValueError("Amount_log contains Inf values")
        
        return X_copy


class TimeCyclicTransformer(BaseEstimator, TransformerMixin):
    """
    Transform Time (seconds) into cyclic sine/cosine features.
    
    Creates two new features based on a 24-hour cycle:
    - Time_day_sin = sin(2π * hours / 24)
    - Time_day_cos = cos(2π * hours / 24)
    
    This encoding preserves the cyclic nature of time (e.g., 23:59 is close to 00:01).
    """
    
    def __init__(self):
        pass
    
    def fit(self, X, y=None):
        """Fit method (no parameters to learn)."""
        return self
    
    def transform(self, X):
        """
        Transform Time to cyclic features.
        
        Parameters:
            X: DataFrame with 'Time' column (in seconds)
            
        Returns:
            DataFrame with 'Time_day_sin' and 'Time_day_cos' columns added
        """
        X_copy = X.copy()
        if 'Time' not in X_copy.columns:
            raise ValueError("'Time' column not found in input data")
        
        # Convert seconds to hours
        time_hours = X_copy['Time'] / 3600
        
        # Create cyclic features (24-hour cycle)
        X_copy['Time_day_sin'] = np.sin(2 * np.pi * time_hours / 24)
        X_copy['Time_day_cos'] = np.cos(2 * np.pi * time_hours / 24)
        
        # Verify no NaN or Inf
        if X_copy['Time_day_sin'].isna().any() or X_copy['Time_day_cos'].isna().any():
            raise ValueError("Time cyclic features contain NaN values")
        if (np.isinf(X_copy['Time_day_sin']).any() or 
            np.isinf(X_copy['Time_day_cos']).any()):
            raise ValueError("Time cyclic features contain Inf values")
        
        return X_copy


class FeatureSelector(BaseEstimator, TransformerMixin):
    """
    Select specific features and ensure correct ordering.
    
    This transformer ensures:
    1. All required features are present
    2. Features are returned in specified order
    3. Extra features are dropped
    """
    
    def __init__(self, feature_names: List[str]):
        """
        Initialize feature selector.
        
        Parameters:
            feature_names: List of feature names to select (in desired order)
        """
        self.feature_names = feature_names
    
    def fit(self, X, y=None):
        """Fit method (validates features exist)."""
        missing = set(self.feature_names) - set(X.columns)
        if missing:
            raise ValueError(f"Missing required features: {missing}")
        return self
    
    def transform(self, X):
        """
        Select and order features.
        
        Parameters:
            X: DataFrame with features
            
        Returns:
            DataFrame with selected features in specified order
        """
        # Ensure all required features exist
        missing = set(self.feature_names) - set(X.columns)
        if missing:
            raise ValueError(f"Missing required features: {missing}")
        
        # Return features in specified order
        return X[self.feature_names]


def build_preprocessing_pipeline(
    config: str = 'original',
    scaler: Optional[str] = None
) -> Pipeline:
    """
    Build a preprocessing pipeline for fraud detection.
    
    Parameters:
        config: Configuration type
            - 'original': 30 features (Time, V1-V28, Amount), no scaling
            - 'engineered': 33 features (V1-V28, Amount, Amount_log, 
                            Time_day_sin, Time_day_cos), with StandardScaler
        
        scaler: Override scaler type (None, 'standard', 'robust')
            If None, uses config default (None for original, StandardScaler for engineered)
    
    Returns:
        sklearn Pipeline object
        
    Example:
        >>> pipeline = build_preprocessing_pipeline(config='engineered')
        >>> X_train_transformed = pipeline.fit_transform(X_train)
        >>> X_test_transformed = pipeline.transform(X_test)
    """
    
    if config == 'original':
        # Configuration 1: Original 30 features, no scaling
        # Matches Phase 5/6 final model (Tuned XGBoost)
        feature_names = ['Time'] + [f'V{i}' for i in range(1, 29)] + ['Amount']
        
        steps = [
            ('feature_selector', FeatureSelector(feature_names))
        ]
        
        # Apply scaler if explicitly requested
        if scaler == 'standard':
            steps.append(('scaler', StandardScaler()))
        elif scaler == 'robust':
            steps.append(('scaler', RobustScaler()))
    
    elif config == 'engineered':
        # Configuration 2: Engineered 33 features with scaling
        # Removes Time, adds Amount_log, Time_day_sin, Time_day_cos
        feature_names = [f'V{i}' for i in range(1, 29)] + [
            'Amount', 'Amount_log', 'Time_day_sin', 'Time_day_cos'
        ]
        
        steps = [
            ('amount_log', AmountLogTransformer()),
            ('time_cyclic', TimeCyclicTransformer()),
            ('feature_selector', FeatureSelector(feature_names))
        ]
        
        # Add scaler (default is StandardScaler for engineered config)
        if scaler == 'robust':
            steps.append(('scaler', RobustScaler()))
        elif scaler is None or scaler == 'standard':
            steps.append(('scaler', StandardScaler()))
    
    else:
        raise ValueError(f"Unknown config: {config}. Must be 'original' or 'engineered'")
    
    return Pipeline(steps)


def get_feature_names(config: str = 'original') -> List[str]:
    """
    Get feature names for a given configuration.
    
    Parameters:
        config: 'original' or 'engineered'
        
    Returns:
        List of feature names in correct order
    """
    if config == 'original':
        return ['Time'] + [f'V{i}' for i in range(1, 29)] + ['Amount']
    elif config == 'engineered':
        return [f'V{i}' for i in range(1, 29)] + [
            'Amount', 'Amount_log', 'Time_day_sin', 'Time_day_cos'
        ]
    else:
        raise ValueError(f"Unknown config: {config}")


def validate_preprocessing(
    X_train_original: pd.DataFrame,
    X_train_transformed: Union[pd.DataFrame, np.ndarray],
    X_test_transformed: Union[pd.DataFrame, np.ndarray],
    config: str
) -> dict:
    """
    Validate preprocessing output.
    
    Parameters:
        X_train_original: Original training data before transformation
        X_train_transformed: Transformed training data
        X_test_transformed: Transformed test data
        config: Configuration used ('original' or 'engineered')
        
    Returns:
        Dictionary with validation results
    """
    expected_features = 30 if config == 'original' else 33
    
    # Convert to DataFrame if needed
    if isinstance(X_train_transformed, np.ndarray):
        X_train_transformed = pd.DataFrame(X_train_transformed)
    if isinstance(X_test_transformed, np.ndarray):
        X_test_transformed = pd.DataFrame(X_test_transformed)
    
    results = {
        'valid': True,
        'errors': [],
        'warnings': []
    }
    
    # Check dimensions
    if X_train_transformed.shape[1] != expected_features:
        results['valid'] = False
        results['errors'].append(
            f"Wrong number of features: expected {expected_features}, "
            f"got {X_train_transformed.shape[1]}"
        )
    
    if X_test_transformed.shape[1] != expected_features:
        results['valid'] = False
        results['errors'].append(
            f"Test data wrong features: expected {expected_features}, "
            f"got {X_test_transformed.shape[1]}"
        )
    
    # Check for NaN
    if X_train_transformed.isna().any().any():
        results['valid'] = False
        results['errors'].append("Training data contains NaN values")
    
    if X_test_transformed.isna().any().any():
        results['valid'] = False
        results['errors'].append("Test data contains NaN values")
    
    # Check for Inf
    if np.isinf(X_train_transformed).any().any():
        results['valid'] = False
        results['errors'].append("Training data contains Inf values")
    
    if np.isinf(X_test_transformed).any().any():
        results['valid'] = False
        results['errors'].append("Test data contains Inf values")
    
    # Check row counts match
    if X_train_transformed.shape[0] != X_train_original.shape[0]:
        results['valid'] = False
        results['errors'].append(
            f"Training row count changed: {X_train_original.shape[0]} -> "
            f"{X_train_transformed.shape[0]}"
        )
    
    return results


if __name__ == "__main__":
    # Example usage
    print("Preprocessing Module - Example Usage")
    print("=" * 50)
    
    # Example 1: Build original pipeline
    print("\n1. Original configuration (30 features, no scaling)")
    pipeline_original = build_preprocessing_pipeline(config='original')
    print(f"   Pipeline steps: {list(pipeline_original.named_steps.keys())}")
    print(f"   Features: {len(get_feature_names('original'))}")
    
    # Example 2: Build engineered pipeline
    print("\n2. Engineered configuration (33 features, with scaling)")
    pipeline_engineered = build_preprocessing_pipeline(config='engineered')
    print(f"   Pipeline steps: {list(pipeline_engineered.named_steps.keys())}")
    print(f"   Features: {len(get_feature_names('engineered'))}")
    
    # Example 3: Custom scaler
    print("\n3. Original with StandardScaler")
    pipeline_custom = build_preprocessing_pipeline(config='original', scaler='standard')
    print(f"   Pipeline steps: {list(pipeline_custom.named_steps.keys())}")
    
    print("\n" + "=" * 50)
    print("Module loaded successfully!")
