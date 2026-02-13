"""
Event router: CRUD, state transitions, approval/rejection endpoints.
All endpoints enforce role-based access via dependency injection.
"""

from fastapi import APIRouter, Depends, Query
from typing import Optional

from ..models import (
    EventCreate,
    EventUpdate,
    EventResponse,
    EventState,
    ApprovalAction,
    ConflictResponse,
    Role,
)
from ..services import event_service, allocation_service
from ..services.auth_service import get_current_user, require_role
from ..websocket_manager import ws_manager

router = APIRouter(prefix="/api/events", tags=["Events"])


@router.post("/", response_model=EventResponse)
async def create_event(
    data: EventCreate,
    user: dict = Depends(require_role(Role.EVENT_COORDINATOR)),
):
    """Create a new event (Coordinator only)."""
    event = await event_service.create_event(data, user)
    await ws_manager.broadcast("event_created", {"event_id": event["_id"], "title": event["title"]})
    return EventResponse(**event)


@router.get("/", response_model=list[EventResponse])
async def list_events(
    state: Optional[EventState] = Query(None),
    user: dict = Depends(get_current_user),
):
    """List events based on user role and optional state filter."""
    events = await event_service.list_events(user, state)
    return [EventResponse(**e) for e in events]


@router.get("/{event_id}", response_model=EventResponse)
async def get_event(
    event_id: str,
    user: dict = Depends(get_current_user),
):
    """Get a single event by ID."""
    event = await event_service.get_event(event_id)
    return EventResponse(**event)


@router.patch("/{event_id}", response_model=EventResponse)
async def update_event(
    event_id: str,
    data: EventUpdate,
    user: dict = Depends(require_role(Role.EVENT_COORDINATOR)),
):
    """Update a DRAFT event (Coordinator only)."""
    event = await event_service.update_event(event_id, data, user)
    return EventResponse(**event)


@router.post("/{event_id}/submit", response_model=EventResponse)
async def submit_for_approval(
    event_id: str,
    user: dict = Depends(require_role(Role.EVENT_COORDINATOR)),
):
    """Submit a DRAFT event for HOD approval."""
    event = await event_service.submit_for_approval(event_id, user)
    await ws_manager.broadcast("event_submitted", {"event_id": event_id, "state": event["state"]})
    return EventResponse(**event)


@router.post("/{event_id}/approve", response_model=EventResponse)
async def approve_event(
    event_id: str,
    body: ApprovalAction,
    user: dict = Depends(require_role(Role.HOD, Role.DEAN, Role.INSTITUTIONAL_HEAD)),
):
    """Approve an event at the current approval stage."""
    event = await event_service.approve_event(event_id, user, body.reason)
    await ws_manager.broadcast("event_approved", {
        "event_id": event_id,
        "state": event["state"],
        "approver": user["name"],
    })
    return EventResponse(**event)


@router.post("/{event_id}/reject", response_model=EventResponse)
async def reject_event(
    event_id: str,
    body: ApprovalAction,
    user: dict = Depends(require_role(Role.HOD, Role.DEAN, Role.INSTITUTIONAL_HEAD)),
):
    """Reject an event at the current approval stage."""
    if not body.reason:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Rejection reason is required.")
    event = await event_service.reject_event(event_id, user, body.reason)
    await ws_manager.broadcast("event_rejected", {
        "event_id": event_id,
        "reason": body.reason,
    })
    return EventResponse(**event)


@router.post("/{event_id}/start", response_model=EventResponse)
async def start_event(
    event_id: str,
    user: dict = Depends(require_role(Role.EVENT_COORDINATOR)),
):
    """Start an approved event."""
    event = await event_service.start_event(event_id, user)
    await ws_manager.broadcast("event_started", {"event_id": event_id})
    return EventResponse(**event)


@router.post("/{event_id}/complete", response_model=EventResponse)
async def complete_event(
    event_id: str,
    user: dict = Depends(require_role(Role.EVENT_COORDINATOR)),
):
    """Complete a running event. Deallocates resources."""
    event = await event_service.complete_event(event_id, user)
    await ws_manager.broadcast("event_completed", {
        "event_id": event_id,
        "resources_released": True,
    })
    return EventResponse(**event)


@router.post("/{event_id}/close", response_model=EventResponse)
async def close_event(
    event_id: str,
    user: dict = Depends(get_current_user),
):
    """Close a completed event."""
    event = await event_service.close_event(event_id, user)
    return EventResponse(**event)


@router.post("/{event_id}/resubmit", response_model=EventResponse)
async def resubmit_event(
    event_id: str,
    user: dict = Depends(require_role(Role.EVENT_COORDINATOR)),
):
    """Resubmit a rejected event back to DRAFT."""
    event = await event_service.resubmit_event(event_id, user)
    return EventResponse(**event)


@router.get("/{event_id}/conflicts", response_model=ConflictResponse)
async def check_conflicts(
    event_id: str,
    user: dict = Depends(get_current_user),
):
    """Check resource conflicts for an event (dry-run)."""
    event = await event_service.get_event(event_id)
    result = await allocation_service.check_conflicts(event)
    return result
