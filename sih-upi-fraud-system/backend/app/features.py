import time
from collections import defaultdict

# Lightweight in-memory store for hackathon demos
# Stores: { "user_upi": [(timestamp, amount), ...] }
USER_HISTORY = defaultdict(list)
USER_DEVICES = defaultdict(set)

def extract_realtime_features(sender_upi: str, amount: float, device_id: str, is_new_device_flag: bool):
    current_time = time.time()
    
    # 1. Clean history older than 10 minutes (600 seconds)
    USER_HISTORY[sender_upi] = [
        (ts, amt) for ts, amt in USER_HISTORY[sender_upi] 
        if current_time - ts <= 600
    ]
    
    # 2. Calculate velocity (number of attempts in last 10 mins)
    velocity_10min = len(USER_HISTORY[sender_upi]) + 1
    
    # 3. Calculate amount-to-average ratio
    all_amounts = [amt for _, amt in USER_HISTORY[sender_upi]]
    avg_amount = (sum(all_amounts) / len(all_amounts)) if all_amounts else amount
    amount_to_avg_ratio = amount / avg_amount if avg_amount > 0 else 1.0
    
    # 4. Determine if device is new for this user
    is_new = int(is_new_device_flag or (device_id not in USER_DEVICES[sender_upi] and len(USER_DEVICES[sender_upi]) > 0))
    
    # 5. Update user state
    USER_HISTORY[sender_upi].append((current_time, amount))
    USER_DEVICES[sender_upi].add(device_id)
    
    return {
        "velocity_10min": velocity_10min,
        "amount_to_avg_ratio": round(amount_to_avg_ratio, 2),
        "is_new_device": is_new
    }