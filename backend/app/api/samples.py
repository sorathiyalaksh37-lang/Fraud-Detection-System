"""
Read-only endpoint serving verified historical sample transactions
from the saved test dataset partition (data/processed/X_test.csv).

Never fabricates synthetic PCA feature values; if the verified dataset
is missing or unavailable, reports available=False explicitly.
"""

from functools import lru_cache
from pathlib import Path
from typing import Dict, Any, List
import pandas as pd
from fastapi import APIRouter

from backend.app.core.config import get_project_root

router = APIRouter(prefix="/api/v1", tags=["Samples"])

# Approved historical row indices from data/processed/X_test.csv
CURATED_TEST_SAMPLES = [
    {
        "id": "TEST_ROW_0002",
        "row_index": 2,
        "title": "Standard Retail Purchase",
        "summary": "Routine historical purchase transaction from test partition",
    },
    {
        "id": "TEST_ROW_0011",
        "row_index": 11,
        "title": "High-Value Purchase",
        "summary": "Large legitimate card transaction from test partition",
    },
    {
        "id": "TEST_ROW_0061",
        "row_index": 61,
        "title": "Zero-Amount Authorization",
        "summary": "Card verification / zero-amount authorization event from test partition",
    },
    {
        "id": "TEST_ROW_3098",
        "row_index": 3098,
        "title": "Boundary Case (Model Sensitivity Comparison)",
        "summary": "Historical borderline transaction where V1 (0.15) and V2 (0.50) differ",
    },
    {
        "id": "TEST_ROW_0845",
        "row_index": 845,
        "title": "Historical Fraud Case A",
        "summary": "Verified historical fraud transaction from test partition",
    },
    {
        "id": "TEST_ROW_1339",
        "row_index": 1339,
        "title": "High-Value Historical Fraud Case B",
        "summary": "Verified high-amount historical fraud transaction from test partition",
    },
]


@lru_cache(maxsize=1)
def _load_verified_samples() -> Dict[str, Any]:
    """Load verified samples from X_test.csv and y_test.csv on disk."""
    project_root: Path = get_project_root()
    x_path = project_root / "data" / "processed" / "X_test.csv"
    y_path = project_root / "data" / "processed" / "y_test.csv"

    if not x_path.exists():
        return {
            "available": False,
            "dataset_source": None,
            "message": (
                "Verified historical sample dataset is not configured on this server "
                "(data/processed/X_test.csv not found). Please use Advanced Model Testing "
                "or upload a valid 30-feature CSV row."
            ),
            "samples": [],
        }

    try:
        needed_rows = [item["row_index"] for item in CURATED_TEST_SAMPLES]
        max_row = max(needed_rows) + 1
        x_df = pd.read_csv(x_path, nrows=max_row)
        y_series = pd.read_csv(y_path, nrows=max_row).iloc[:, 0] if y_path.exists() else None

        samples: List[Dict[str, Any]] = []
        for item in CURATED_TEST_SAMPLES:
            idx = item["row_index"]
            if idx >= len(x_df):
                continue
            row_dict = {col: float(x_df.iloc[idx][col]) for col in x_df.columns}
            historical_label = None
            if y_series is not None and idx < len(y_series):
                historical_label = "fraud" if int(y_series.iloc[idx]) == 1 else "genuine"

            samples.append(
                {
                    "id": item["id"],
                    "row_index": idx,
                    "title": item["title"],
                    "summary": item["summary"],
                    "dataset_source": "data/processed/X_test.csv (Historical Anonymized)",
                    "time_seconds": float(row_dict["Time"]),
                    "amount_eur": float(row_dict["Amount"]),
                    "historical_label": historical_label,
                    "features": row_dict,
                }
            )

        if not samples:
            return {
                "available": False,
                "dataset_source": "data/processed/X_test.csv",
                "message": "No approved sample rows could be loaded from the configured test dataset.",
                "samples": [],
            }

        return {
            "available": True,
            "dataset_source": "data/processed/X_test.csv",
            "message": f"Loaded {len(samples)} verified historical test transactions.",
            "samples": samples,
        }
    except Exception as exc:
        return {
            "available": False,
            "dataset_source": None,
            "message": f"Sample dataset could not be loaded: {exc}",
            "samples": [],
        }


@router.get("/samples")
def list_verified_samples():
    """
    Return approved anonymized historical transactions from X_test.csv.
    Does not fabricate sample PCA values when the dataset is unavailable.
    """
    payload = _load_verified_samples()
    return {
        "available": payload["available"],
        "total": len(payload["samples"]),
        "dataset_source": payload["dataset_source"],
        "message": payload["message"],
        "samples": payload["samples"],
    }
