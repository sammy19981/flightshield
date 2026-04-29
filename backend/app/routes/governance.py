from fastapi import APIRouter

router = APIRouter(prefix="/api", tags=["governance"])


@router.get("/governance")
def get_governance_card():
    """Static governance card — kept server-side so the frontend has a single source."""
    return {
        "principles": [
            {
                "title": "Decision support, not autopilot",
                "description": (
                    "FlightShield surfaces risk and recommended watchpoints. Controllers, "
                    "station managers, and CX leads retain full authority over any action "
                    "that affects crew, gates, aircraft, or passengers."
                ),
            },
            {
                "title": "Leakage-safe modelling",
                "description": (
                    "The model consumes only scheduling-time features (carrier, origin, "
                    "destination, scheduled times, distance, calendar). Any post-event "
                    "signal is hard-blacklisted and the training pipeline raises before "
                    "fitting if a leaky column is present."
                ),
            },
            {
                "title": "Calibrated for operational review",
                "description": (
                    "Risk bands are tuned so High flights are rare enough that a human "
                    "can review each one. We publish precision, recall, and ROC-AUC so "
                    "controllers know what the model is (and isn't) catching."
                ),
            },
        ],
        "known_limitations": [
            "Single-month training window (January 2025) — seasonality is not captured.",
            "No live weather, NOTAM, ATC flow, or crew/aircraft signals in V1.",
            "Small-carrier and low-volume segments are suppressed in dashboards (<40 flights).",
            "Permutation importance is global; individual explanations are baseline-ratio heuristics, not SHAP.",
            "Stratified random holdout — time-based validation requires multi-month data.",
        ],
        "fairness_watchpoints": [
            {
                "segment": "Regional carriers",
                "risk": "Thin training volume can make risk estimates noisier for smaller carriers.",
                "control": "Smoothed historical rates with prior, plus a 40-flight visibility floor on dashboards.",
            },
            {
                "segment": "Secondary / weather-exposed airports",
                "risk": "Systemic exposure can be over-attributed to the carrier operating them.",
                "control": "Carrier rate and airport rate are modelled as separate features so drivers are visible.",
            },
            {
                "segment": "Red-eye and late evening blocks",
                "risk": "Historically higher disruption rates may under-serve the associated passenger base.",
                "control": "Surfaced explicitly in drilldowns as a driver so it isn't hidden in the score.",
            },
        ],
        "human_in_the_loop": [
            "Every High-risk flight is routed to an Ops Control Center coordinator queue.",
            "Recommendations are templates tied to the score band — never triggered automatically.",
            "Analysts log an acknowledgement + optional override rationale against each alert.",
            "Feedback is captured for monthly model review; no online auto-retraining.",
        ],
        "governance_posture": [
            "Model card and metrics are published to every stakeholder with system access.",
            "Training data snapshot, feature list, and thresholds are versioned with each release.",
            "Incidents involving the model are reviewable against the specific model version in use.",
            "Fairness + drift review is on a monthly cadence until the system matures.",
        ],
    }
