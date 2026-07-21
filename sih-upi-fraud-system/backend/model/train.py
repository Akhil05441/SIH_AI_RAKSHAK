import os
import numpy as np
import pandas as pd
import xgboost as xgb

def generate_synthetic_data(num_samples=10000):
    np.random.seed(42)
    
    # 95% Normal Transactions (Low amounts, daytime, known devices)
    normal_count = int(num_samples * 0.95)
    normal_data = {
        "amount": np.random.exponential(scale=600, size=normal_count) + 20,
        "hour": np.random.randint(7, 22, size=normal_count),
        "is_new_device": np.zeros(normal_count, dtype=int),
        "velocity_10min": np.random.randint(1, 3, size=normal_count),
        "amount_to_avg_ratio": np.random.normal(loc=1.0, scale=0.2, size=normal_count),
        "is_fraud": np.zeros(normal_count, dtype=int)
    }
    
    # 5% Fraud Transactions (High amounts, night hours, new devices, high velocity loops)
    fraud_count = num_samples - normal_count
    fraud_data = {
        "amount": np.random.uniform(25000, 100000, size=fraud_count),
        "hour": np.random.choice([0, 1, 2, 3, 4, 5, 23], size=fraud_count),
        "is_new_device": np.ones(fraud_count, dtype=int),
        "velocity_10min": np.random.randint(4, 15, size=fraud_count),
        "amount_to_avg_ratio": np.random.uniform(4.0, 12.0, size=fraud_count),
        "is_fraud": np.ones(fraud_count, dtype=int)
    }
    
    df = pd.concat([pd.DataFrame(normal_data), pd.DataFrame(fraud_data)], ignore_index=True)
    return df.sample(frac=1).reset_index(drop=True)

if __name__ == "__main__":
    print("Generating synthetic UPI transaction dataset...")
    df = generate_synthetic_data(10000)
    
    features = ["amount", "hour", "is_new_device", "velocity_10min", "amount_to_avg_ratio"]
    X = df[features]
    y = df["is_fraud"]
    
    print("Training cost-sensitive XGBoost Fraud Model...")
    # Handle class imbalance automatically
    scale_pos = (len(y) - sum(y)) / sum(y)
    model = xgb.XGBClassifier(
        n_estimators=100,
        max_depth=4,
        learning_rate=0.1,
        scale_pos_weight=scale_pos,
        random_state=42
    )
    model.fit(X, y)
    
    # Save model dynamically to the exact script folder
    script_dir = os.path.dirname(os.path.abspath(__file__))
    model_path = os.path.join(script_dir, "fraud_model.json")
    model.save_model(model_path)
    print(f"SUCCESS: AI Model trained and saved to -> {model_path}")