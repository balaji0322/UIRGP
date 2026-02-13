"""
Event Service: business logic for event CRUD and state machine transitions.
Enforces strict state transition validation and approval role checks.
"""

from datetime import datetime, timezone

from bson import ObjectId
from fastapi import HTTPException, status

from ..database import get_db
from ..models import (
    EventCreate,
    EventState,
    EventUpdate,
    Role,
    VALID_TRANSITIONS,
    APPROVAL_ROLE_MAP,
)
from . import allocation_service


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _validate_transition(current: EventState, target: EventState) -> None:
    """Raise 400 if the transition is not allowed."""
    allowed = VALID_TRANSITIONS.get(current, [])
    if target not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid state transition: {current.value} -> {target.value}. "
            f"Allowed transitions: {[s.value for s in allowed]}",
        )


async def _log_audit(
    event_id: str,
    action: str,
    actor_id: str,
    actor_name: str,
    metadata: dict | None = None,
) -> None:
    """Insert an audit log entry."""
    db = get_db()
    await db.audit_logs.insert_one({
        "event_id": event_id,
        "action": action,
        "actor_id": actor_id,
        "actor_name": actor_name,
        "timestamp": _now(),
        "metadata": metadata or {},
    })


async def create_event(data: EventCreate, user: dict) -> dict:
    """Create a new event in DRAFT state."""
    db = get_db()
    doc = {
        "title": data.title,
        "description": data.description,
        "coordinator_id": str(user["_id"]),
        "department": data.department,
        "school": data.school,
        "start_time": data.start_time,
        "end_time": data.end_time,
        "participants": data.participants,
        "requested_resources": [rr.model_dump() for rr in data.requested_resources],
        "state": EventState.DRAFT.value,
        "rejection_reason": None,
        "approval_history": [],
        "created_at": _now(),
        "updated_at": _now(),
    }
    result = await db.events.insert_one(doc)
    doc["_id"] = str(result.inserted_id)

    await _log_audit(doc["_id"], "EVENT_CREATED", str(user["_id"]), user["name"])
    return doc


async def get_event(event_id: str) -> dict:
    """Fetch a single event by ID."""
    db = get_db()
    event = await db.events.find_one({"_id": ObjectId(event_id)})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found.")
    event["_id"] = str(event["_id"])
    return event


async def update_event(event_id: str, data: EventUpdate, user: dict) -> dict:
    """Update a DRAFT event's mutable fields."""
    event = await get_event(event_id)
    if event["state"] != EventState.DRAFT.value:
        raise HTTPException(
            status_code=400,
            detail="Can only edit events in DRAFT state.",
        )
    if event["coordinator_id"] != str(user["_id"]):
        raise HTTPException(status_code=403, detail="Not your event.")

    updates = data.model_dump(exclude_unset=True)
    if "requested_resources" in updates and updates["requested_resources"]:
        updates["requested_resources"] = [
            rr.model_dump() if hasattr(rr, "model_dump") else rr
            for rr in updates["requested_resources"]
        ]
    updates["updated_at"] = _now()

    db = get_db()
    await db.events.update_one({"_id": ObjectId(event_id)}, {"$set": updates})
    return await get_event(event_id)


async def submit_for_approval(event_id: str, user: dict) -> dict:
    """Move event from DRAFT -> HOD_PENDING."""
    event = await get_event(event_id)
    _validate_transition(EventState(event["state"]), EventState.HOD_PENDING)

    if event["coordinator_id"] != str(user["_id"]):
        raise HTTPException(status_code=403, detail="Not your event.")

    db = get_db()
    await db.events.update_one(
        {"_id": ObjectId(event_id)},
        {"$set": {"state": EventState.HOD_PENDING.value, "updated_at": _now()}},
    )

    await _log_audit(
        event_id, "SUBMITTED_FOR_APPROVAL", str(user["_id"]), user["name"],
        {"from_state": event["state"], "to_state": EventState.HOD_PENDING.value},
    )
    return await get_event(event_id)


async def approve_event(event_id: str, user: dict, reason: str | None = None) -> dict:
    """
    Approve an event at the current approval stage.
    For final (HEAD) approval, runs conflict detection and allocates resources.
    """
    event = await get_event(event_id)
    current_state = EventState(event["state"])

    expected_role = APPROVAL_ROLE_MAP.get(current_state)
    if not expected_role or user["role"] != expected_role.value:
        raise HTTPException(
            status_code=403,
            detail=f"Role {user['role']} cannot approve events in state {current_state.value}.",
        )

    # Determine next state
    state_map = {
        EventState.HOD_PENDING: EventState.DEAN_PENDING,
        EventState.DEAN_PENDING: EventState.HEAD_PENDING,
        EventState.HEAD_PENDING: EventState.APPROVED,
    }
    next_state = state_map.get(current_state)
    if not next_state:
        raise HTTPException(status_code=400, detail="Cannot approve from this state.")

    _validate_transition(current_state, next_state)

    # For final approval, check conflicts first
    if next_state == EventState.APPROVED:
        conflict_result = await allocation_service.check_conflicts(event)
        if conflict_result.status == "CONFLICT":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "message": "Resource conflicts detected. Cannot approve.",
                    "conflicts": [c.model_dump() for c in conflict_result.conflicts],
                },
            )
        # Allocate resources atomically
        await allocation_service.allocate_resources(event)

    # Record approval
    approval_record = {
        "role": user["role"],
        "approver_id": str(user["_id"]),
        "approver_name": user["name"],
        "action": "APPROVED",
        "reason": reason,
        "timestamp": _now().isoformat(),
    }

    db = get_db()
    await db.events.update_one(
        {"_id": ObjectId(event_id)},
        {
            "$set": {"state": next_state.value, "updated_at": _now()},
            "$push": {"approval_history": approval_record},
        },
    )

    await _log_audit(
        event_id, f"{user['role']}_APPROVED", str(user["_id"]), user["name"],
        {"from_state": current_state.value, "to_state": next_state.value},
    )
    return await get_event(event_id)


