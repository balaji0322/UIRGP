#!/bin/bash
# ============================================================
# UIRGP Sample API Calls
# Run the backend first: uvicorn app.main:app --reload
# ============================================================

BASE="http://localhost:8000"

echo "=== Register a Coordinator ==="
curl -s -X POST "$BASE/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Coordinator",
    "email": "test@university.edu",
    "password": "password123",
    "role": "EVENT_COORDINATOR",
    "department": "Computer Science",
    "school": "School of Engineering"
  }' | python3 -m json.tool

echo ""
echo "=== Login ==="
TOKEN=$(curl -s -X POST "$BASE/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "raj@university.edu", "password": "password123"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['access_token'])")
echo "Token: $TOKEN"

echo ""
echo "=== Get Current User ==="
curl -s "$BASE/api/auth/me" \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool

echo ""
echo "=== List Resources ==="
curl -s "$BASE/api/resources" \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool

echo ""
echo "=== Create Event ==="
curl -s -X POST "$BASE/api/events/" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title": "Workshop on Cloud Computing",
    "description": "A workshop covering AWS, GCP, and Azure fundamentals.",
    "department": "Computer Science",
    "school": "School of Engineering",
    "start_time": "2026-03-15T09:00:00Z",
    "end_time": "2026-03-15T17:00:00Z",
    "participants": 100,
    "requested_resources": []
  }' | python3 -m json.tool

echo ""
echo "=== List My Events ==="
curl -s "$BASE/api/events/" \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool

echo ""
echo "=== Submit Event for Approval (replace EVENT_ID) ==="
# curl -s -X POST "$BASE/api/events/EVENT_ID/submit" \
#   -H "Authorization: Bearer $TOKEN" | python3 -m json.tool

echo ""
echo "=== Check Conflicts (replace EVENT_ID) ==="
# curl -s "$BASE/api/events/EVENT_ID/conflicts" \
#   -H "Authorization: Bearer $TOKEN" | python3 -m json.tool

echo ""
echo "=== Health Check ==="
curl -s "$BASE/api/health" | python3 -m json.tool

echo ""
echo "=== WebSocket Test ==="
echo "Connect with: wscat -c ws://localhost:8000/ws"
