# FlightShield · Executive Summary

**Live product:** https://flightshield.vercel.app
**Source:** https://github.com/sammy19981/flightshield
**Group 3 · DataAnalysts1 · BUDT751 Spring 2026**

## What this is

**FlightShield is a multi-tenant AI disruption-intelligence platform for airline Operations Control Centers, deployed and live.** It scores every airborne U.S. flight on its likelihood of being cancelled or arriving 15+ minutes late, using only signals known before the aircraft pushes back, and presents the result through eight purpose-built dashboards (Executive Overview, a live FlightShield Terminal, Network Risk, Flight Monitor, per-flight Drilldown, Routes & Airports, Model Performance, Responsible AI). A tenant selector in the navigation re-scopes every KPI, dashboard, and queue to a single carrier in place, so the same product is sellable to American, Delta, United, Southwest, Alaska, JetBlue, Spirit, Frontier, Hawaiian, or Allegiant without leaking another tenant's data. The demo runs against AeroVista, a fictional hub-and-spoke carrier framing.

## Why it matters

Irregular operations are the largest driver of NPS loss and DOT complaints at hub carriers. By the time a controller learns about a disruption today, the cheap window for proactive action has already closed. FlightShield gives controllers that pre-push minute back. The economics are asymmetric: a missed disruption costs the airline ~$30,000-$50,000 all-in (rebooking, hotels, crew repositioning, downstream cascade), while a false alarm costs ~$25 of coordinator attention. On a hub carrier flying 5,000 flights a day, catching even five extra missed disruptions per day translates to roughly **$73 million per year** in addressed exposure, against ~$1.8 million per year in false-alarm cost. That ~100× asymmetry is exactly why we tune the High band for recall with a precision floor.

## How it works (live deployment)

| Layer | What's running |
|---|---|
| **Offline (training)** | scikit-learn `HistGradientBoostingClassifier` trained on the U.S. DOT BTS *T_ONTIME_MARKETING* dataset for January 2025 (~600,000 flights, stratified 80/20 holdout). Strict leakage controls: every post-event column is hard-blacklisted; the pipeline raises if any leaky column ever ends up in the feature set. |
| **Runtime (live)** | The deployed Next.js 14 app on Vercel pulls live U.S. airborne aircraft from the **OpenSky Network public API** every 90 seconds, scores each flight client-side using exported model parameters (encoder rates), and surfaces the result. No CSV at runtime. |
| **Resilience** | When OpenSky rate-limits the deploy IP, FlightShield falls back to a deterministic synthetic pool of ~750 flights generated from the encoder. The dashboards never collapse to zero; the LiveStatusBar that runs on every page flips between green LIVE and amber CACHED so the user always knows the freshness state. |

## Headline numbers (offline holdout)

- **ROC-AUC 0.760** for the disruption model on a 119,803-flight holdout
- **ROC-AUC 0.958** for the cancellation sub-model
- **71.6% precision** at the default 0.5 threshold (recall 23.7%)
- **10 carriers · 47 airports · ~750 flights** scored at any given moment in the live deployment
- Top features by permutation importance: route history, day of month, day of week, origin cancellation history, departure hour

## Strategic positioning

FlightShield is sold as a **standalone control-tower product any U.S. carrier can stand up for its own OCC**, not as a marketplace or third-party data product. The multi-tenant carrier selector is the commercial wedge: the same product reads as American's view, Delta's view, or AeroVista's network view in two clicks, with per-tenant scope enforced everywhere. The Responsible AI surface, with its "Decision support, not autopilot" deployment posture, is positioned as a procurement signal, not a footnote.

## Honest caveats (visible to anyone using the live demo)

The product self-discloses its limits. The model is trained on a single month (January 2025) so seasonality is not yet captured. Live ingest covers the OpenSky CONUS bounding box; aircraft outside it are not scored. Per-flight explanations are baseline-ratio heuristics, not SHAP. Live-weather and ATC flow features are queued for V2. None of this is hidden; it is explicit on the `/governance` page and in the Model Performance card.

---

*Written for the BUDT751 final submission. The live product backing this summary is at https://flightshield.vercel.app and updates every 90 seconds.*