async def reject_event(event_id: str, user: dict, reason: str) -> dict:
    """Reject an event at the current approval stage."""
    event = await get_event(event_id)
    current_state = EventState(event["state"])

    expected_role = APPROVAL_ROLE_MAP.get(current_state)
    if not expected_role or user["role"] != expected_role.value:
        raise HTTPException(
            status_code=403,
            detail=f"Role {user['role']} cannot reject events in state {current_state.value}.",
        )

    _validate_transition(current_state, EventState.REJECTED)

    approval_record = {
        "role": user["role"],
        "approver_id": str(user["_id"]),
        "approver_name": user["name"],
        "action": "REJECTED",
        "reason": reason,
        "timestamp": _now().isoformat(),
    }

    db = get_db()
    await db.events.update_one(
        {"_id": ObjectId(event_id)},
        {
            "$set": {
                "state": EventState.REJECTED.value,
                "rejection_reason": reason,
                "updated_at": _now(),
            },
            "$push": {"approval_history": approval_record},
        },
    )

    await _log_audit(
        event_id, f"{user['role']}_REJECTED", str(user["_id"]), user["name"],
        {"reason": reason, "from_state": current_state.value},
    )
    return await get_event(event_id)


async def start_event(event_id: str, user: dict) -> dict:
    """Move event from APPROVED -> RUNNING."""
    event = await get_event(event_id)
    _validate_transition(EventState(event["state"]), EventState.RUNNING)

    db = get_db()
    await db.events.update_one(
        {"_id": ObjectId(event_id)},
        {"$set": {"state": EventState.RUNNING.value, "updated_at": _now()}},
    )
    await _log_audit(event_id, "EVENT_STARTED", str(user["_id"]), user["name"])
    return await get_event(event_id)


async def complete_event(event_id: str, user: dict) -> dict:
    """
    Move event from RUNNING -> COMPLETED.
    Deallocates all resources and logs the deallocation.
    """
    event = await get_event(event_id)
    _validate_transition(EventState(event["state"]), EventState.COMPLETED)

    # Deallocate resources
    deleted = await allocation_service.deallocate_resources(event_id)

    db = get_db()
    await db.events.update_one(
        {"_id": ObjectId(event_id)},
        {"$set": {"state": EventState.COMPLETED.value, "updated_at": _now()}},
    )

    await _log_audit(event_id, "EVENT_COMPLETED", str(user["_id"]), user["name"])
    await _log_audit(
        event_id, "RESOURCES_DEALLOCATED", "system", "System",
        {"deallocated_count": str(deleted)},
    )
    return await get_event(event_id)


async def close_event(event_id: str, user: dict) -> dict:
    """Move event from COMPLETED -> CLOSED."""
    event = await get_event(event_id)
    _validate_transition(EventState(event["state"]), EventState.CLOSED)

    db = get_db()
    await db.events.update_one(
        {"_id": ObjectId(event_id)},
        {"$set": {"state": EventState.CLOSED.value, "updated_at": _now()}},
    )
    await _log_audit(event_id, "EVENT_CLOSED", str(user["_id"]), user["name"])
    return await get_event(event_id)


async def resubmit_event(event_id: str, user: dict) -> dict:
    """Move rejected event back to DRAFT for editing."""
    event = await get_event(event_id)
    _validate_transition(EventState(event["state"]), EventState.DRAFT)

    if event["coordinator_id"] != str(user["_id"]):
        raise HTTPException(status_code=403, detail="Not your event.")

    db = get_db()
    await db.events.update_one(
        {"_id": ObjectId(event_id)},
        {
            "$set": {
                "state": EventState.DRAFT.value,
                "rejection_reason": None,
                "approval_history": [],
                "updated_at": _now(),
            },
        },
    )
    await _log_audit(event_id, "EVENT_RESUBMITTED", str(user["_id"]), user["name"])
    return await get_event(event_id)


async def list_events(
    user: dict,
    state: EventState | None = None,
) -> list[dict]:
    """
    List events based on user role and optional state filter.
    Enforces role-based visibility rules.
    """
    db = get_db()
    query: dict = {}

    role = user["role"]
    if role == Role.EVENT_COORDINATOR.value:
        query["coordinator_id"] = str(user["_id"])
    elif role == Role.HOD.value:
        query["department"] = user["department"]
    elif role == Role.DEAN.value:
        query["school"] = user["school"]
    # INSTITUTIONAL_HEAD and ADMIN_ITC see all

    if state:
        query["state"] = state.value

    cursor = db.events.find(query).sort("updated_at", -1)
    events = await cursor.to_list(length=500)
    for e in events:
        e["_id"] = str(e["_id"])
    return events
