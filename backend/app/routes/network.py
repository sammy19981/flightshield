from typing import Optional

from fastapi import APIRouter

from ..services.aggregates import network_payload, routes_payload

router = APIRouter(prefix="/api", tags=["network"])


@router.get("/network")
def get_network(carrier: Optional[str] = None):
    return network_payload(carrier=carrier)


@router.get("/routes")
def get_routes(top_k: int = 50, carrier: Optional[str] = None):
    return routes_payload(top_k=top_k, carrier=carrier)
