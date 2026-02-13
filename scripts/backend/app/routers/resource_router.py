"""
Resource router: CRUD for institutional resources.
Admin-only for modifications; all authenticated users can view.
"""

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db
from ..models import (
    ResourceCreate,
    ResourceUpdate,
    ResourceResponse,
    AllocationResponse,
    Role,
)
from ..services.auth_service import get_current_user, require_role
from ..websocket_manager import ws_manager

router = APIRouter(prefix="/api/resources", tags=["Resources"])


@router.get("/", response_model=list[ResourceResponse])
async def list_resources(user: dict = Depends(get_current_user)):
    """List all resources."""
    db = get_db()
    resources = await db.resources.find().to_list(None)
    for r in resources:
        r["_id"] = str(r["_id"])
    return [ResourceResponse(**r) for r in resources]


@router.get("/{resource_id}", response_model=ResourceResponse)
async def get_resource(
    resource_id: str,
    user: dict = Depends(get_current_user),
):
    """Get a single resource."""
    db = get_db()
    resource = await db.resources.find_one({"_id": ObjectId(resource_id)})
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found.")
    resource["_id"] = str(resource["_id"])
    return ResourceResponse(**resource)


@router.post("/", response_model=ResourceResponse)
async def create_resource(
    data: ResourceCreate,
    user: dict = Depends(require_role(Role.ADMIN_ITC)),
):
    """Create a new resource (Admin only)."""
    db = get_db()
    doc = data.model_dump()
    result = await db.resources.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    await ws_manager.broadcast("resource_created", {"name": doc["name"]})
    return ResourceResponse(**doc)


@router.patch("/{resource_id}", response_model=ResourceResponse)
async def update_resource(
    resource_id: str,
    data: ResourceUpdate,
    user: dict = Depends(require_role(Role.ADMIN_ITC)),
):
    """Update a resource (Admin only)."""
    db = get_db()
    updates = data.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update.")

    result = await db.resources.update_one(
        {"_id": ObjectId(resource_id)}, {"$set": updates}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Resource not found.")

    resource = await db.resources.find_one({"_id": ObjectId(resource_id)})
    resource["_id"] = str(resource["_id"])
    return ResourceResponse(**resource)


@router.delete("/{resource_id}")
async def delete_resource(
    resource_id: str,
    user: dict = Depends(require_role(Role.ADMIN_ITC)),
):
    """Delete a resource (Admin only)."""
    db = get_db()
    # Check for active allocations
    active_allocs = await db.allocations.count_documents(
        {"resource_id": resource_id}
    )
    if active_allocs > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete resource with {active_allocs} active allocation(s).",
        )

    result = await db.resources.delete_one({"_id": ObjectId(resource_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Resource not found.")

    await ws_manager.broadcast("resource_deleted", {"resource_id": resource_id})
    return {"detail": "Resource deleted."}


@router.post("/{resource_id}/toggle-maintenance", response_model=ResourceResponse)
async def toggle_maintenance(
    resource_id: str,
    user: dict = Depends(require_role(Role.ADMIN_ITC)),
):
    """Toggle resource active/maintenance status (Admin only)."""
    db = get_db()
    resource = await db.resources.find_one({"_id": ObjectId(resource_id)})
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found.")

    new_status = not resource.get("active_status", True)
    await db.resources.update_one(
        {"_id": ObjectId(resource_id)},
        {"$set": {"active_status": new_status}},
    )

    resource["active_status"] = new_status
    resource["_id"] = str(resource["_id"])

    await ws_manager.broadcast(
        "resource_maintenance" if not new_status else "resource_activated",
        {"name": resource["name"], "resource_id": resource_id},
    )

    # Log the action
    await db.audit_logs.insert_one({
        "event_id": "",
        "action": "RESOURCE_MAINTENANCE" if not new_status else "RESOURCE_ACTIVATED",
        "actor_id": str(user["_id"]),
        "actor_name": user["name"],
        "timestamp": __import__("datetime").datetime.utcnow(),
        "metadata": {"resource_name": resource["name"]},
    })

    return ResourceResponse(**resource)


@router.get("/{resource_id}/allocations", response_model=list[AllocationResponse])
async def get_resource_allocations(
    resource_id: str,
    user: dict = Depends(get_current_user),
):
    """Get all active allocations for a resource."""
    db = get_db()
    allocs = await db.allocations.find(
        {"resource_id": resource_id}
    ).to_list(None)
    for a in allocs:
        a["_id"] = str(a["_id"])
    return [AllocationResponse(**a) for a in allocs]
