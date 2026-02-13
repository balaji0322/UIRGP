import { create } from "zustand"
import {
  type User,
  type Event,
  type Resource,
  type Allocation,
  type AuditLog,
  type ConflictResponse,
  type ConflictDetail,
  type ResourceRequest,
  Role,
  EventState,
  VALID_TRANSITIONS,
  APPROVAL_ROLE_MAP,
} from "./data/types"
import {
  MOCK_USERS,
  MOCK_EVENTS,
  MOCK_RESOURCES,
  MOCK_ALLOCATIONS,
  MOCK_AUDIT_LOGS,
} from "./data/mock-data"

// ============================================================
// Store Interface
// ============================================================
interface UIRGPStore {
  // Data collections
  users: User[]
  events: Event[]
  resources: Resource[]
  allocations: Allocation[]
  auditLogs: AuditLog[]

  // Current user / role switching
  currentUser: User | null
  setCurrentUser: (userId: string) => void

  // Event CRUD
  createEvent: (event: Omit<Event, "_id" | "state" | "approval_history" | "created_at" | "updated_at">) => Event
  updateEvent: (eventId: string, updates: Partial<Event>) => void

  // Event State Machine
  submitForApproval: (eventId: string) => boolean
  approveEvent: (eventId: string, reason?: string) => { success: boolean; conflicts?: ConflictResponse }
  rejectEvent: (eventId: string, reason: string) => boolean
  startEvent: (eventId: string) => boolean
  completeEvent: (eventId: string) => boolean
  closeEvent: (eventId: string) => boolean
  resubmitEvent: (eventId: string) => boolean

  // Conflict Detection
  checkConflicts: (eventId: string) => ConflictResponse

  // Resource Management
  addResource: (resource: Omit<Resource, "_id">) => Resource
  updateResource: (resourceId: string, updates: Partial<Resource>) => void
  deleteResource: (resourceId: string) => void
  toggleResourceMaintenance: (resourceId: string) => void

  // Query helpers
  getEventsByCoordinator: (coordinatorId: string) => Event[]
  getEventsByDepartment: (department: string) => Event[]
  getEventsBySchool: (school: string) => Event[]
  getEventsByState: (state: EventState) => Event[]
  getPendingApprovalsForRole: (role: Role, department?: string, school?: string) => Event[]
  getAllocationsByResource: (resourceId: string) => Allocation[]
  getAllocationsByEvent: (eventId: string) => Allocation[]
  getResourceById: (resourceId: string) => Resource | undefined
  getUserById: (userId: string) => User | undefined
  getAuditLogsByEvent: (eventId: string) => AuditLog[]

  // Notifications
  notifications: Notification[]
  addNotification: (n: Omit<Notification, "id" | "timestamp" | "read">) => void
  markNotificationRead: (id: string) => void
  clearNotifications: () => void
}

interface Notification {
  id: string
  title: string
  message: string
  type: "info" | "success" | "warning" | "error"
  timestamp: string
  read: boolean
}

// ============================================================
// Utility functions
// ============================================================
let idCounter = 100

function generateId(prefix: string): string {
  idCounter++
  return `${prefix}${idCounter}`
}

function nowISO(): string {
  return new Date().toISOString()
}

