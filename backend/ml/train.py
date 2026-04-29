"""Training pipeline for FlightShield.

Run with:  python -m src.train
Optional:  python -m src.train --sample 0.5  (faster, half the data)
"""
from __future__ import annotations

import argparse
import json
import time
from dataclasses import asdict

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.inspection import permutation_importance
from sklearn.metrics import (
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split

from .data_loader import dataset_summary, load_flights
from .features import (
    NUMERIC_FEATURES,
    HistoricalEncoder,
    add_static_features,
    build_target,
)
from .utils import (
    FEATURE_IMPORTANCE_FILE,
    METRICS_FILE,
    MODEL_FILE,
    OUTPUTS_DIR,
    SCORED_SAMPLE_FILE,
)


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Train the FlightShield model")
    p.add_argument("--sample", type=float, default=None,
                   help="Optional fraction of rows to sample for faster runs (e.g. 0.3)")
    p.add_argument("--nrows", type=int, default=None,
                   help="Hard cap on rows read from CSV")
    p.add_argument("--test-size", type=float, default=0.2,
                   help="Holdout size for evaluation (default 0.2)")
    p.add_argument("--random-state", type=int, default=42)
    return p.parse_args()


def main() -> None:
    args = parse_args()
    t0 = time.time()

    print("[1/6] Loading raw flights...")
    df = load_flights(nrows=args.nrows, sample_frac=args.sample,
                      random_state=args.random_state)
    print(f"      loaded {len(df):,} rows")

    print("[2/6] Building target + static features...")
    df = build_target(df)
    df = add_static_features(df)

    print("[3/6] Train/test split...")
    train_df, test_df = train_test_split(
        df,
        test_size=args.test_size,
        random_state=args.random_state,
        stratify=df["is_disrupted"],
    )
    print(f"      train={len(train_df):,}  test={len(test_df):,}")

    print("[4/6] Fitting historical encoder on train only (no leakage)...")
    encoder = HistoricalEncoder(smoothing=50.0).fit(train_df)
    X_train = encoder.transform(train_df)[NUMERIC_FEATURES].astype(float)
    X_test = encoder.transform(test_df)[NUMERIC_FEATURES].astype(float)
    y_train = train_df["is_disrupted"].astype(int).values
    y_test = test_df["is_disrupted"].astype(int).values
    y_train_cancel = train_df["is_cancelled"].astype(int).values
    y_test_cancel = test_df["is_cancelled"].astype(int).values

    print("[5/6] Training models (HistGradientBoosting)...")
    model = HistGradientBoostingClassifier(
        max_iter=250,
        max_depth=8,
        learning_rate=0.07,
        l2_regularization=1.0,
        random_state=args.random_state,
    )
    model.fit(X_train, y_train)

    cancel_model = HistGradientBoostingClassifier(
        max_iter=200,
        max_depth=7,
        learning_rate=0.07,
        l2_regularization=1.0,
        random_state=args.random_state,
    )
    cancel_model.fit(X_train, y_train_cancel)

    print("[6/6] Evaluating + saving artifacts...")
    proba = model.predict_proba(X_test)[:, 1]
    cancel_proba = cancel_model.predict_proba(X_test)[:, 1]
    pred = (proba >= 0.5).astype(int)

    metrics = {
        "target": "is_disrupted (CANCELLED=1 OR ARR_DEL15=1)",
        "n_train": int(len(train_df)),
        "n_test": int(len(test_df)),
        "class_balance_train": {
            "is_disrupted_rate": float(np.mean(y_train)),
            "is_cancelled_rate": float(np.mean(y_train_cancel)),
        },
        "class_balance_test": {
            "is_disrupted_rate": float(np.mean(y_test)),
            "is_cancelled_rate": float(np.mean(y_test_cancel)),
        },
        "disruption_model": {
            "roc_auc": float(roc_auc_score(y_test, proba)),
            "average_precision": float(average_precision_score(y_test, proba)),
            "precision_at_0.5": float(precision_score(y_test, pred, zero_division=0)),
            "recall_at_0.5": float(recall_score(y_test, pred, zero_division=0)),
            "f1_at_0.5": float(f1_score(y_test, pred, zero_division=0)),
            "confusion_matrix_at_0.5": confusion_matrix(y_test, pred).tolist(),
        },
        "cancellation_model": {
            "roc_auc": float(roc_auc_score(y_test_cancel, cancel_proba)),
            "average_precision": float(average_precision_score(y_test_cancel, cancel_proba)),
        },
        "feature_columns": NUMERIC_FEATURES,
        "dataset_summary": dataset_summary(df),
        "training_time_seconds": round(time.time() - t0, 2),
    }

    print("\n--- Holdout metrics (disruption) ---")
    for k, v in metrics["disruption_model"].items():
        print(f"  {k}: {v}")
    print(f"  cancellation ROC-AUC: {metrics['cancellation_model']['roc_auc']:.4f}")

    # Permutation importance on a small sample (for speed).
    print("\nComputing permutation importance on a sample...")
    rng = np.random.default_rng(args.random_state)
    sample_idx = rng.choice(len(X_test), size=min(10000, len(X_test)), replace=False)
    perm = permutation_importance(
        model,
        X_test.iloc[sample_idx],
        y_test[sample_idx],
        n_repeats=3,
        random_state=args.random_state,
        n_jobs=1,
        scoring="roc_auc",
    )
    importance_df = (
        pd.DataFrame(
            {
                "feature": NUMERIC_FEATURES,
                "importance_mean": perm.importances_mean,
                "importance_std": perm.importances_std,
            }
        )
        .sort_values("importance_mean", ascending=False)
        .reset_index(drop=True)
    )
    importance_df.to_csv(FEATURE_IMPORTANCE_FILE, index=False)
    print(importance_df.head(10).to_string(index=False))

    # Persist model bundle.
    bundle = {
        "model": model,
        "cancel_model": cancel_model,
        "encoder": encoder,
        "feature_columns": NUMERIC_FEATURES,
        "metrics": metrics,
        "version": "1.0.0",
    }
    joblib.dump(bundle, MODEL_FILE)
    print(f"\nSaved model bundle  -> {MODEL_FILE}")

    METRICS_FILE.write_text(json.dumps(metrics, indent=2))
    print(f"Saved metrics       -> {METRICS_FILE}")

    # Score and save the test set so the dashboard has something to show
    # immediately even before the user uploads anything.
    scored = test_df.copy()
    scored["disruption_risk"] = proba
    scored["cancellation_risk"] = cancel_proba
    cols_to_keep = [
        "FL_DATE", "MKT_UNIQUE_CARRIER", "MKT_CARRIER_FL_NUM",
        "ORIGIN", "ORIGIN_CITY_NAME", "DEST", "DEST_CITY_NAME",
        "CRS_DEP_TIME", "CRS_ARR_TIME", "DISTANCE",
        "is_disrupted", "is_cancelled",
        "disruption_risk", "cancellation_risk",
    ]
    cols_to_keep = [c for c in cols_to_keep if c in scored.columns]
    sample_to_save = scored[cols_to_keep].sample(
        n=min(50000, len(scored)), random_state=args.random_state
    )
    try:
        sample_to_save.to_parquet(SCORED_SAMPLE_FILE, index=False)
        print(f"Saved scored sample -> {SCORED_SAMPLE_FILE}")
    except Exception:
        # parquet engine optional – fall back to csv
        csv_path = OUTPUTS_DIR / "scored_sample.csv"
        sample_to_save.to_csv(csv_path, index=False)
        print(f"Saved scored sample -> {csv_path}  (parquet engine not available)")

    print(f"\nDone in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
