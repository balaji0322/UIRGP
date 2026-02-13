"""
Audit log router: read-only access to system audit trail.
"""

from fastapi import APIRouter, Depends, Query
from typing import Optional

from ..database import get_db
from ..models import AuditLogResponse, Role
from ..services.auth_service import get_current_user

router = APIRouter(prefix="/api/audit", tags=["Audit Logs"])


@router.get("/", response_model=list[AuditLogResponse])
async def list_audit_logs(
    event_id: Optional[str] = Query(None),
    limit: int = Query(100, le=500),
    user: dict = Depends(get_current_user),
):
    """
    List audit logs. Optionally filter by event_id.
    Admin and Institutional Head get full access.
    HOD/Dean see only their department/school events.
    Coordinators see only their own events.
    """
    db = get_db()
    query: dict = {}

    if event_id:
        query["event_id"] = event_id
    else:
        # Apply role-based filtering
        role = user["role"]
        if role == Role.EVENT_COORDINATOR.value:
            # Get coordinator's event IDs first
            events = await db.events.find(
                {"coordinator_id": str(user["_id"])},
                {"_id": 1},
            ).to_list(None)
            event_ids = [str(e["_id"]) for e in events]
            query["event_id"] = {"$in": event_ids}
        elif role == Role.HOD.value:
            events = await db.events.find(
                {"department": user["department"]},
                {"_id": 1},
            ).to_list(None)
            event_ids = [str(e["_id"]) for e in events]
            query["event_id"] = {"$in": event_ids}
        elif role == Role.DEAN.value:
            events = await db.events.find(
                {"school": user["school"]},
                {"_id": 1},
            ).to_list(None)
            event_ids = [str(e["_id"]) for e in events]
            query["event_id"] = {"$in": event_ids}
        # INSTITUTIONAL_HEAD and ADMIN_ITC see all

    cursor = db.audit_logs.find(query).sort("timestamp", -1).limit(limit)
    logs = await cursor.to_list(length=limit)
    for log in logs:
        log["_id"] = str(log["_id"])
    return [AuditLogResponse(**log) for log in logs]
