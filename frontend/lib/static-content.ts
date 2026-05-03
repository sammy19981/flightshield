/**
 * Static content that does not depend on live data.
 *
 * The model card metrics are training-time evidence (the holdout score from
 * the offline training run); the governance card is fixed product policy.
 * Both are part of the build artifact, not data fetched at runtime.
 */

import type { ModelPayload, GovernancePayload } from "./types";

export const MODEL_PAYLOAD: ModelPayload = {
  metrics: {
    target: "is_disrupted (CANCELLED=1 OR ARR_DEL15=1)",
    n_train: 479210,
    n_test: 119803,
    class_balance_train: {
      is_disrupted_rate: 0.21426097118173662,
      is_cancelled_rate: 0.031038584336720854,
    },
    class_balance_test: {
      is_disrupted_rate: 0.21426007695967547,
      is_cancelled_rate: 0.03226964266337237,
    },
    disruption_model: {
      roc_auc: 0.7601141890955205,
      average_precision: 0.5344110526186068,
      "precision_at_0.5": 0.715547703180212,
      "recall_at_0.5": 0.23666679652499123,
      "f1_at_0.5": 0.35568956936678475,
      "confusion_matrix_at_0.5": [
        [91719, 2415],
        [19594, 6075],
      ],
    },
    cancellation_model: {
      roc_auc: 0.9580750973441295,
      average_precision: 0.6524433308132913,
    },
    feature_columns: [
      "dep_hour",
      "arr_hour",
      "distance",
      "distance_group",
      "sched_elapsed",
      "day_of_week",
      "day_of_month",
      "month",
      "is_weekend",
      "carrier_disrupt_rate",
      "origin_disrupt_rate",
      "dest_disrupt_rate",
      "route_disrupt_rate",
      "dep_block_disrupt_rate",
      "carrier_cancel_rate",
      "origin_cancel_rate",
      "origin_volume_log",
      "dest_volume_log",
      "carrier_volume_log",
    ],
    dataset_summary: {
      n_rows: 599013,
      n_carriers: 10,
      n_origins: 352,
      n_destinations: 352,
      date_min: "2025-01-01",
      date_max: "2025-01-31",
      cancel_rate: 0.03128479682410899,
      arr_del15_rate: 0.18297599551261826,
    },
    training_time_seconds: 9.78,
  },
  feature_importance: [
    { feature: "day_of_month", importance_mean: 0.16973887423698483, importance_std: 0.005317985836707073 },
    { feature: "route_disrupt_rate", importance_mean: 0.053198422003110535, importance_std: 0.0033912125302890043 },
    { feature: "day_of_week", importance_mean: 0.032964527856068994, importance_std: 0.0003414186040525792 },
    { feature: "origin_cancel_rate", importance_mean: 0.01669132012257916, importance_std: 0.0012289578816135332 },
    { feature: "dep_hour", importance_mean: 0.013443571240480715, importance_std: 0.0006994472806356364 },
    { feature: "dest_volume_log", importance_mean: 0.01022868830835566, importance_std: 0.0005196256757236144 },
    { feature: "origin_volume_log", importance_mean: 0.008915088601888832, importance_std: 0.0003463154092978402 },
    { feature: "carrier_cancel_rate", importance_mean: 0.007138190816910066, importance_std: 0.0010274821622269243 },
    { feature: "origin_disrupt_rate", importance_mean: 0.006071215521801454, importance_std: 0.0008756828502273963 },
    { feature: "dest_disrupt_rate", importance_mean: 0.005374910636962864, importance_std: 0.0005910686082460673 },
    { feature: "arr_hour", importance_mean: 0.004526825364079261, importance_std: 0.0006675581552242362 },
    { feature: "carrier_disrupt_rate", importance_mean: 0.003426684611555153, importance_std: 0.0001827173984719027 },
    { feature: "carrier_volume_log", importance_mean: 0.0020713036169237218, importance_std: 4.825919710068657e-5 },
    { feature: "sched_elapsed", importance_mean: 0.0008728046204333761, importance_std: 0.0003210867594990445 },
    { feature: "distance", importance_mean: 0.0007365786522117354, importance_std: 0.00030759061808103243 },
    { feature: "dep_block_disrupt_rate", importance_mean: 0.0006759084280355543, importance_std: 0.00014279005982485582 },
    { feature: "distance_group", importance_mean: 9.386563233567309e-5, importance_std: 1.881726864227435e-5 },
    { feature: "is_weekend", importance_mean: 0, importance_std: 0 },
    { feature: "month", importance_mean: 0, importance_std: 0 },
  ],
};

export const GOVERNANCE_PAYLOAD: GovernancePayload = {
  principles: [
    {
      title: "Decision support, not autopilot",
      description:
        "FlightShield surfaces risk and recommended watchpoints. Controllers, station managers, and CX leads retain full authority over any action that affects crew, gates, aircraft, or passengers.",
    },
    {
      title: "Leakage-safe modelling",
      description:
        "The model consumes only scheduling-time features (carrier, origin, destination, scheduled times, distance, calendar). Any post-event signal is hard-blacklisted and the training pipeline raises before fitting if a leaky column is present.",
    },
    {
      title: "Calibrated for operational review",
      description:
        "Risk bands are tuned so High flights are rare enough that a human can review each one. We publish precision, recall, and ROC-AUC so controllers know what the model is (and isn't) catching.",
    },
  ],
  known_limitations: [
    "Single-month training window (January 2025), seasonality is not captured.",
    "Deployed scoring uses a TypeScript reproduction of the trained model's primary rate features, suitable for the live demo. The full HistGradientBoosting model lives in the backend and is the source of truth for offline evaluation.",
    "Live ingest covers ~12 major US hubs over a rolling 4 hour window via OpenSky; smaller airports and regional traffic outside that window are not on the queue.",
    "Permutation importance is global; individual explanations are baseline-ratio heuristics, not SHAP.",
    "Stratified random holdout, time-based validation requires multi-month data.",
  ],
  fairness_watchpoints: [
    {
      segment: "Regional carriers",
      risk: "Thin training volume can make risk estimates noisier for smaller carriers.",
      control: "Smoothed historical rates with prior, plus volume floors on dashboards.",
    },
    {
      segment: "Secondary or weather-exposed airports",
      risk: "Systemic exposure can be over-attributed to the carrier operating them.",
      control: "Carrier rate and airport rate are modelled as separate features so drivers are visible.",
    },
    {
      segment: "Red-eye and late evening blocks",
      risk: "Historically higher disruption rates may under-serve the associated passenger base.",
      control: "Surfaced explicitly in drilldowns as a driver so it is not hidden in the score.",
    },
  ],
  human_in_the_loop: [
    "Every High-risk flight is routed to an Ops Control Center coordinator queue.",
    "Recommendations are templates tied to the score band, never triggered automatically.",
    "Analysts log an acknowledgement and optional override rationale against each alert.",
    "Feedback is captured for monthly model review; no online auto-retraining.",
  ],
  governance_posture: [
    "Model card and metrics are published to every stakeholder with system access.",
    "Training data snapshot, feature list, and thresholds are versioned with each release.",
    "Incidents involving the model are reviewable against the specific model version in use.",
    "Fairness and drift review is on a monthly cadence until the system matures.",
  ],
};
