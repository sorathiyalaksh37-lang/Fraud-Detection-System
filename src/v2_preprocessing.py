"""Leakage-safe preprocessing pipelines for Version 2 fraud detection models.

All stateful transformations (scaling, optional fold-level feature selection,
and optional SMOTE resampling) are encapsulated inside sklearn / imblearn
Pipeline objects so every learned parameter is fitted strictly on training
folds and never on validation or locked test sets.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

import numpy as np
import pandas as pd
import sklearn
import imblearn
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.compose import ColumnTransformer
from sklearn.feature_selection import mutual_info_classif
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

TARGET_COLUMN: str = "Class"
SECONDS_IN_DAY: int = 24 * 60 * 60

PCA_FEATURES_28: List[str] = [f"V{i}" for i in range(1, 29)]

ORIGINAL_FEATURES_30: List[str] = [
    "Time",
    *PCA_FEATURES_28,
    "Amount",
]

ENGINEERED_ONLY_FEATURES_3: List[str] = [
    "Amount_log",
    "Time_day_sin",
    "Time_day_cos",
]

ENGINEERED_FEATURES_33: List[str] = [
    *ORIGINAL_FEATURES_30,
    *ENGINEERED_ONLY_FEATURES_3,
]


def _validate_feature_input_frame(X: Any) -> pd.DataFrame:
    """Validate and standardize feature input into a 30-column ordered DataFrame."""
    if isinstance(X, pd.DataFrame):
        if TARGET_COLUMN in X.columns:
            raise ValueError(
                f"Target column '{TARGET_COLUMN}' must not be included in preprocessing input X."
            )
        missing = [col for col in ORIGINAL_FEATURES_30 if col not in X.columns]
        if missing:
            raise ValueError(f"Missing required input feature(s): {missing}")
        df = X[ORIGINAL_FEATURES_30].copy()
    else:
        arr = np.asarray(X)
        if arr.ndim != 2 or arr.shape[1] != len(ORIGINAL_FEATURES_30):
            raise ValueError(
                f"Expected 2D array with {len(ORIGINAL_FEATURES_30)} features, got shape {arr.shape}."
            )
        df = pd.DataFrame(arr, columns=ORIGINAL_FEATURES_30)

    non_numeric = [
        col for col in ORIGINAL_FEATURES_30 if not pd.api.types.is_numeric_dtype(df[col])
    ]
    if non_numeric:
        raise TypeError(f"Non-numeric dtypes found in input features: {non_numeric}")

    values = df.to_numpy(dtype=np.float64)
    if np.isnan(values).any() or np.isinf(values).any():
        raise ValueError("Input features contain NaN or infinite values.")

    if (df["Amount"] < 0).any():
        raise ValueError("Transaction 'Amount' cannot be negative.")

    return df


class FraudFeatureEngineer(BaseEstimator, TransformerMixin):
    """Deterministic single-row feature engineering matching Phase 4 (30 -> 33 cols).

    This transformer is stateless: ``fit`` ignores ``y`` and learns no dataset
    statistics, ensuring zero train/validation/test or target leakage.
    """

    def __init__(self, include_engineered: bool = False):
        self.include_engineered = include_engineered

    def fit(self, X: pd.DataFrame, y: Any = None) -> "FraudFeatureEngineer":
        _validate_feature_input_frame(X)
        self.n_features_in_ = len(ORIGINAL_FEATURES_30)
        self.feature_names_in_ = np.asarray(ORIGINAL_FEATURES_30, dtype=object)
        self.input_features_ = list(ORIGINAL_FEATURES_30)
        self.output_features_ = (
            list(ENGINEERED_FEATURES_33)
            if self.include_engineered
            else list(ORIGINAL_FEATURES_30)
        )
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        df = _validate_feature_input_frame(X)
        if not self.include_engineered:
            return df[ORIGINAL_FEATURES_30]

        df["Amount_log"] = np.log1p(df["Amount"])
        time_pos = (df["Time"] % SECONDS_IN_DAY) / SECONDS_IN_DAY
        df["Time_day_sin"] = np.sin(2 * np.pi * time_pos)
        df["Time_day_cos"] = np.cos(2 * np.pi * time_pos)
        return df[ENGINEERED_FEATURES_33]

    def get_feature_names_out(self, input_features: Any = None) -> np.ndarray:
        cols = ENGINEERED_FEATURES_33 if self.include_engineered else ORIGINAL_FEATURES_30
        return np.asarray(cols, dtype=object)


class FoldMutualInfoSelector(BaseEstimator, TransformerMixin):
    """Fold-safe Mutual Information feature selector preserving canonical column order.

    Must only be fitted inside training folds via ``Pipeline`` / ``ImbPipeline``.
    """

    def __init__(
        self,
        k: int = 20,
        n_neighbors: int = 3,
        random_state: int = 42,
    ):
        self.k = k
        self.n_neighbors = n_neighbors
        self.random_state = random_state

    def fit(self, X: pd.DataFrame, y: Any) -> "FoldMutualInfoSelector":
        if y is None:
            raise ValueError("Target 'y' is required to fit FoldMutualInfoSelector.")

        if isinstance(X, pd.DataFrame):
            feature_names = list(X.columns)
            X_vals = X.to_numpy(dtype=np.float64)
        else:
            X_vals = np.asarray(X, dtype=np.float64)
            feature_names = [f"x{i}" for i in range(X_vals.shape[1])]

        if not (1 <= self.k <= len(feature_names)):
            raise ValueError(
                f"k={self.k} must be between 1 and {len(feature_names)}."
            )

        y_arr = np.asarray(y).ravel()
        scores = mutual_info_classif(
            X_vals,
            y_arr,
            n_neighbors=self.n_neighbors,
            random_state=self.random_state,
        )

        self.feature_names_in_ = np.asarray(feature_names, dtype=object)
        self.n_features_in_ = len(feature_names)
        self.scores_ = pd.Series(scores, index=feature_names, name="mi_score")

        # Select top-k by MI score, then emit in canonical input column order
        top_set = set(self.scores_.nlargest(self.k).index.tolist())
        self.selected_features_ = [c for c in feature_names if c in top_set]
        self.support_mask_ = np.asarray(
            [c in top_set for c in feature_names], dtype=bool
        )
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        if isinstance(X, pd.DataFrame):
            return X[self.selected_features_].copy()
        arr = np.asarray(X)
        return pd.DataFrame(
            arr[:, self.support_mask_],
            columns=self.selected_features_,
        )

    def get_feature_names_out(self, input_features: Any = None) -> np.ndarray:
        return np.asarray(self.selected_features_, dtype=object)


def get_expected_feature_names(include_engineered: bool = False) -> List[str]:
    """Return canonical ordered feature names for 30- or 33-feature configuration."""
    return (
        list(ENGINEERED_FEATURES_33)
        if include_engineered
        else list(ORIGINAL_FEATURES_30)
    )


def build_preprocessing_pipeline(
    include_engineered: bool = False,
    scale_features: bool = False,
    use_column_transformer: bool = True,
    feature_selection_k: Optional[int] = None,
    random_state: int = 42,
) -> Pipeline:
    """Build a leakage-safe sklearn Pipeline returning an ordered DataFrame."""
    feature_names = get_expected_feature_names(include_engineered=include_engineered)
    steps: List[Tuple[str, Any]] = [
        ("engineer", FraudFeatureEngineer(include_engineered=include_engineered))
    ]

    if scale_features:
        ct = ColumnTransformer(
            transformers=[("scaler", StandardScaler(), feature_names)],
            remainder="drop",
            verbose_feature_names_out=False,
        )
        ct.set_output(transform="pandas")
        steps.append(("column_transform", ct))
    elif use_column_transformer:
        ct = ColumnTransformer(
            transformers=[("passthrough", "passthrough", feature_names)],
            remainder="drop",
            verbose_feature_names_out=False,
        )
        ct.set_output(transform="pandas")
        steps.append(("column_transform", ct))

    if feature_selection_k is not None:
        steps.append(
            (
                "selector",
                FoldMutualInfoSelector(
                    k=feature_selection_k,
                    random_state=random_state,
                ),
            )
        )

    return Pipeline(steps)


def build_model_pipeline(
    estimator: Any,
    include_engineered: bool = False,
    scale_features: bool = False,
    use_smote: bool = False,
    smote_sampling_strategy: float = 0.5,
    smote_k_neighbors: int = 5,
    feature_selection_k: Optional[int] = None,
    random_state: int = 42,
):
    """Build an end-to-end training Pipeline (ImbPipeline when SMOTE is enabled)."""
    preproc = build_preprocessing_pipeline(
        include_engineered=include_engineered,
        scale_features=scale_features,
        use_column_transformer=True,
        feature_selection_k=feature_selection_k,
        random_state=random_state,
    )
    steps = list(preproc.steps)
    if use_smote:
        from imblearn.over_sampling import SMOTE
        from imblearn.pipeline import Pipeline as ImbPipeline

        steps.append(
            (
                "smote",
                SMOTE(
                    sampling_strategy=smote_sampling_strategy,
                    random_state=random_state,
                    k_neighbors=smote_k_neighbors,
                ),
            )
        )
        steps.append(("model", estimator))
        return ImbPipeline(steps)

    steps.append(("model", estimator))
    return Pipeline(steps)


def validate_transformed_output(
    X_transformed: pd.DataFrame,
    expected_features: Sequence[str],
    expected_rows: Optional[int] = None,
) -> Dict[str, Any]:
    """Verify feature count, exact ordering, finiteness, and numeric dtypes."""
    expected_list = list(expected_features)
    if not isinstance(X_transformed, pd.DataFrame):
        raise TypeError(
            f"Expected DataFrame output from preprocessing pipeline, got {type(X_transformed).__name__}."
        )

    actual_cols = list(X_transformed.columns)
    if actual_cols != expected_list:
        raise ValueError(
            f"Feature order/name mismatch. Expected {len(expected_list)} cols {expected_list[:5]}..., "
            f"got {len(actual_cols)} cols {actual_cols[:5]}..."
        )

    if expected_rows is not None and len(X_transformed) != expected_rows:
        raise ValueError(
            f"Row count mismatch: expected {expected_rows}, got {len(X_transformed)}."
        )

    arr = X_transformed.to_numpy(dtype=np.float64)
    nan_count = int(np.isnan(arr).sum())
    inf_count = int(np.isinf(arr).sum())
    if nan_count > 0 or inf_count > 0:
        raise ValueError(
            f"Transformed data contains invalid values: nan={nan_count}, inf={inf_count}."
        )

    return {
        "rows": int(X_transformed.shape[0]),
        "cols": int(X_transformed.shape[1]),
        "column_order_exact": True,
        "nan_count": nan_count,
        "inf_count": inf_count,
        "all_numeric": all(
            pd.api.types.is_numeric_dtype(X_transformed[c]) for c in actual_cols
        ),
    }


def get_feature_schema() -> Dict[str, Any]:
    """Return structured schema definitions for original 30 and engineered 33 features."""
    feature_specs = []
    for idx, name in enumerate(ENGINEERED_FEATURES_33):
        if name == "Time":
            group = "raw_temporal"
            source = "creditcard.csv"
            formula = "Identity (seconds elapsed since first transaction)"
            constraints = {"min": 0.0, "nullable": False}
            in_orig = True
        elif name in PCA_FEATURES_28:
            group = "raw_pca"
            source = "creditcard.csv"
            formula = "Identity (anonymized PCA component)"
            constraints = {"nullable": False}
            in_orig = True
        elif name == "Amount":
            group = "raw_monetary"
            source = "creditcard.csv"
            formula = "Identity (transaction amount)"
            constraints = {"min": 0.0, "nullable": False}
            in_orig = True
        elif name == "Amount_log":
            group = "engineered_monetary"
            source = "derived_from_Amount"
            formula = "np.log1p(Amount)"
            constraints = {"min": 0.0, "nullable": False}
            in_orig = False
        elif name == "Time_day_sin":
            group = "engineered_cyclical"
            source = "derived_from_Time"
            formula = "np.sin(2 * np.pi * ((Time % 86400) / 86400))"
            constraints = {"min": -1.0, "max": 1.0, "nullable": False}
            in_orig = False
        else:
            group = "engineered_cyclical"
            source = "derived_from_Time"
            formula = "np.cos(2 * np.pi * ((Time % 86400) / 86400))"
            constraints = {"min": -1.0, "max": 1.0, "nullable": False}
            in_orig = False

        feature_specs.append(
            {
                "position": idx,
                "name": name,
                "dtype": "float64",
                "group": group,
                "source": source,
                "formula": formula,
                "in_original_30": in_orig,
                "in_engineered_33": True,
                "constraints": constraints,
            }
        )

    return {
        "version": "v2",
        "step": "8.5.3",
        "target_column": TARGET_COLUMN,
        "target_excluded_from_features": True,
        "configurations": {
            "original_30": {
                "feature_count": len(ORIGINAL_FEATURES_30),
                "feature_names": list(ORIGINAL_FEATURES_30),
            },
            "engineered_33": {
                "feature_count": len(ENGINEERED_FEATURES_33),
                "feature_names": list(ENGINEERED_FEATURES_33),
                "added_features": list(ENGINEERED_ONLY_FEATURES_3),
            },
        },
        "features": feature_specs,
    }


def get_preprocessing_config(
    default_feature_config: str = "original_30",
    default_scale_for_linear_models: bool = True,
    default_scale_for_tree_models: bool = False,
    smote_sampling_strategy: float = 0.5,
    smote_k_neighbors: int = 5,
    random_state: int = 42,
) -> Dict[str, Any]:
    """Return structured preprocessing configuration for V2 modeling."""
    return {
        "version": "v2",
        "step": "8.5.3",
        "module": "src/v2_preprocessing.py",
        "random_state": random_state,
        "default_feature_config": default_feature_config,
        "supported_feature_configs": {
            "original_30": {
                "include_engineered": False,
                "feature_count": len(ORIGINAL_FEATURES_30),
                "features": list(ORIGINAL_FEATURES_30),
            },
            "engineered_33": {
                "include_engineered": True,
                "feature_count": len(ENGINEERED_FEATURES_33),
                "features": list(ENGINEERED_FEATURES_33),
                "constants": {"seconds_in_day": SECONDS_IN_DAY},
            },
        },
        "scaling": {
            "method": "StandardScaler",
            "container": "sklearn.compose.ColumnTransformer(remainder='drop', verbose_feature_names_out=False)",
            "output_format": "pandas",
            "fit_scope": "training_fold_only",
            "scale_for_linear_or_distance_models": default_scale_for_linear_models,
            "scale_for_tree_models": default_scale_for_tree_models,
        },
        "feature_selection": {
            "enabled_by_default": False,
            "optional_selector": "FoldMutualInfoSelector",
            "score_func": "sklearn.feature_selection.mutual_info_classif",
            "fit_scope": "training_fold_only",
            "note": "Fitted inside Pipeline only when feature_selection_k is specified.",
        },
        "resampling": {
            "enabled_by_default": False,
            "method": "SMOTE",
            "container": "imblearn.pipeline.Pipeline",
            "sampling_strategy": smote_sampling_strategy,
            "k_neighbors": smote_k_neighbors,
            "fit_scope": "training_fold_only",
            "note": "Resampling applied solely inside training folds; validation and test sets remain imbalanced.",
        },
        "leakage_safeguards": {
            "target_column_rejected_from_X": True,
            "feature_engineering_stateless": True,
            "stable_column_reordering": True,
            "phase_1_to_8_artifacts_untouched": True,
        },
        "library_versions": {
            "scikit_learn": sklearn.__version__,
            "imbalanced_learn": imblearn.__version__,
            "pandas": pd.__version__,
            "numpy": np.__version__,
        },
    }


def save_preprocessing_artifacts(
    output_dir: Path,
    config: Optional[Dict[str, Any]] = None,
    schema: Optional[Dict[str, Any]] = None,
) -> Tuple[Path, Path]:
    """Persist preprocessing configuration and feature schema JSON artifacts."""
    out_dir = Path(output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    config_path = out_dir / "preprocessing_config.json"
    schema_path = out_dir / "feature_schema.json"

    cfg = config if config is not None else get_preprocessing_config()
    sch = schema if schema is not None else get_feature_schema()

    config_path.write_text(json.dumps(cfg, indent=2) + "\n", encoding="utf-8")
    schema_path.write_text(json.dumps(sch, indent=2) + "\n", encoding="utf-8")
    return config_path, schema_path
