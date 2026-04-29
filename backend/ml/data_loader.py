"""Locate and load the BTS On-Time Marketing CSV efficiently."""
from __future__ import annotations

import zipfile
from pathlib import Path
from typing import Optional

import pandas as pd

from .utils import (
    ALL_COLUMNS_TO_LOAD,
    DATA_DIR,
    PROJECT_ROOT,
    RAW_CSV_NAME,
    RAW_ZIP_GLOB,
)


def find_raw_csv() -> Path:
    """Locate the raw on-time CSV in known locations or extract it from a zip.

    Search order: project root, ./data, then any matching zip in either
    location. Returns the first valid CSV found, raising if nothing exists.
    """
    candidates = [
        PROJECT_ROOT / RAW_CSV_NAME,
        DATA_DIR / RAW_CSV_NAME,
    ]
    for c in candidates:
        if c.exists():
            return c

    # Try extracting from a zip if no plain CSV is present.
    for parent in (PROJECT_ROOT, DATA_DIR):
        for zip_path in parent.glob(RAW_ZIP_GLOB):
            with zipfile.ZipFile(zip_path) as zf:
                for name in zf.namelist():
                    if name.lower().endswith(".csv"):
                        zf.extract(name, parent)
                        return parent / name

    raise FileNotFoundError(
        "Could not find T_ONTIME_MARKETING.csv. Place the file (or its .zip) "
        f"in {PROJECT_ROOT} or {DATA_DIR}."
    )


def load_flights(
    csv_path: Optional[Path] = None,
    nrows: Optional[int] = None,
    sample_frac: Optional[float] = None,
    random_state: int = 42,
) -> pd.DataFrame:
    """Load only the columns we need for FlightShield, with optional sampling.

    Parameters
    ----------
    csv_path : path to the source CSV. Auto-detected if not given.
    nrows    : optional hard cap on rows read (fast iteration).
    sample_frac : if set, sample this fraction *after* loading.
    """
    csv_path = Path(csv_path) if csv_path else find_raw_csv()

    # Use only the columns we need for speed and to keep memory tight.
    df = pd.read_csv(
        csv_path,
        usecols=lambda c: c in ALL_COLUMNS_TO_LOAD,
        nrows=nrows,
        low_memory=False,
    )

    # Normalize types.
    for col in ("CANCELLED", "ARR_DEL15", "DEP_DEL15"):
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0).astype(int)

    if "ARR_DELAY_NEW" in df.columns:
        df["ARR_DELAY_NEW"] = pd.to_numeric(df["ARR_DELAY_NEW"], errors="coerce")

    if "FL_DATE" in df.columns:
        # The BTS export uses M/D/YYYY 12:00:00 AM. Try the fast path first.
        parsed = pd.to_datetime(df["FL_DATE"], format="%m/%d/%Y %I:%M:%S %p", errors="coerce")
        if parsed.isna().mean() > 0.5:
            parsed = pd.to_datetime(df["FL_DATE"], errors="coerce")
        df["FL_DATE"] = parsed

    # Drop rows with no scheduled departure (cannot score them).
    df = df.dropna(subset=["CRS_DEP_TIME", "ORIGIN", "DEST", "MKT_UNIQUE_CARRIER"])

    if sample_frac is not None and 0 < sample_frac < 1:
        df = df.sample(frac=sample_frac, random_state=random_state).reset_index(drop=True)

    return df.reset_index(drop=True)


def dataset_summary(df: pd.DataFrame) -> dict:
    """Lightweight, JSON-friendly summary used by the app overview page."""
    summary = {
        "n_rows": int(len(df)),
        "n_carriers": int(df["MKT_UNIQUE_CARRIER"].nunique()),
        "n_origins": int(df["ORIGIN"].nunique()),
        "n_destinations": int(df["DEST"].nunique()),
    }
    if "FL_DATE" in df.columns and df["FL_DATE"].notna().any():
        summary["date_min"] = str(df["FL_DATE"].min().date())
        summary["date_max"] = str(df["FL_DATE"].max().date())
    if "CANCELLED" in df.columns:
        summary["cancel_rate"] = float(df["CANCELLED"].mean())
    if "ARR_DEL15" in df.columns:
        summary["arr_del15_rate"] = float(df["ARR_DEL15"].mean())
    return summary
