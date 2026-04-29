from typing import Optional

from fastapi import APIRouter

from ..services.aggregates import (
    carriers_directory,
    facets_payload,
    overview_payload,
)

router = APIRouter(prefix="/api", tags=["overview"])


@router.get("/overview")
def get_overview(carrier: Optional[str] = None):
    return overview_payload(carrier=carrier)


@router.get("/facets")
def get_facets():
    return facets_payload()


@router.get("/carriers")
def get_carriers():
    return {"carriers": carriers_directory()}
