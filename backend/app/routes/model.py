from fastapi import APIRouter

from ..services.inference import load_feature_importance, load_metrics

router = APIRouter(prefix="/api", tags=["model"])


@router.get("/model")
def get_model_card():
    metrics = load_metrics()
    importance = load_feature_importance()
    return {"metrics": metrics, "feature_importance": importance}
