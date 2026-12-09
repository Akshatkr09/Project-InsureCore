from fastapi.testclient import TestClient
from datetime import datetime, timezone, timedelta
from main import app

client = TestClient(app)

def test_health():
    assert client.get('/health').json()['status'] == 'ok'

def test_summary_and_processing_time():
    now = datetime.now(timezone.utc)
    response = client.post('/v1/claims/summary', json={'claims': [
        {'status': 'APPROVED', 'submitted_at': (now-timedelta(hours=10)).isoformat(), 'decided_at': now.isoformat(), 'requested_amount': 1000, 'approved_amount': 800},
        {'status': 'SUBMITTED', 'submitted_at': now.isoformat(), 'requested_amount': 300}
    ]})
    assert response.status_code == 200
    body = response.json()
    assert body['total_claims'] == 2
    assert body['by_status']['APPROVED'] == 1
    assert body['average_processing_hours'] == 10

def test_flags_anomalous_approval():
    now = datetime.now(timezone.utc)
    response = client.post('/v1/claims/summary', json={'claims': [
        {'status': 'APPROVED', 'submitted_at': now.isoformat(), 'requested_amount': 100, 'approved_amount': 120}
    ]})
    assert response.status_code == 200
    assert response.json()['anomaly_count'] == 1
    assert response.json()['anomalies'][0]['type'] == 'APPROVAL_EXCEEDS_REQUEST'

def test_invalid_negative_amount_rejected():
    now = datetime.now(timezone.utc)
    response = client.post('/v1/claims/summary', json={'claims': [
        {'status': 'SUBMITTED', 'submitted_at': now.isoformat(), 'requested_amount': -2}
    ]})
    assert response.status_code == 422

def test_empty_claim_set():
    response = client.post('/v1/claims/summary', json={'claims': []})
    assert response.status_code == 200
    assert response.json()['total_claims'] == 0
    assert response.json()['average_processing_hours'] is None
