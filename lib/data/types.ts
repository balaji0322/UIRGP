// ============================================================
// UIRGP Type Definitions - Mirrors MongoDB Collections
// ============================================================

export enum Role {
  EVENT_COORDINATOR = "EVENT_COORDINATOR",
  HOD = "HOD",
  DEAN = "DEAN",
  INSTITUTIONAL_HEAD = "INSTITUTIONAL_HEAD",
  ADMIN_ITC = "ADMIN_ITC",
}

export enum EventState {
  DRAFT = "DRAFT",
  HOD_PENDING = "HOD_PENDING",
  DEAN_PENDING = "DEAN_PENDING",
  HEAD_PENDING = "HEAD_PENDING",
  APPROVED = "APPROVED",
  RUNNING = "RUNNING",
  COMPLETED = "COMPLETED",
  CLOSED = "CLOSED",
  REJECTED = "REJECTED",
}

export enum ResourceType {
  AUDITORIUM = "AUDITORIUM",
  SEMINAR_HALL = "SEMINAR_HALL",
  LABORATORY = "LABORATORY",
  CONFERENCE_ROOM = "CONFERENCE_ROOM",
  SPORTS_GROUND = "SPORTS_GROUND",
  PROJECTOR = "PROJECTOR",
  SOUND_SYSTEM = "SOUND_SYSTEM",
}

export interface User {
  _id: string
  name: string
  email: string
  role: Role
  department: string
  school: string
  avatar?: string
}

export interface ApprovalRecord {
  role: Role
  approver_id: string
  approver_name: string
  action: "APPROVED" | "REJECTED"
  reason?: string
  timestamp: string
}

export interface ResourceRequest {
  resource_id: string
  requested_quantity: number
}

export interface Event {
  _id: string
  title: string
  description: string
  coordinator_id: string
  department: string
  school: string
  start_time: string
  end_time: string
  participants: number
  requested_resources: ResourceRequest[]
  state: EventState
  rejection_reason?: string
  approval_history: ApprovalRecord[]
  created_at: string
  updated_at: string
}

export interface Resource {
  _id: string
  name: string
  type: ResourceType
  total_capacity: number
  active_status: boolean
  location: string
  department?: string
}

export interface Allocation {
  _id: string
  event_id: string
  resource_id: string
  start_time: string
  end_time: string
  allocated_quantity: number
}

export interface AuditLog {
  _id: string
  event_id: string
  action: string
  actor_id: string
  actor_name: string
  timestamp: string
  metadata: Record<string, string>
}

export interface ConflictDetail {
  resource_id: string
  resource_name: string
  requested: number
  available: number
  conflicting_events: Array<{
    event_id: string
    event_title: string
    start_time: string
    end_time: string
    allocated_quantity: number
  }>
}

export interface ConflictResponse {
  status: "CONFLICT" | "CLEAR"
  conflicts: ConflictDetail[]
}

// Valid state transitions
export const VALID_TRANSITIONS: Record<EventState, EventState[]> = {
  [EventState.DRAFT]: [EventState.HOD_PENDING],
  [EventState.HOD_PENDING]: [EventState.DEAN_PENDING, EventState.REJECTED],
  [EventState.DEAN_PENDING]: [EventState.HEAD_PENDING, EventState.REJECTED],
  [EventState.HEAD_PENDING]: [EventState.APPROVED, EventState.REJECTED],
  [EventState.APPROVED]: [EventState.RUNNING],
  [EventState.RUNNING]: [EventState.COMPLETED],
  [EventState.COMPLETED]: [EventState.CLOSED],
  [EventState.CLOSED]: [],
  [EventState.REJECTED]: [EventState.DRAFT],
}

// Which role can approve at each stage
export const APPROVAL_ROLE_MAP: Partial<Record<EventState, Role>> = {
  [EventState.HOD_PENDING]: Role.HOD,
  [EventState.DEAN_PENDING]: Role.DEAN,
  [EventState.HEAD_PENDING]: Role.INSTITUTIONAL_HEAD,
}

export const ROLE_LABELS: Record<Role, string> = {
  [Role.EVENT_COORDINATOR]: "Event Coordinator",
  [Role.HOD]: "Head of Department",
  [Role.DEAN]: "Dean",
  [Role.INSTITUTIONAL_HEAD]: "Institutional Head",
  [Role.ADMIN_ITC]: "Admin / ITC",
}

export const STATE_LABELS: Record<EventState, string> = {
  [EventState.DRAFT]: "Draft",
  [EventState.HOD_PENDING]: "HOD Review",
  [EventState.DEAN_PENDING]: "Dean Review",
  [EventState.HEAD_PENDING]: "Head Review",
  [EventState.APPROVED]: "Approved",
  [EventState.RUNNING]: "Running",
  [EventState.COMPLETED]: "Completed",
  [EventState.CLOSED]: "Closed",
  [EventState.REJECTED]: "Rejected",
}
