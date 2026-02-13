import {
  type User,
  type Event,
  type Resource,
  type Allocation,
  type AuditLog,
  Role,
  EventState,
  ResourceType,
} from "./types"

// ============================================================
// USERS - 2 per role across departments
// ============================================================
export const MOCK_USERS: User[] = [
  {
    _id: "u1",
    name: "Arjun Mehta",
    email: "arjun.mehta@university.edu",
    role: Role.EVENT_COORDINATOR,
    department: "Computer Science",
    school: "School of Engineering",
  },
  {
    _id: "u2",
    name: "Priya Sharma",
    email: "priya.sharma@university.edu",
    role: Role.EVENT_COORDINATOR,
    department: "Electronics",
    school: "School of Engineering",
  },
  {
    _id: "u3",
    name: "Dr. Ramesh Kumar",
    email: "ramesh.kumar@university.edu",
    role: Role.HOD,
    department: "Computer Science",
    school: "School of Engineering",
  },
  {
    _id: "u4",
    name: "Dr. Sunita Patel",
    email: "sunita.patel@university.edu",
    role: Role.HOD,
    department: "Electronics",
    school: "School of Engineering",
  },
  {
    _id: "u5",
    name: "Prof. Vikram Singh",
    email: "vikram.singh@university.edu",
    role: Role.DEAN,
    department: "Administration",
    school: "School of Engineering",
  },
  {
    _id: "u6",
    name: "Prof. Anita Desai",
    email: "anita.desai@university.edu",
    role: Role.DEAN,
    department: "Administration",
    school: "School of Sciences",
  },
  {
    _id: "u7",
    name: "Dr. Rajiv Kapoor",
    email: "rajiv.kapoor@university.edu",
    role: Role.INSTITUTIONAL_HEAD,
    department: "Administration",
    school: "Central Administration",
  },
  {
    _id: "u8",
    name: "Dr. Meera Iyer",
    email: "meera.iyer@university.edu",
    role: Role.INSTITUTIONAL_HEAD,
    department: "Administration",
    school: "Central Administration",
  },
  {
    _id: "u9",
    name: "Karthik Nair",
    email: "karthik.nair@university.edu",
    role: Role.ADMIN_ITC,
    department: "IT Cell",
    school: "Central Administration",
  },
  {
    _id: "u10",
    name: "Neha Gupta",
    email: "neha.gupta@university.edu",
    role: Role.ADMIN_ITC,
    department: "IT Cell",
    school: "Central Administration",
  },
]

// ============================================================
// RESOURCES
// ============================================================
export const MOCK_RESOURCES: Resource[] = [
  {
    _id: "r1",
    name: "Main Auditorium",
    type: ResourceType.AUDITORIUM,
    total_capacity: 500,
    active_status: true,
    location: "Block A, Ground Floor",
  },
  {
    _id: "r2",
    name: "Mini Auditorium",
    type: ResourceType.AUDITORIUM,
    total_capacity: 200,
    active_status: true,
    location: "Block B, First Floor",
  },
  {
    _id: "r3",
    name: "Seminar Hall - A",
    type: ResourceType.SEMINAR_HALL,
    total_capacity: 100,
    active_status: true,
    location: "Block A, Second Floor",
  },
  {
    _id: "r4",
    name: "Seminar Hall - B",
    type: ResourceType.SEMINAR_HALL,
    total_capacity: 80,
    active_status: true,
    location: "Block C, First Floor",
  },
  {
    _id: "r5",
    name: "Computer Lab 1",
    type: ResourceType.LABORATORY,
    total_capacity: 60,
    active_status: true,
    location: "Block D, Third Floor",
    department: "Computer Science",
  },
  {
    _id: "r6",
    name: "Electronics Lab",
    type: ResourceType.LABORATORY,
    total_capacity: 40,
    active_status: true,
    location: "Block D, Second Floor",
    department: "Electronics",
  },
  {
    _id: "r7",
    name: "Board Room",
    type: ResourceType.CONFERENCE_ROOM,
    total_capacity: 25,
    active_status: true,
    location: "Admin Block, Fourth Floor",
  },
  {
    _id: "r8",
    name: "Sports Ground",
    type: ResourceType.SPORTS_GROUND,
    total_capacity: 1000,
    active_status: true,
    location: "Campus Ground",
  },
  {
    _id: "r9",
    name: "Projector Set A",
    type: ResourceType.PROJECTOR,
    total_capacity: 5,
    active_status: true,
    location: "AV Department",
  },
  {
    _id: "r10",
    name: "Sound System",
    type: ResourceType.SOUND_SYSTEM,
    total_capacity: 3,
    active_status: false,
    location: "AV Department",
  },
]

