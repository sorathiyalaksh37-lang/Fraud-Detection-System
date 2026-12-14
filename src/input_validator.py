"""Input validation helpers for the 30-feature credit card fraud model."""

from typing import Sequence

import numpy as np
import pandas as pd


def validate_transaction_input(
    df: pd.DataFrame,
    expected_features: Sequence[str],
) -> pd.DataFrame:
    """Validate feature presence, order, numeric dtypes, and finiteness."""
    if not isinstance(df, pd.DataFrame):
        raise TypeError(f"Expected pandas DataFrame, got {type(df).__name__}")

    if df.empty:
        raise ValueError("Input DataFrame must contain at least one transaction row.")

    expected_list = list(expected_features)
    actual_cols = list(df.columns)
    if len(actual_cols) != len(expected_list):
        raise ValueError(
            f"Expected {len(expected_list)} features, received {len(actual_cols)}."
        )
    if actual_cols != expected_list:
        raise ValueError(
            "Feature names or column order do not match expected model schema."
        )

    non_numeric = [
        col for col in expected_list if not pd.api.types.is_numeric_dtype(df[col])
    ]
    if non_numeric:
        raise TypeError(f"Non-numeric dtypes found in columns: {non_numeric}")

    values = df.to_numpy(dtype=np.float64)
    if np.isnan(values).any():
        nan_cols = df.columns[df.isna().any()].tolist()
        raise ValueError(f"Missing (NaN) values found in columns: {nan_cols}")

    if np.isinf(values).any():
        inf_cols = [
            col for col in expected_list if np.isinf(df[col].to_numpy(dtype=np.float64)).any()
        ]
        raise ValueError(f"Infinite values found in columns: {inf_cols}")

    if (df["Amount"] < 0).any():
        raise ValueError("Transaction Amount cannot be negative.")

    return df[expected_list].astype(np.float64)
