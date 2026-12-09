from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import Literal
from collections import Counter

app = FastAPI(title="InsureCore Claims Analytics", version="1.0.0", description="Read-only analytics over synthetic claim data; does not make underwriting decisions.")

class ClaimRow(BaseModel):
    status: Literal["SUBMITTED", "UNDER_REVIEW", "NEEDS_INFO", "APPROVED", "REJECTED", "APPEALED", "SETTLED"]
    submitted_at: datetime
    decided_at: datetime | None = None
    requested_amount: float = Field(ge=0, le=100_000_000)
    approved_amount: float | None = Field(default=None, ge=0, le=100_000_000)

class AnalyticsRequest(BaseModel):
    claims: list[ClaimRow] = Field(max_length=10000)

@app.get("/health")
def health():
    return {"status": "ok", "service": "insurecore-analytics", "timestamp": datetime.now(timezone.utc).isoformat()}

@app.post("/v1/claims/summary")
def claims_summary(payload: AnalyticsRequest):
    rows = payload.claims
    counts = Counter(row.status for row in rows)
    durations = [(row.decided_at - row.submitted_at).total_seconds() / 3600 for row in rows if row.decided_at and row.decided_at >= row.submitted_at]
    total_requested = sum(row.requested_amount for row in rows)
    total_approved = sum(row.approved_amount or 0 for row in rows)
    # Indicators are explanatory flags only. They do not affect automated decisions.
    anomalies = []
    for index, row in enumerate(rows):
        if row.approved_amount is not None and row.approved_amount > row.requested_amount:
            anomalies.append({"index": index, "type": "APPROVAL_EXCEEDS_REQUEST", "severity": "HIGH"})
        if row.decided_at and row.decided_at < row.submitted_at:
            anomalies.append({"index": index, "type": "DECISION_PRECEDES_SUBMISSION", "severity": "HIGH"})
    return {
        "total_claims": len(rows),
        "by_status": dict(counts),
        "average_processing_hours": round(sum(durations) / len(durations), 2) if durations else None,
        "requested_amount_total": round(total_requested, 2),
        "approved_amount_total": round(total_approved, 2),
        "anomaly_count": len(anomalies),
        "anomalies": anomalies[:100],
        "note": "Descriptive analytics only. No underwriting or claim decision is made by this service."
    }