// ============================================================
// Store Implementation
// ============================================================
export const useStore = create<UIRGPStore>((set, get) => ({
  // Initialize with mock data
  users: [...MOCK_USERS],
  events: [...MOCK_EVENTS],
  resources: [...MOCK_RESOURCES],
  allocations: [...MOCK_ALLOCATIONS],
  auditLogs: [...MOCK_AUDIT_LOGS],
  currentUser: MOCK_USERS[0], // Default to first coordinator
  notifications: [],

  // ---- Current User / Role Switching ----
  setCurrentUser: (userId: string) => {
    const user = get().users.find((u) => u._id === userId)
    if (user) {
      set({ currentUser: user })
    }
  },

  // ---- Event CRUD ----
  createEvent: (eventData) => {
    const newEvent: Event = {
      ...eventData,
      _id: generateId("e"),
      state: EventState.DRAFT,
      approval_history: [],
      created_at: nowISO(),
      updated_at: nowISO(),
    }
    set((s) => ({
      events: [...s.events, newEvent],
      auditLogs: [
        ...s.auditLogs,
        {
          _id: generateId("log"),
          event_id: newEvent._id,
          action: "EVENT_CREATED",
          actor_id: s.currentUser?._id || "unknown",
          actor_name: s.currentUser?.name || "Unknown",
          timestamp: nowISO(),
          metadata: { title: newEvent.title },
        },
      ],
    }))
    get().addNotification({
      title: "Event Created",
      message: `"${newEvent.title}" has been created as a draft.`,
      type: "info",
    })
    return newEvent
  },

  updateEvent: (eventId, updates) => {
    set((s) => ({
      events: s.events.map((e) =>
        e._id === eventId ? { ...e, ...updates, updated_at: nowISO() } : e
      ),
    }))
  },

  // ---- Event State Machine ----
  submitForApproval: (eventId) => {
    const event = get().events.find((e) => e._id === eventId)
    if (!event) return false
    if (event.state !== EventState.DRAFT) return false
    if (!VALID_TRANSITIONS[event.state].includes(EventState.HOD_PENDING))
      return false

    set((s) => ({
      events: s.events.map((e) =>
        e._id === eventId
          ? { ...e, state: EventState.HOD_PENDING, updated_at: nowISO() }
          : e
      ),
      auditLogs: [
        ...s.auditLogs,
        {
          _id: generateId("log"),
          event_id: eventId,
          action: "SUBMITTED_FOR_APPROVAL",
          actor_id: s.currentUser?._id || "unknown",
          actor_name: s.currentUser?.name || "Unknown",
          timestamp: nowISO(),
          metadata: {
            from_state: EventState.DRAFT,
            to_state: EventState.HOD_PENDING,
          },
        },
      ],
    }))
    get().addNotification({
      title: "Event Submitted",
      message: `"${event.title}" has been submitted for HOD review.`,
      type: "success",
    })
    return true
  },

  approveEvent: (eventId, reason) => {
    const state = get()
    const event = state.events.find((e) => e._id === eventId)
    const user = state.currentUser
    if (!event || !user) return { success: false }

    // Determine next state
    const expectedRole = APPROVAL_ROLE_MAP[event.state]
    if (!expectedRole || user.role !== expectedRole) return { success: false }

    let nextState: EventState
    if (event.state === EventState.HOD_PENDING)
      nextState = EventState.DEAN_PENDING
    else if (event.state === EventState.DEAN_PENDING)
      nextState = EventState.HEAD_PENDING
    else if (event.state === EventState.HEAD_PENDING)
      nextState = EventState.APPROVED
    else return { success: false }

    // For final approval, check conflicts
    if (nextState === EventState.APPROVED) {
      const conflictCheck = get().checkConflicts(eventId)
      if (conflictCheck.status === "CONFLICT") {
        return { success: false, conflicts: conflictCheck }
      }

      // Allocate resources
      const newAllocations: Allocation[] = event.requested_resources.map(
        (rr) => ({
          _id: generateId("a"),
          event_id: eventId,
          resource_id: rr.resource_id,
          start_time: event.start_time,
          end_time: event.end_time,
          allocated_quantity: rr.requested_quantity,
        })
      )

      set((s) => ({
        allocations: [...s.allocations, ...newAllocations],
      }))
    }

    const approvalRecord = {
      role: user.role,
      approver_id: user._id,
      approver_name: user.name,
      action: "APPROVED" as const,
      reason,
      timestamp: nowISO(),
    }

    set((s) => ({
      events: s.events.map((e) =>
        e._id === eventId
          ? {
              ...e,
              state: nextState,
              approval_history: [...e.approval_history, approvalRecord],
              updated_at: nowISO(),
            }
          : e
      ),
      auditLogs: [
        ...s.auditLogs,
        {
          _id: generateId("log"),
          event_id: eventId,
          action: `${user.role}_APPROVED`,
          actor_id: user._id,
          actor_name: user.name,
          timestamp: nowISO(),
          metadata: {
            from_state: event.state,
            to_state: nextState,
          },
        },
      ],
    }))

    get().addNotification({
      title: "Event Approved",
      message: `"${event.title}" has been approved and moved to ${nextState}.`,
      type: "success",
    })

    return { success: true }
  },

  rejectEvent: (eventId, reason) => {
    const state = get()
    const event = state.events.find((e) => e._id === eventId)
    const user = state.currentUser
    if (!event || !user) return false

    const expectedRole = APPROVAL_ROLE_MAP[event.state]
    if (!expectedRole || user.role !== expectedRole) return false

    const approvalRecord = {
      role: user.role,
      approver_id: user._id,
      approver_name: user.name,
      action: "REJECTED" as const,
      reason,
      timestamp: nowISO(),
    }

    set((s) => ({
      events: s.events.map((e) =>
        e._id === eventId
          ? {
              ...e,
              state: EventState.REJECTED,
              rejection_reason: reason,
              approval_history: [...e.approval_history, approvalRecord],
              updated_at: nowISO(),
            }
          : e
      ),
      auditLogs: [
        ...s.auditLogs,
        {
          _id: generateId("log"),
          event_id: eventId,
          action: `${user.role}_REJECTED`,
          actor_id: user._id,
          actor_name: user.name,
          timestamp: nowISO(),
          metadata: {
            reason,
            from_state: event.state,
            to_state: EventState.REJECTED,
          },
        },
      ],
    }))

    get().addNotification({
      title: "Event Rejected",
      message: `"${event.title}" has been rejected.`,
      type: "error",
    })

    return true
  },

  startEvent: (eventId) => {
    const event = get().events.find((e) => e._id === eventId)
    if (!event || event.state !== EventState.APPROVED) return false

    set((s) => ({
      events: s.events.map((e) =>
        e._id === eventId
          ? { ...e, state: EventState.RUNNING, updated_at: nowISO() }
          : e
      ),
      auditLogs: [
        ...s.auditLogs,
        {
          _id: generateId("log"),
          event_id: eventId,
          action: "EVENT_STARTED",
          actor_id: s.currentUser?._id || "unknown",
          actor_name: s.currentUser?.name || "Unknown",
          timestamp: nowISO(),
          metadata: {
            from_state: EventState.APPROVED,
            to_state: EventState.RUNNING,
          },
        },
      ],
    }))

    get().addNotification({
      title: "Event Started",
      message: `"${event.title}" is now running.`,
      type: "info",
    })
    return true
  },

  completeEvent: (eventId) => {
    const event = get().events.find((e) => e._id === eventId)
    if (!event || event.state !== EventState.RUNNING) return false

    // Deallocate resources
    set((s) => ({
      events: s.events.map((e) =>
        e._id === eventId
          ? { ...e, state: EventState.COMPLETED, updated_at: nowISO() }
          : e
      ),
      allocations: s.allocations.filter((a) => a.event_id !== eventId),
      auditLogs: [
        ...s.auditLogs,
        {
          _id: generateId("log"),
          event_id: eventId,
          action: "EVENT_COMPLETED",
          actor_id: s.currentUser?._id || "unknown",
          actor_name: s.currentUser?.name || "Unknown",
          timestamp: nowISO(),
          metadata: {
            from_state: EventState.RUNNING,
            to_state: EventState.COMPLETED,
          },
        },
        {
          _id: generateId("log"),
          event_id: eventId,
          action: "RESOURCES_DEALLOCATED",
          actor_id: "system",
          actor_name: "System",
          timestamp: nowISO(),
          metadata: {},
        },
      ],
    }))

    get().addNotification({
      title: "Event Completed",
      message: `"${event.title}" has been completed and resources released.`,
      type: "success",
    })
    return true
  },

  closeEvent: (eventId) => {
    const event = get().events.find((e) => e._id === eventId)
    if (!event || event.state !== EventState.COMPLETED) return false

    set((s) => ({
      events: s.events.map((e) =>
        e._id === eventId
          ? { ...e, state: EventState.CLOSED, updated_at: nowISO() }
          : e
      ),
      auditLogs: [
        ...s.auditLogs,
        {
          _id: generateId("log"),
          event_id: eventId,
          action: "EVENT_CLOSED",
          actor_id: s.currentUser?._id || "unknown",
          actor_name: s.currentUser?.name || "Unknown",
          timestamp: nowISO(),
          metadata: {
            from_state: EventState.COMPLETED,
            to_state: EventState.CLOSED,
          },
        },
      ],
    }))
    return true
  },

  resubmitEvent: (eventId) => {
    const event = get().events.find((e) => e._id === eventId)
    if (!event || event.state !== EventState.REJECTED) return false

    set((s) => ({
      events: s.events.map((e) =>
        e._id === eventId
          ? {
              ...e,
              state: EventState.DRAFT,
              rejection_reason: undefined,
              approval_history: [],
              updated_at: nowISO(),
            }
          : e
      ),
      auditLogs: [
        ...s.auditLogs,
        {
          _id: generateId("log"),
          event_id: eventId,
          action: "EVENT_RESUBMITTED",
          actor_id: s.currentUser?._id || "unknown",
          actor_name: s.currentUser?.name || "Unknown",
          timestamp: nowISO(),
          metadata: {
            from_state: EventState.REJECTED,
            to_state: EventState.DRAFT,
          },
        },
      ],
    }))

    get().addNotification({
      title: "Event Resubmitted",
      message: `"${event.title}" has been moved back to draft for editing.`,
      type: "info",
    })
    return true
  },

  // ---- Conflict Detection Engine ----
  checkConflicts: (eventId) => {
    const state = get()
    const event = state.events.find((e) => e._id === eventId)
    if (!event) return { status: "CLEAR", conflicts: [] }

    const conflicts: ConflictDetail[] = []

    for (const rr of event.requested_resources) {
      const resource = state.resources.find((r) => r._id === rr.resource_id)
      if (!resource) continue

      // Check resource active status
      if (!resource.active_status) {
        conflicts.push({
          resource_id: resource._id,
          resource_name: resource.name,
          requested: rr.requested_quantity,
          available: 0,
          conflicting_events: [],
        })
        continue
      }

      // Find overlapping allocations
      const overlapping = state.allocations.filter(
        (a) =>
          a.resource_id === rr.resource_id &&
          a.event_id !== eventId &&
          new Date(event.start_time) < new Date(a.end_time) &&
          new Date(event.end_time) > new Date(a.start_time)
      )

      const usedCapacity = overlapping.reduce(
        (sum, a) => sum + a.allocated_quantity,
        0
      )
      const available = resource.total_capacity - usedCapacity

      if (rr.requested_quantity > available) {
        conflicts.push({
          resource_id: resource._id,
          resource_name: resource.name,
          requested: rr.requested_quantity,
          available,
          conflicting_events: overlapping.map((a) => {
            const conflictingEvent = state.events.find(
              (e) => e._id === a.event_id
            )
            return {
              event_id: a.event_id,
              event_title: conflictingEvent?.title || "Unknown",
              start_time: a.start_time,
              end_time: a.end_time,
              allocated_quantity: a.allocated_quantity,
            }
          }),
        })
      }
    }

    return {
      status: conflicts.length > 0 ? "CONFLICT" : "CLEAR",
      conflicts,
    }
  },

  // ---- Resource Management ----
  addResource: (resourceData) => {
    const newResource: Resource = {
      ...resourceData,
      _id: generateId("r"),
    }
    set((s) => ({ resources: [...s.resources, newResource] }))
    get().addNotification({
      title: "Resource Added",
      message: `"${newResource.name}" has been added to the system.`,
      type: "success",
    })
    return newResource
  },

  updateResource: (resourceId, updates) => {
    set((s) => ({
      resources: s.resources.map((r) =>
        r._id === resourceId ? { ...r, ...updates } : r
      ),
    }))
  },

  deleteResource: (resourceId) => {
    set((s) => ({
      resources: s.resources.filter((r) => r._id !== resourceId),
    }))
  },

  toggleResourceMaintenance: (resourceId) => {
    const resource = get().resources.find((r) => r._id === resourceId)
    if (!resource) return

    set((s) => ({
      resources: s.resources.map((r) =>
        r._id === resourceId ? { ...r, active_status: !r.active_status } : r
      ),
      auditLogs: [
        ...s.auditLogs,
        {
          _id: generateId("log"),
          event_id: "",
          action: resource.active_status
            ? "RESOURCE_MAINTENANCE"
            : "RESOURCE_ACTIVATED",
          actor_id: s.currentUser?._id || "unknown",
          actor_name: s.currentUser?.name || "Unknown",
          timestamp: nowISO(),
          metadata: { resource_name: resource.name },
        },
      ],
    }))

    get().addNotification({
      title: resource.active_status
        ? "Resource Under Maintenance"
        : "Resource Activated",
      message: `"${resource.name}" status has been updated.`,
      type: resource.active_status ? "warning" : "success",
    })
  },

  // ---- Query Helpers ----
  getEventsByCoordinator: (coordinatorId) =>
    get().events.filter((e) => e.coordinator_id === coordinatorId),

  getEventsByDepartment: (department) =>
    get().events.filter((e) => e.department === department),

  getEventsBySchool: (school) =>
    get().events.filter((e) => e.school === school),

  getEventsByState: (state) =>
    get().events.filter((e) => e.state === state),

  getPendingApprovalsForRole: (role, department, school) => {
    const pendingState = Object.entries(APPROVAL_ROLE_MAP).find(
      ([, r]) => r === role
    )?.[0] as EventState | undefined
    if (!pendingState) return []

    return get().events.filter((e) => {
      if (e.state !== pendingState) return false
      if (role === Role.HOD && department && e.department !== department)
        return false
      if (role === Role.DEAN && school && e.school !== school) return false
      return true
    })
  },

  getAllocationsByResource: (resourceId) =>
    get().allocations.filter((a) => a.resource_id === resourceId),

  getAllocationsByEvent: (eventId) =>
    get().allocations.filter((a) => a.event_id === eventId),

  getResourceById: (resourceId) =>
    get().resources.find((r) => r._id === resourceId),

  getUserById: (userId) => get().users.find((u) => u._id === userId),

  getAuditLogsByEvent: (eventId) =>
    get().auditLogs.filter((l) => l.event_id === eventId),

  // ---- Notifications ----
  addNotification: (n) => {
    const notification = {
      ...n,
      id: generateId("n"),
      timestamp: nowISO(),
      read: false,
    }
    set((s) => ({
      notifications: [notification, ...s.notifications],
    }))
  },

  markNotificationRead: (id) => {
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }))
  },

  clearNotifications: () => {
    set({ notifications: [] })
  },
}))
