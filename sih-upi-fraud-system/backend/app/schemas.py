from pydantic import BaseModel, Field
from typing import List, Optional

class TransactionRequest(BaseModel):
    transaction_id: str = Field(..., example="TXN_100234")
    sender_upi: str = Field(..., example="rahul@okaxis")
    receiver_upi: str = Field(..., example="merchant@ybl")
    amount: float = Field(..., gt=0, example=45000.0)
    timestamp: str = Field(..., example="2026-07-22T03:15:00Z")
    device_id: str = Field(..., example="DEV_8829")
    is_new_device: bool = Field(default=False, example=True)

class TransactionResponse(BaseModel):
    transaction_id: str
    risk_score: float
    action: str  # Returns: ALLOW, STEP_UP_REVIEW, or BLOCK_TRANSACTION
    explanation: List[str]