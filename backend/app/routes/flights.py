from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from ..services.inference import get_flight_by_id, get_flights_page

router = APIRouter(prefix="/api", tags=["flights"])


@router.get("/flights")
def list_flights(
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    origin: Optional[str] = None,
    destination: Optional[str] = None,
    carrier: Optional[str] = None,
    band: Optional[str] = None,
    search: Optional[str] = None,
    min_risk: Optional[float] = Query(None, ge=0.0, le=1.0),
):
    return get_flights_page(
        limit=limit,
        offset=offset,
        origin=origin,
        destination=destination,
        carrier=carrier,
        band=band,
        search=search,
        min_risk=min_risk,
    )


@router.get("/flights/{flight_id}")
def get_flight(flight_id: str):
    record = get_flight_by_id(flight_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Flight not found")
    return record
