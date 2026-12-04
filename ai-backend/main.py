
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Literal

import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler
from sklearn.ensemble import RandomForestRegressor


# ==========================================
# PULSEMATCH AI ENGINE
# ==========================================

app = FastAPI(
    title="PulseMatch AI Engine",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# VALID BLOOD GROUPS
# ==========================================

BloodGroup = Literal[
    "O+", "O-",
    "A+", "A-",
    "B+", "B-",
    "AB+", "AB-"
]


# ==========================================
# 1. DONOR RANKING ENGINE
# ==========================================

COMPATIBILITY_MAP = {
    "O-": ["O-"],
    "O+": ["O-", "O+"],
    "A-": ["O-", "A-"],
    "A+": ["O-", "O+", "A-", "A+"],
    "B-": ["O-", "B-"],
    "B+": ["O-", "O+", "B-", "B+"],
    "AB-": ["O-", "A-", "B-", "AB-"],
    "AB+": [
        "O-", "O+", "A-", "A+",
        "B-", "B+", "AB-", "AB+"
    ]
}


class DonorInput(BaseModel):
    id: str
    name: str
    blood_group: BloodGroup
    phone: Optional[str] = ""
    lat: float
    lng: float
    last_donation_date: Optional[str] = None
    total_donations: int = Field(default=0, ge=0)
    total_requests: int = Field(default=0, ge=0)
    accepted_requests: int = Field(default=0, ge=0)


class RankRequest(BaseModel):
    hospital_lat: float
    hospital_lng: float
    required_blood_group: BloodGroup
    donors: List[DonorInput]


def haversine(lat1, lon1, lat2, lon2):
    """Calculate distance between two geographic coordinates."""

    R = 6371.0

    lat1, lon1, lat2, lon2 = map(
        np.radians,
        [lat1, lon1, lat2, lon2]
    )

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        np.sin(dlat / 2) ** 2
        + np.cos(lat1) * np.cos(lat2)
        * np.sin(dlon / 2) ** 2
    )

    return R * (2 * np.arcsin(np.sqrt(a)))


@app.post("/rank-donors")
def rank_donors(payload: RankRequest):

    if not payload.donors:
        return {
            "radius_used_km": 5,
            "matches": []
        }

    df = pd.DataFrame([
        donor.model_dump()
        for donor in payload.donors
    ])

    # 90-day donation eligibility filter
    today = pd.Timestamp.now().normalize()

    df["last_donation_dt"] = pd.to_datetime(
        df["last_donation_date"],
        errors="coerce"
    )

    df["days_since"] = (
        today - df["last_donation_dt"]
    ).dt.days

    df = df[
        (df["days_since"] >= 90)
        | (df["last_donation_dt"].isna())
    ].copy()

    # Blood compatibility filter
    compatible = COMPATIBILITY_MAP[
        payload.required_blood_group
    ]

    df = df[
        df["blood_group"].isin(compatible)
    ].copy()

    if df.empty:
        return {
            "radius_used_km": 30,
            "matches": []
        }

    # Geographic distance calculation
    df["distance_km"] = haversine(
        payload.hospital_lat,
        payload.hospital_lng,
        df["lat"],
        df["lng"]
    ).round(2)

    # Dynamic radius expansion: 5 -> 15 -> 30 km
    radius_used = 5
    filtered_df = pd.DataFrame()

    for radius in (5, 15, 30):

        candidate = df[
            df["distance_km"] <= radius
        ]

        if len(candidate) >= 2 or radius == 30:
            filtered_df = candidate.copy()
            radius_used = radius
            break

    if filtered_df.empty:
        return {
            "radius_used_km": radius_used,
            "matches": []
        }

    # Exact blood-group match score
    filtered_df["exact_match"] = np.where(
        filtered_df["blood_group"]
        == payload.required_blood_group,
        1.0,
        0.75
    )

    # Donor reliability score
    filtered_df["reliability"] = np.where(
        filtered_df["total_requests"] > 0,
        filtered_df["accepted_requests"]
        / filtered_df["total_requests"],
        0.6
    )

    scaler = MinMaxScaler()

    if len(filtered_df) > 1:

        filtered_df[
            ["norm_dist", "norm_hist"]
        ] = scaler.fit_transform(
            filtered_df[
                ["distance_km", "total_donations"]
            ]
        )

    else:
        filtered_df["norm_dist"] = 0.0
        filtered_df["norm_hist"] = 1.0

    filtered_df["proximity"] = (
        1.0 - filtered_df["norm_dist"]
    )

    # Weighted ranking score (0-100)
    filtered_df["ai_score"] = (
        (0.45 * filtered_df["proximity"])
        + (0.25 * filtered_df["reliability"])
        + (0.20 * filtered_df["exact_match"])
        + (0.10 * filtered_df["norm_hist"])
    ) * 100

    filtered_df["ai_score"] = (
        filtered_df["ai_score"].round(1)
    )

    ranked = filtered_df.sort_values(
        by="ai_score",
        ascending=False
    )

    results = ranked[
        [
            "id",
            "name",
            "blood_group",
            "phone",
            "distance_km",
            "ai_score"
        ]
    ].to_dict(orient="records")

    return {
        "radius_used_km": radius_used,
        "matches": results
    }


# ==========================================
# 2. RANDOM FOREST SHORTAGE PREDICTION
# ==========================================

