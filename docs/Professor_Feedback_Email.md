# Email to Professors — FlightShield Feedback Request

**To:** Prof. Anand · Prof. McCoy
**From:** Group 3 (DataAnalysts1)
**Subject:** BUDT751 Final Project — FlightShield (Group 3), quick feedback ask

---

Dear Professors Anand and McCoy,

Quick check-in from Group 3 before presentation week.

**What we built — FlightShield.** A multi-tenant AI platform that scores every scheduled flight on its likelihood of being cancelled or 15+ min late, using only pre-departure signals. The OCC sees a ranked watchlist, a network risk dashboard, per-flight drilldowns with model drivers + recommendations, a model card, and a Responsible AI page. A tenant selector re-scopes the whole product to any U.S. carrier.

**Why it matters — in dollars.** On a ~5,000-flight/day hub carrier:
- *Missed disruption* ≈ **$30–50K each** (rebooking, hotels, crew repositioning, downstream cascade). Catching 5 extra/day → **~$73M/yr** in addressed exposure.
- *False alarm* ≈ **$25** of coordinator attention. Even 200/day → **~$1.8M/yr**.

That ~**100× asymmetry** is why we tune the High band for recall — the same logic from **Prof. Motwani's random-forest exercise**, where permutation importance and threshold choice are business levers, not modelling details. Our top drivers (route history, departure block, station volume, day-of-month) translate directly to where ops should invest.

**Holdout (Jan-2025 BTS, ~120k flights):** ROC-AUC **0.76** (disruption) · **0.96** (cancellation).

**Roadmap.** V1 trains on the BTS CSV. We are wiring a live API feed (BTS / Aviation Edge / OpenSky) — at which point the dashboard becomes the **FlightShield Terminal**: a continuously refreshed ops command surface, closer to a Bloomberg terminal than a daily report.

**Live:** https://flightshield.vercel.app
**Code:** https://github.com/sammy19981/flightshield

**Three asks:**
1. Is the business framing tight enough for the executive presentation?
2. Is the Responsible AI section at the depth you'd expect?
3. Anything to add or cut before May 17?

Thanks for any reactions you can share.

Best,
**[Your names]**
Group 3 — BUDT751 *Harnessing AI for Business* · Spring 2026
