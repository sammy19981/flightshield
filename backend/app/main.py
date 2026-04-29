"""FastAPI entrypoint for FlightShield.

Launch with:  uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
"""
from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routes import flights, governance, model, network, overview

app = FastAPI(
    title="FlightShield API",
    description=(
        "Internal AI service that predicts disruption risk for AeroVista Airlines "
        "flights at the early same-day pre-departure review moment."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # demo prototype; tighten for real deployment
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "service": "flightshield"}


app.include_router(overview.router)
app.include_router(network.router)
app.include_router(flights.router)
app.include_router(model.router)
app.include_router(governance.router)