// ============================================================
// EVENTS - Various states across the lifecycle
// ============================================================

const now = new Date()
const dayMs = 86400000

function dateStr(offset: number, hour: number = 9): string {
  const d = new Date(now.getTime() + offset * dayMs)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

export const MOCK_EVENTS: Event[] = [
  // DRAFT
  {
    _id: "e1",
    title: "Annual Tech Symposium 2026",
    description:
      "A day-long technical symposium featuring keynote speakers, paper presentations, and project exhibitions from across the engineering departments.",
    coordinator_id: "u1",
    department: "Computer Science",
    school: "School of Engineering",
    start_time: dateStr(14, 9),
    end_time: dateStr(14, 17),
    participants: 300,
    requested_resources: [
      { resource_id: "r1", requested_quantity: 1 },
      { resource_id: "r9", requested_quantity: 2 },
    ],
    state: EventState.DRAFT,
    approval_history: [],
    created_at: dateStr(-2),
    updated_at: dateStr(-2),
  },
  // HOD_PENDING
  {
    _id: "e2",
    title: "Workshop on Machine Learning",
    description:
      "Hands-on workshop covering supervised learning, neural networks, and practical implementation using Python and TensorFlow.",
    coordinator_id: "u1",
    department: "Computer Science",
    school: "School of Engineering",
    start_time: dateStr(7, 10),
    end_time: dateStr(7, 16),
    participants: 50,
    requested_resources: [
      { resource_id: "r5", requested_quantity: 1 },
      { resource_id: "r9", requested_quantity: 1 },
    ],
    state: EventState.HOD_PENDING,
    approval_history: [],
    created_at: dateStr(-3),
    updated_at: dateStr(-1),
  },
  // HOD_PENDING (Electronics)
  {
    _id: "e3",
    title: "IoT Innovation Challenge",
    description:
      "Inter-department competition for building IoT prototypes using Arduino and Raspberry Pi platforms with live judging.",
    coordinator_id: "u2",
    department: "Electronics",
    school: "School of Engineering",
    start_time: dateStr(10, 9),
    end_time: dateStr(10, 18),
    participants: 80,
    requested_resources: [
      { resource_id: "r6", requested_quantity: 1 },
      { resource_id: "r3", requested_quantity: 1 },
    ],
    state: EventState.HOD_PENDING,
    approval_history: [],
    created_at: dateStr(-4),
    updated_at: dateStr(-1),
  },
  // DEAN_PENDING
  {
    _id: "e4",
    title: "Guest Lecture: Future of Quantum Computing",
    description:
      "Distinguished lecture by Prof. James Chen from MIT on quantum algorithms and their applications in cryptography and optimization.",
    coordinator_id: "u1",
    department: "Computer Science",
    school: "School of Engineering",
    start_time: dateStr(5, 14),
    end_time: dateStr(5, 17),
    participants: 150,
    requested_resources: [
      { resource_id: "r2", requested_quantity: 1 },
      { resource_id: "r9", requested_quantity: 1 },
    ],
    state: EventState.DEAN_PENDING,
    approval_history: [
      {
        role: Role.HOD,
        approver_id: "u3",
        approver_name: "Dr. Ramesh Kumar",
        action: "APPROVED",
        timestamp: dateStr(-1),
      },
    ],
    created_at: dateStr(-5),
    updated_at: dateStr(-1),
  },
  // HEAD_PENDING
  {
    _id: "e5",
    title: "Inter-College Hackathon 2026",
    description:
      "48-hour hackathon open to engineering students from colleges across the state, with mentors from industry partners.",
    coordinator_id: "u2",
    department: "Electronics",
    school: "School of Engineering",
    start_time: dateStr(12, 8),
    end_time: dateStr(13, 20),
    participants: 200,
    requested_resources: [
      { resource_id: "r1", requested_quantity: 1 },
      { resource_id: "r5", requested_quantity: 1 },
      { resource_id: "r9", requested_quantity: 3 },
    ],
    state: EventState.HEAD_PENDING,
    approval_history: [
      {
        role: Role.HOD,
        approver_id: "u4",
        approver_name: "Dr. Sunita Patel",
        action: "APPROVED",
        timestamp: dateStr(-3),
      },
      {
        role: Role.DEAN,
        approver_id: "u5",
        approver_name: "Prof. Vikram Singh",
        action: "APPROVED",
        timestamp: dateStr(-2),
      },
    ],
    created_at: dateStr(-7),
    updated_at: dateStr(-2),
  },
  // APPROVED
  {
    _id: "e6",
    title: "Faculty Development Program",
    description:
      "Five-day FDP on modern pedagogical techniques and digital tools for effective teaching and assessment.",
    coordinator_id: "u1",
    department: "Computer Science",
    school: "School of Engineering",
    start_time: dateStr(3, 9),
    end_time: dateStr(3, 17),
    participants: 40,
    requested_resources: [{ resource_id: "r3", requested_quantity: 1 }],
    state: EventState.APPROVED,
    approval_history: [
      {
        role: Role.HOD,
        approver_id: "u3",
        approver_name: "Dr. Ramesh Kumar",
        action: "APPROVED",
        timestamp: dateStr(-5),
      },
      {
        role: Role.DEAN,
        approver_id: "u5",
        approver_name: "Prof. Vikram Singh",
        action: "APPROVED",
        timestamp: dateStr(-4),
      },
      {
        role: Role.INSTITUTIONAL_HEAD,
        approver_id: "u7",
        approver_name: "Dr. Rajiv Kapoor",
        action: "APPROVED",
        timestamp: dateStr(-3),
      },
    ],
    created_at: dateStr(-10),
    updated_at: dateStr(-3),
  },
  // RUNNING
  {
    _id: "e7",
    title: "Coding Bootcamp: Web Development",
    description:
      "Intensive 3-day coding bootcamp covering React, Node.js, and MongoDB for building full-stack web applications.",
    coordinator_id: "u1",
    department: "Computer Science",
    school: "School of Engineering",
    start_time: dateStr(0, 9),
    end_time: dateStr(0, 17),
    participants: 55,
    requested_resources: [
      { resource_id: "r5", requested_quantity: 1 },
      { resource_id: "r9", requested_quantity: 1 },
    ],
    state: EventState.RUNNING,
    approval_history: [
      {
        role: Role.HOD,
        approver_id: "u3",
        approver_name: "Dr. Ramesh Kumar",
        action: "APPROVED",
        timestamp: dateStr(-8),
      },
      {
        role: Role.DEAN,
        approver_id: "u5",
        approver_name: "Prof. Vikram Singh",
        action: "APPROVED",
        timestamp: dateStr(-7),
      },
      {
        role: Role.INSTITUTIONAL_HEAD,
        approver_id: "u7",
        approver_name: "Dr. Rajiv Kapoor",
        action: "APPROVED",
        timestamp: dateStr(-6),
      },
    ],
    created_at: dateStr(-14),
    updated_at: dateStr(0),
  },
  // COMPLETED
  {
    _id: "e8",
    title: "Orientation Program 2026",
    description:
      "Welcome orientation for new batch students including campus tour, department introductions, and cultural performances.",
    coordinator_id: "u2",
    department: "Electronics",
    school: "School of Engineering",
    start_time: dateStr(-3, 9),
    end_time: dateStr(-3, 16),
    participants: 400,
    requested_resources: [
      { resource_id: "r1", requested_quantity: 1 },
      { resource_id: "r9", requested_quantity: 2 },
    ],
    state: EventState.COMPLETED,
    approval_history: [
      {
        role: Role.HOD,
        approver_id: "u4",
        approver_name: "Dr. Sunita Patel",
        action: "APPROVED",
        timestamp: dateStr(-10),
      },
      {
        role: Role.DEAN,
        approver_id: "u5",
        approver_name: "Prof. Vikram Singh",
        action: "APPROVED",
        timestamp: dateStr(-9),
      },
      {
        role: Role.INSTITUTIONAL_HEAD,
        approver_id: "u7",
        approver_name: "Dr. Rajiv Kapoor",
        action: "APPROVED",
        timestamp: dateStr(-8),
      },
    ],
    created_at: dateStr(-20),
    updated_at: dateStr(-3),
  },
  // CLOSED
  {
    _id: "e9",
    title: "Alumni Meet 2025",
    description:
      "Annual alumni gathering with networking sessions, career talks from distinguished alumni, and cultural evening.",
    coordinator_id: "u1",
    department: "Computer Science",
    school: "School of Engineering",
    start_time: dateStr(-10, 10),
    end_time: dateStr(-10, 20),
    participants: 250,
    requested_resources: [
      { resource_id: "r1", requested_quantity: 1 },
      { resource_id: "r9", requested_quantity: 3 },
    ],
    state: EventState.CLOSED,
    approval_history: [
      {
        role: Role.HOD,
        approver_id: "u3",
        approver_name: "Dr. Ramesh Kumar",
        action: "APPROVED",
        timestamp: dateStr(-20),
      },
      {
        role: Role.DEAN,
        approver_id: "u5",
        approver_name: "Prof. Vikram Singh",
        action: "APPROVED",
        timestamp: dateStr(-19),
      },
      {
        role: Role.INSTITUTIONAL_HEAD,
        approver_id: "u7",
        approver_name: "Dr. Rajiv Kapoor",
        action: "APPROVED",
        timestamp: dateStr(-18),
      },
    ],
    created_at: dateStr(-30),
    updated_at: dateStr(-10),
  },
  // REJECTED
  {
    _id: "e10",
    title: "Gaming Tournament",
    description:
      "E-sports gaming tournament featuring CS2, Valorant, and League of Legends competitions with live streaming.",
    coordinator_id: "u2",
    department: "Electronics",
    school: "School of Engineering",
    start_time: dateStr(20, 14),
    end_time: dateStr(20, 22),
    participants: 100,
    requested_resources: [
      { resource_id: "r5", requested_quantity: 1 },
      { resource_id: "r9", requested_quantity: 2 },
    ],
    state: EventState.REJECTED,
    rejection_reason:
      "The event does not align with the academic calendar. Please reschedule to a weekend or semester break.",
    approval_history: [
      {
        role: Role.HOD,
        approver_id: "u4",
        approver_name: "Dr. Sunita Patel",
        action: "REJECTED",
        reason:
          "The event does not align with the academic calendar. Please reschedule to a weekend or semester break.",
        timestamp: dateStr(-1),
      },
    ],
    created_at: dateStr(-5),
    updated_at: dateStr(-1),
  },
  // Another DRAFT
  {
    _id: "e11",
    title: "Research Paper Writing Workshop",
    description:
      "Workshop on academic paper writing, LaTeX formatting, journal selection, and peer review process for postgraduate students.",
    coordinator_id: "u2",
    department: "Electronics",
    school: "School of Engineering",
    start_time: dateStr(21, 10),
    end_time: dateStr(21, 16),
    participants: 30,
    requested_resources: [{ resource_id: "r4", requested_quantity: 1 }],
    state: EventState.DRAFT,
    approval_history: [],
    created_at: dateStr(-1),
    updated_at: dateStr(-1),
  },
  // HEAD_PENDING (another one for conflict testing)
  {
    _id: "e12",
    title: "National Science Day Celebration",
    description:
      "Celebration of National Science Day with exhibitions, demonstrations, science quiz, and invited talks from ISRO scientists.",
    coordinator_id: "u1",
    department: "Computer Science",
    school: "School of Engineering",
    start_time: dateStr(12, 9),
    end_time: dateStr(12, 18),
    participants: 350,
    requested_resources: [
      { resource_id: "r1", requested_quantity: 1 },
      { resource_id: "r9", requested_quantity: 2 },
    ],
    state: EventState.HEAD_PENDING,
    approval_history: [
      {
        role: Role.HOD,
        approver_id: "u3",
        approver_name: "Dr. Ramesh Kumar",
        action: "APPROVED",
        timestamp: dateStr(-4),
      },
      {
        role: Role.DEAN,
        approver_id: "u5",
        approver_name: "Prof. Vikram Singh",
        action: "APPROVED",
        timestamp: dateStr(-3),
      },
    ],
    created_at: dateStr(-8),
    updated_at: dateStr(-3),
  },
  // APPROVED (different department)
  {
    _id: "e13",
    title: "PCB Design Masterclass",
    description:
      "Advanced workshop on multi-layer PCB design using Altium Designer with hands-on fabrication experience.",
    coordinator_id: "u2",
    department: "Electronics",
    school: "School of Engineering",
    start_time: dateStr(5, 9),
    end_time: dateStr(5, 17),
    participants: 35,
    requested_resources: [{ resource_id: "r6", requested_quantity: 1 }],
    state: EventState.APPROVED,
    approval_history: [
      {
        role: Role.HOD,
        approver_id: "u4",
        approver_name: "Dr. Sunita Patel",
        action: "APPROVED",
        timestamp: dateStr(-6),
      },
      {
        role: Role.DEAN,
        approver_id: "u5",
        approver_name: "Prof. Vikram Singh",
        action: "APPROVED",
        timestamp: dateStr(-5),
      },
      {
        role: Role.INSTITUTIONAL_HEAD,
        approver_id: "u7",
        approver_name: "Dr. Rajiv Kapoor",
        action: "APPROVED",
        timestamp: dateStr(-4),
      },
    ],
    created_at: dateStr(-12),
    updated_at: dateStr(-4),
  },
]

// ============================================================
// ALLOCATIONS - for approved/running events
// ============================================================
export const MOCK_ALLOCATIONS: Allocation[] = [
  // Event e6 - Faculty Development Program (APPROVED)
  {
    _id: "a1",
    event_id: "e6",
    resource_id: "r3",
    start_time: dateStr(3, 9),
    end_time: dateStr(3, 17),
    allocated_quantity: 1,
  },
  // Event e7 - Coding Bootcamp (RUNNING)
  {
    _id: "a2",
    event_id: "e7",
    resource_id: "r5",
    start_time: dateStr(0, 9),
    end_time: dateStr(0, 17),
    allocated_quantity: 1,
  },
  {
    _id: "a3",
    event_id: "e7",
    resource_id: "r9",
    start_time: dateStr(0, 9),
    end_time: dateStr(0, 17),
    allocated_quantity: 1,
  },
  // Event e13 - PCB Design Masterclass (APPROVED)
  {
    _id: "a4",
    event_id: "e13",
    resource_id: "r6",
    start_time: dateStr(5, 9),
    end_time: dateStr(5, 17),
    allocated_quantity: 1,
  },
]

// ============================================================
// AUDIT LOGS
// ============================================================
export const MOCK_AUDIT_LOGS: AuditLog[] = [
  {
    _id: "log1",
    event_id: "e7",
    action: "EVENT_CREATED",
    actor_id: "u1",
    actor_name: "Arjun Mehta",
    timestamp: dateStr(-14),
    metadata: { title: "Coding Bootcamp: Web Development" },
  },
  {
    _id: "log2",
    event_id: "e7",
    action: "SUBMITTED_FOR_APPROVAL",
    actor_id: "u1",
    actor_name: "Arjun Mehta",
    timestamp: dateStr(-13),
    metadata: { from_state: "DRAFT", to_state: "HOD_PENDING" },
  },
  {
    _id: "log3",
    event_id: "e7",
    action: "HOD_APPROVED",
    actor_id: "u3",
    actor_name: "Dr. Ramesh Kumar",
    timestamp: dateStr(-8),
    metadata: { from_state: "HOD_PENDING", to_state: "DEAN_PENDING" },
  },
  {
    _id: "log4",
    event_id: "e7",
    action: "DEAN_APPROVED",
    actor_id: "u5",
    actor_name: "Prof. Vikram Singh",
    timestamp: dateStr(-7),
    metadata: { from_state: "DEAN_PENDING", to_state: "HEAD_PENDING" },
  },
  {
    _id: "log5",
    event_id: "e7",
    action: "HEAD_APPROVED",
    actor_id: "u7",
    actor_name: "Dr. Rajiv Kapoor",
    timestamp: dateStr(-6),
    metadata: { from_state: "HEAD_PENDING", to_state: "APPROVED" },
  },
  {
    _id: "log6",
    event_id: "e7",
    action: "RESOURCES_ALLOCATED",
    actor_id: "system",
    actor_name: "System",
    timestamp: dateStr(-6),
    metadata: { resources: "Computer Lab 1, Projector Set A" },
  },
  {
    _id: "log7",
    event_id: "e7",
    action: "EVENT_STARTED",
    actor_id: "u1",
    actor_name: "Arjun Mehta",
    timestamp: dateStr(0),
    metadata: { from_state: "APPROVED", to_state: "RUNNING" },
  },
  {
    _id: "log8",
    event_id: "e10",
    action: "HOD_REJECTED",
    actor_id: "u4",
    actor_name: "Dr. Sunita Patel",
    timestamp: dateStr(-1),
    metadata: {
      reason:
        "Does not align with academic calendar",
      from_state: "HOD_PENDING",
      to_state: "REJECTED",
    },
  },
  {
    _id: "log9",
    event_id: "e4",
    action: "HOD_APPROVED",
    actor_id: "u3",
    actor_name: "Dr. Ramesh Kumar",
    timestamp: dateStr(-1),
    metadata: { from_state: "HOD_PENDING", to_state: "DEAN_PENDING" },
  },
  {
    _id: "log10",
    event_id: "e5",
    action: "DEAN_APPROVED",
    actor_id: "u5",
    actor_name: "Prof. Vikram Singh",
    timestamp: dateStr(-2),
    metadata: { from_state: "DEAN_PENDING", to_state: "HEAD_PENDING" },
  },
]
