"""Compatibility shim — aliases legacy ``src.*`` imports to the ``ml`` package.

The trained model bundle (``backend/artifacts/flightshield_model.joblib``) was
pickled when the package was called ``src``. Registering these aliases in
``sys.modules`` lets ``joblib.load`` find the classes under their original
dotted path without any retraining.
"""
import sys

from ml import data_loader, explain, features, predict, utils  # noqa: F401

sys.modules.setdefault("src.features", features)
sys.modules.setdefault("src.utils", utils)
sys.modules.setdefault("src.explain", explain)
sys.modules.setdefault("src.predict", predict)
sys.modules.setdefault("src.data_loader", data_loader)
