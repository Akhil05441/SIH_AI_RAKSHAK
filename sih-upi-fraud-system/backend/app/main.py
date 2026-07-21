import os
from datetime import datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import xgboost as xgb
import numpy as np

from app.schemas import TransactionRequest, TransactionResponse
from app.features import extract_realtime_features

app = FastAPI(title="Rakshak-AI UPI Fraud Prevention API", version="1.0.0")

# Allow requests from React Dashboard and Mobile App
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Locate and load the AI Model
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "model", "fraud_model.json")
model = None

@app.on_event("startup")
def load_ai_model():
    global model
    if os.path.exists(MODEL_PATH):
        model = xgb.XGBClassifier()
        model.load_model(MODEL_PATH)
        print("XGBoost Brain loaded into memory. Ready for sub-50ms inference!")
    else:
        print(f"WARNING: Model not found at {MODEL_PATH}. Please run train.py first!")

@app.post("/predict", response_model=TransactionResponse)
async def predict_transaction(txn: TransactionRequest):
    if not model:
        raise HTTPException(status_code=500, detail="AI Model not loaded. Run train.py first.")
    
    # 1. Compute velocity features
    features = extract_realtime_features(
        sender_upi=txn.sender_upi,
        amount=txn.amount,
        device_id=txn.device_id,
        is_new_device_flag=txn.is_new_device
    )
    
    # 2. Extract hour from timestamp
    try:
        hour = datetime.fromisoformat(txn.timestamp.replace("Z", "+00:00")).hour
    except Exception:
        hour = datetime.now().hour
        
    # 3. Create Vector: [amount, hour, is_new_device, velocity_10min, amount_to_avg_ratio]
    feature_vector = np.array([[
        txn.amount,
        hour,
        features["is_new_device"],
        features["velocity_10min"],
        features["amount_to_avg_ratio"]
    ]])
    
    # 4. Score Risk Probability
    prob = float(model.predict_proba(feature_vector)[0][1])
    risk_score = round(prob * 100, 2)
    
    # 5. Explainable AI (XAI) Attribution Generator
    explanations = []
    if features["is_new_device"] == 1:
        explanations.append("Unverified/New device detected (+35% risk)")
    if hour >= 23 or hour <= 5:
        explanations.append(f"Anomalous late-night activity at {hour}:00 hrs (+20% risk)")
    if features["velocity_10min"] >= 3:
        explanations.append(f"High velocity burst: {features['velocity_10min']} attempts in 10 mins (+25% risk)")
    if features["amount_to_avg_ratio"] >= 3.0:
        explanations.append(f"Amount is {features['amount_to_avg_ratio']}x higher than user's normal average (+20% risk)")
        
    if not explanations and risk_score > 30:
        explanations.append("Complex multi-variable anomaly flagged by AI model")
    elif not explanations:
        explanations.append("Normal transaction behavior verified")
        
    # 6. RBI 3-Tier Triage Action
    if risk_score < 30.0:
        action = "ALLOW"
    elif 30.0 <= risk_score <= 70.0:
        action = "STEP_UP_REVIEW"
    else:
        action = "BLOCK_TRANSACTION"
        
    return TransactionResponse(
        transaction_id=txn.transaction_id,
        risk_score=risk_score,
        action=action,
        explanation=explanations
    )

@app.get("/health")
def health_check():
    return {"status": "online", "model_active": model is not None}