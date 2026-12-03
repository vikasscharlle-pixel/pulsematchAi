from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, date
import math
import numpy as np
from sklearn.ensemble import RandomForestRegressor

app = FastAPI(title="PulseMatch AI Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

COMPATIBILITY_MAP = {
    "O-": ["O-"],
    "O+": ["O-", "O+"],
    "A-": ["O-", "A-"],
    "A+": ["O-", "O+", "A-", "A+"],
    "B-": ["O-", "B-"],
    "B+": ["O-", "O+", "B-", "B+"],
    "AB-": ["O-", "A-", "B-", "AB-"],
    "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
}

class DonorInput(BaseModel):
    id: str
    name: str
    blood_group: str
    phone: Optional[str] = None
    lat: Optional[float] = 12.9583
    lng: Optional[float] = 77.6484
    last_donation_date: Optional[str] = None
    total_donations: int = 0
    total_requests: int = 0
    accepted_requests: int = 0

class RankRequest(BaseModel):
    hospital_lat: float = 12.9583
    hospital_lng: float = 77.6484
    required_blood_group: str
    donors: List[DonorInput]

class InventoryItem(BaseModel):
    blood_group: str
    units: int

class ShortageRequest(BaseModel):
    inventory: List[InventoryItem]
    is_festival_season: bool = True
    is_outbreak_alert: bool = True

def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 2)

def is_donor_eligible(last_date_str: Optional[str]) -> bool:
    if not last_date_str:
        return True
    try:
        last_dt = datetime.strptime(last_date_str[:10], "%Y-%m-%d").date()
        return (date.today() - last_dt).days >= 90
    except Exception:
        return True

def train_shortage_model() -> RandomForestRegressor:
    rng = np.random.default_rng(42)
    X, y = [], []
    for _ in range(300):
        day = int(rng.integers(0, 7))
        festival = int(rng.integers(0, 2))
        outbreak = int(rng.integers(0, 2))
        rare = int(rng.integers(0, 2))
        weekend_spike = 3 if day >= 5 else 0
        demand = 5 + weekend_spike + festival * 4 + outbreak * 3 + rare * 2 + float(rng.normal(0, 1))
        X.append([day, festival, outbreak, rare])
        y.append(max(2.0, round(demand, 1)))
    model = RandomForestRegressor(n_estimators=50, random_state=42)
    model.fit(X, y)
    return model

shortage_model = train_shortage_model()

@app.get("/")
def health_check():
    return {"status": "PulseMatch AI Engine Online"}

@app.post("/rank-donors")
def rank_donors(payload: RankRequest):
    compatible = COMPATIBILITY_MAP.get(payload.required_blood_group, [payload.required_blood_group])
    candidates = []
    for d in payload.donors:
        if d.blood_group not in compatible or not is_donor_eligible(d.last_donation_date):
            continue
        d_lat = d.lat if d.lat is not None else payload.hospital_lat
        d_lng = d.lng if d.lng is not None else payload.hospital_lng
        dist = haversine_km(payload.hospital_lat, payload.hospital_lng, d_lat, d_lng)
        exact_bonus = 0.15 if d.blood_group == payload.required_blood_group else 0.05
        dist_score = max(0.0, 1.0 - (dist / 30.0)) * 0.55
        resp_rate = (d.accepted_requests / d.total_requests) if d.total_requests > 0 else 0.90
        reliability_score = min(1.0, resp_rate) * 0.20
        history_score = min(1.0, d.total_donations / 10.0) * 0.10
        score = round(min(0.99, dist_score + exact_bonus + reliability_score + history_score), 3)
        candidates.append({
            "id": d.id,
            "name": d.name,
            "phone": d.phone,
            "blood_group": d.blood_group,
            "distance_km": dist,
            "ai_score": score,
        })

    candidates.sort(key=lambda x: x["ai_score"], reverse=True)

    radius_used_km = 5
    matched = [c for c in candidates if c["distance_km"] <= 5]
    if len(matched) < 2:
        radius_used_km = 15
        matched = [c for c in candidates if c["distance_km"] <= 15]
    if len(matched) < 2:
        radius_used_km = 30
        matched = [c for c in candidates if c["distance_km"] <= 30]

    return {
        "radius_used_km": radius_used_km,
        "total_matched": len(matched),
        "matches": matched,
    }

@app.post("/predict-shortage")
def predict_shortage(payload: ShortageRequest):
    predictions = []
    for item in payload.inventory:
        rare_flag = 1 if "-" in item.blood_group else 0
        weekly_demand = 0.0
        for day_idx in range(7):
            pred = float(
                shortage_model.predict([[day_idx, int(payload.is_festival_season), int(payload.is_outbreak_alert), rare_flag]])[0]
            )
            weekly_demand += pred
        weekly_demand = round(weekly_demand, 1)
        projected_units = round(max(0.0, item.units - weekly_demand), 1)
        deficit = round(max(0.0, weekly_demand - item.units), 1)
        risk = "Critical" if projected_units <= 4 else ("Warning" if projected_units <= 10 else "Normal")
        predictions.append({
            "blood_group": item.blood_group,
            "current_units": item.units,
            "predicted_7d_demand": weekly_demand,
            "projected_units": projected_units,
            "shortage_units": deficit,
            "risk_level": risk,
        })
    return {"predictions": predictions}
