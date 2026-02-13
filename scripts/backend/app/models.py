"""
Pydantic models for request/response validation.
These mirror the MongoDB collection schemas exactly.
"""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field, EmailStr


# ============================================================
# Enums
# ============================================================

class Role(str, Enum):
    EVENT_COORDINATOR = "EVENT_COORDINATOR"
    HOD = "HOD"
    DEAN = "DEAN"
    INSTITUTIONAL_HEAD = "INSTITUTIONAL_HEAD"
    ADMIN_ITC = "ADMIN_ITC"


class EventState(str, Enum):
    DRAFT = "DRAFT"
    HOD_PENDING = "HOD_PENDING"
    DEAN_PENDING = "DEAN_PENDING"
    HEAD_PENDING = "HEAD_PENDING"
    APPROVED = "APPROVED"
    RUNNING = "RUNNING"
    COMPLETED = "COMPLETED"
    CLOSED = "CLOSED"
    REJECTED = "REJECTED"


class ResourceType(str, Enum):
    AUDITORIUM = "AUDITORIUM"
    SEMINAR_HALL = "SEMINAR_HALL"
    LABORATORY = "LABORATORY"
    CONFERENCE_ROOM = "CONFERENCE_ROOM"
    SPORTS_GROUND = "SPORTS_GROUND"
    PROJECTOR = "PROJECTOR"
    SOUND_SYSTEM = "SOUND_SYSTEM"


# ============================================================
# Valid state transitions
# ============================================================

VALID_TRANSITIONS: dict[EventState, list[EventState]] = {
    EventState.DRAFT: [EventState.HOD_PENDING],
    EventState.HOD_PENDING: [EventState.DEAN_PENDING, EventState.REJECTED],
    EventState.DEAN_PENDING: [EventState.HEAD_PENDING, EventState.REJECTED],
    EventState.HEAD_PENDING: [EventState.APPROVED, EventState.REJECTED],
    EventState.APPROVED: [EventState.RUNNING],
    EventState.RUNNING: [EventState.COMPLETED],
    EventState.COMPLETED: [EventState.CLOSED],
    EventState.CLOSED: [],
    EventState.REJECTED: [EventState.DRAFT],
}

APPROVAL_ROLE_MAP: dict[EventState, Role] = {
    EventState.HOD_PENDING: Role.HOD,
    EventState.DEAN_PENDING: Role.DEAN,
    EventState.HEAD_PENDING: Role.INSTITUTIONAL_HEAD,
}


# ============================================================
# User Models
# ============================================================

class UserCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8)
    role: Role
    department: str
    school: str


class UserResponse(BaseModel):
    id: str = Field(..., alias="_id")
    name: str
    email: str
    role: Role
    department: str
    school: str

    class Config:
        populate_by_name = True


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# ============================================================
# Resource Models
# ============================================================

class ResourceRequest(BaseModel):
    """A single resource request within an event."""
    resource_id: str
    requested_quantity: int = Field(..., gt=0)


class ResourceCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    type: ResourceType
    total_capacity: int = Field(..., gt=0)
    active_status: bool = True
    location: str = Field(..., min_length=2)
    department: Optional[str] = None


class ResourceUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[ResourceType] = None
    total_capacity: Optional[int] = Field(None, gt=0)
    active_status: Optional[bool] = None
    location: Optional[str] = None
    department: Optional[str] = None


class ResourceResponse(BaseModel):
    id: str = Field(..., alias="_id")
    name: str
    type: ResourceType
    total_capacity: int
    active_status: bool
    location: str
    department: Optional[str] = None

    class Config:
        populate_by_name = True


# ============================================================
# Event Models
# ============================================================

class ApprovalRecord(BaseModel):
    role: Role
    approver_id: str
    approver_name: str
    action: str  # "APPROVED" | "REJECTED"
    reason: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class EventCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=300)
    description: str = Field(default="", max_length=2000)
    department: str
    school: str
    start_time: datetime
    end_time: datetime
    participants: int = Field(..., gt=0)
    requested_resources: list[ResourceRequest] = Field(default_factory=list)


class EventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    participants: Optional[int] = Field(None, gt=0)
    requested_resources: Optional[list[ResourceRequest]] = None


class EventResponse(BaseModel):
    id: str = Field(..., alias="_id")
    title: str
    description: str
    coordinator_id: str
    department: str
    school: str
    start_time: datetime
    end_time: datetime
    participants: int
    requested_resources: list[ResourceRequest]
    state: EventState
    rejection_reason: Optional[str] = None
    approval_history: list[ApprovalRecord] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True


class ApprovalAction(BaseModel):
    action: str = Field(..., pattern="^(APPROVED|REJECTED)$")
    reason: Optional[str] = None


# ============================================================
# Allocation Models
# ============================================================

class AllocationResponse(BaseModel):
    id: str = Field(..., alias="_id")
    event_id: str
    resource_id: str
    start_time: datetime
    end_time: datetime
    allocated_quantity: int

    class Config:
        populate_by_name = True


# ============================================================
# Conflict Models
# ============================================================

class ConflictingEvent(BaseModel):
    event_id: str
    event_title: str
    start_time: datetime
    end_time: datetime
    allocated_quantity: int


class ConflictDetail(BaseModel):
    resource_id: str
    resource_name: str
    requested: int
    available: int
    conflicting_events: list[ConflictingEvent]


class ConflictResponse(BaseModel):
    status: str  # "CONFLICT" | "CLEAR"
    conflicts: list[ConflictDetail] = []


# ============================================================
# Audit Log Models
# ============================================================

class AuditLogResponse(BaseModel):
    id: str = Field(..., alias="_id")
    event_id: str
    action: str
    actor_id: str
    actor_name: Optional[str] = None
    timestamp: datetime
    metadata: dict = {}

    class Config:
        populate_by_name = True
