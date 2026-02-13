"""
Allocation Service - the core conflict detection engine.

Implements time-based conflict detection with overlapping window analysis,
atomic allocation via MongoDB transactions, and resource deallocation.
"""

from datetime import datetime

from bson import ObjectId

from ..database import get_db, get_client
from ..models import ConflictDetail, ConflictingEvent, ConflictResponse


async def check_conflicts(event: dict) -> ConflictResponse:
    """
    For each requested resource in the event, find overlapping allocations
    and verify that (existing_total + requested_quantity) <= total_capacity.

    Returns a ConflictResponse indicating CLEAR or CONFLICT with details.
    """
    db = get_db()
    conflicts: list[ConflictDetail] = []

    start = event["start_time"]
    end = event["end_time"]
    event_id = str(event.get("_id", ""))

    for rr in event.get("requested_resources", []):
        resource_id = rr["resource_id"]
        requested_qty = rr["requested_quantity"]

        # Fetch the resource
        resource = await db.resources.find_one({"_id": ObjectId(resource_id)})
        if not resource:
            conflicts.append(
                ConflictDetail(
                    resource_id=resource_id,
                    resource_name="Unknown Resource",
                    requested=requested_qty,
                    available=0,
                    conflicting_events=[],
                )
            )
            continue

        if not resource.get("active_status", True):
            conflicts.append(
                ConflictDetail(
                    resource_id=resource_id,
                    resource_name=resource["name"],
                    requested=requested_qty,
                    available=0,
                    conflicting_events=[],
                )
            )
            continue

        # Find overlapping allocations (exclude this event's own allocations)
        overlap_filter = {
            "resource_id": resource_id,
            "start_time": {"$lt": end},
            "end_time": {"$gt": start},
        }
        if event_id:
            overlap_filter["event_id"] = {"$ne": event_id}

        overlapping = await db.allocations.find(overlap_filter).to_list(None)

        used_capacity = sum(a["allocated_quantity"] for a in overlapping)
        available = resource["total_capacity"] - used_capacity

        if requested_qty > available:
            # Gather conflicting event details
            conflicting_events = []
            for alloc in overlapping:
                evt = await db.events.find_one(
                    {"_id": ObjectId(alloc["event_id"])}
                )
                conflicting_events.append(
                    ConflictingEvent(
                        event_id=alloc["event_id"],
                        event_title=evt["title"] if evt else "Unknown",
                        start_time=alloc["start_time"],
                        end_time=alloc["end_time"],
                        allocated_quantity=alloc["allocated_quantity"],
                    )
                )

            conflicts.append(
                ConflictDetail(
                    resource_id=resource_id,
                    resource_name=resource["name"],
                    requested=requested_qty,
                    available=max(0, available),
                    conflicting_events=conflicting_events,
                )
            )

    if conflicts:
        return ConflictResponse(status="CONFLICT", conflicts=conflicts)
    return ConflictResponse(status="CLEAR", conflicts=[])


async def allocate_resources(event: dict) -> bool:
    """
    Atomically allocate all requested resources for an event
    using a MongoDB transaction session.

    Returns True on success, raises on failure.
    """
    db = get_db()
    client = get_client()

    allocations = []
    for rr in event.get("requested_resources", []):
        allocations.append({
            "event_id": str(event["_id"]),
            "resource_id": rr["resource_id"],
            "start_time": event["start_time"],
            "end_time": event["end_time"],
            "allocated_quantity": rr["requested_quantity"],
        })

    if not allocations:
        return True

    # Use a transaction for atomic commit
    async with await client.start_session() as session:
        async with session.start_transaction():
            await db.allocations.insert_many(allocations, session=session)

    return True


async def deallocate_resources(event_id: str) -> int:
    """
    Remove all allocations for a given event.
    Returns the count of deleted allocation documents.
    """
    db = get_db()
    result = await db.allocations.delete_many({"event_id": event_id})
    return result.deleted_count