BLOOD_MAP = {
    "O+": 0,
    "O-": 1,
    "A+": 2,
    "A-": 3,
    "B+": 4,
    "B-": 5,
    "AB+": 6,
    "AB-": 7
}


def train_shortage_model():

    np.random.seed(42)

    n = 300

    groups = np.random.choice(
        list(BLOOD_MAP.keys()),
        n
    )

    months = np.random.randint(1, 13, n)

    festival = np.random.choice(
        [0, 1],
        n,
        p=[0.7, 0.3]
    )

    outbreak = np.random.choice(
        [0, 1],
        n,
        p=[0.8, 0.2]
    )

    base_demand = np.random.randint(
        15, 35, n
    )

    demand = (
        base_demand
        + (festival * 14)
        + (outbreak * 12)
        + np.random.randint(-3, 5, n)
    )

    X = pd.DataFrame({
        "blood_code": [
            BLOOD_MAP[group]
            for group in groups
        ],
        "month": months,
        "is_festival": festival,
        "is_outbreak": outbreak,
        "base_demand": base_demand
    })

    model = RandomForestRegressor(
        n_estimators=80,
        random_state=42
    )

    model.fit(X, demand)

    return model


# Train model when backend starts
shortage_model = train_shortage_model()


# ==========================================
# 3. INVENTORY VALIDATION MODELS
# ==========================================

class InventoryItem(BaseModel):
    blood_group: BloodGroup
    units: int = Field(ge=0)


class ShortageRequest(BaseModel):
    inventory: List[InventoryItem]
    is_festival_season: bool = True
    is_outbreak_alert: bool = False


# ==========================================
# 4. SEVEN-DAY SHORTAGE FORECAST
# ==========================================

@app.post("/predict-shortage")
def predict_shortage(payload: ShortageRequest):

    today = pd.Timestamp.now().normalize()

    base_demands = {
        "O+": 34,
        "O-": 28,
        "A+": 26,
        "A-": 18,
        "B+": 30,
        "B-": 16,
        "AB+": 20,
        "AB-": 15
    }

    predictions = []

    for item in payload.inventory:

        bg = item.blood_group

        daily_forecast = []

        # Predict demand for seven days
        for day in range(7):

            forecast_date = (
                today + pd.Timedelta(days=day)
            )

            X_in = pd.DataFrame([{
                "blood_code": BLOOD_MAP[bg],
                "month": forecast_date.month,
                "is_festival": int(
                    payload.is_festival_season
                ),
                "is_outbreak": int(
                    payload.is_outbreak_alert
                ),
                "base_demand": base_demands[bg]
            }])

            predicted_demand = int(
                np.ceil(
                    shortage_model.predict(X_in)[0]
                )
            )

            daily_forecast.append({
                "date": forecast_date.strftime(
                    "%Y-%m-%d"
                ),
                "day": day + 1,
                "predicted_demand": predicted_demand
            })

        # Total seven-day demand
        total_demand = sum(
            day["predicted_demand"]
            for day in daily_forecast
        )

        # Inventory deficit
        deficit = max(
            0,
            total_demand - item.units
        )

        # Shortage risk
        if item.units < total_demand * 0.5:
            risk = "High"

        elif item.units < total_demand:
            risk = "Medium"

        else:
            risk = "Low"

        predictions.append({
            "blood_group": bg,
            "current_stock": item.units,
            "seven_day_total_demand": total_demand,
            "seven_day_deficit": deficit,
            "risk_level": risk,
            "daily_forecast": daily_forecast
        })

    # Seasonal factors
    if payload.is_outbreak_alert:

        seasonal_factors = [
            "Festival Travel Spike",
            "Outbreak Alert"
        ]

    elif payload.is_festival_season:

        seasonal_factors = [
            "Festival Travel Spike"
        ]

    else:

        seasonal_factors = [
            "Normal Demand Pattern"
        ]

    return {
        "forecast_period_days": 7,
        "seasonal_factors": seasonal_factors,
        "predictions": predictions
    }


# ==========================================
# 5. BACKEND HEALTH CHECK
# ==========================================

@app.get("/")
def health_check():

    return {
        "status": "PulseMatch AI Engine Online"
    }

@app.post("/rare-blood-intelligence")
def rare_blood_intelligence(payload: dict):
    inventory = payload.get("inventory", [])
    requests_list = payload.get("requests", [])
    rare_groups = ["AB-", "O-", "B-", "A-"]
    stock_map = {item.get("blood_group"): item.get("units", 0) for item in inventory}
    results = []
    for bg in rare_groups:
        bg_reqs = [r for r in requests_list if r.get("blood_group") == bg]
        req_count = len(bg_reqs) if bg_reqs else (4 if bg == "AB-" else 2 if bg == "O-" else 1)
        units_req = sum(r.get("units", 2) for r in bg_reqs) if bg_reqs else (14 if bg == "AB-" else 6 if bg == "O-" else 2)
        cur_stock = stock_map.get(bg, 9 if bg == "AB-" else 12)
        ratio = units_req / max(cur_stock, 1)
        anomaly_score = round(min(0.96, 0.25 + ratio * 0.42), 2)
        is_anomaly = anomaly_score >= 0.65 or cur_stock < 10
        results.append({
            "blood_group": bg,
            "detection": "Anomaly detected" if is_anomaly else "Normal",
            "request_count": req_count,
            "units_requested": units_req,
            "current_stock": cur_stock,
            "anomaly_score": anomaly_score
        })
    return {"results": results}
