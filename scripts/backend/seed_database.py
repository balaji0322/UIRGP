"""
Database seed script for UIRGP.
Populates MongoDB with sample users, resources, events, and allocations.

Usage:
    python seed_database.py

Requires: pymongo, passlib[bcrypt]
"""

import asyncio
from datetime import datetime, timedelta, timezone
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

MONGO_URI = "mongodb://localhost:27017"
DB_NAME = "uirgp"


def now() -> datetime:
    return datetime.now(timezone.utc)


def future(days: int = 0, hours: int = 0) -> datetime:
    return now() + timedelta(days=days, hours=hours)


async def seed():
    client = AsyncIOMotorClient(MONGO_URI)
    db = client[DB_NAME]

    # Clear existing data
    for collection in ["users", "events", "resources", "allocations", "audit_logs"]:
        await db[collection].drop()

    print("Dropped existing collections.")

    # ---- Users ----
    users = [
        {
            "name": "Raj Patel",
            "email": "raj@university.edu",
            "password_hash": pwd_context.hash("password123"),
            "role": "EVENT_COORDINATOR",
            "department": "Computer Science",
            "school": "School of Engineering",
        },
        {
            "name": "Priya Sharma",
            "email": "priya@university.edu",
            "password_hash": pwd_context.hash("password123"),
            "role": "EVENT_COORDINATOR",
            "department": "Electronics",
            "school": "School of Engineering",
        },
        {
            "name": "Dr. Anand Kumar",
            "email": "anand@university.edu",
            "password_hash": pwd_context.hash("password123"),
            "role": "HOD",
            "department": "Computer Science",
            "school": "School of Engineering",
        },
        {
            "name": "Dr. Meera Joshi",
            "email": "meera@university.edu",
            "password_hash": pwd_context.hash("password123"),
            "role": "HOD",
            "department": "Electronics",
            "school": "School of Engineering",
        },
        {
            "name": "Prof. Suresh Iyer",
            "email": "suresh@university.edu",
            "password_hash": pwd_context.hash("password123"),
            "role": "DEAN",
            "department": "Administration",
            "school": "School of Engineering",
        },
        {
            "name": "Prof. Lakshmi Nair",
            "email": "lakshmi@university.edu",
            "password_hash": pwd_context.hash("password123"),
            "role": "DEAN",
            "department": "Administration",
            "school": "School of Sciences",
        },
        {
            "name": "Dr. Vikram Singh",
            "email": "vikram@university.edu",
            "password_hash": pwd_context.hash("password123"),
            "role": "INSTITUTIONAL_HEAD",
            "department": "Administration",
            "school": "University",
        },
        {
            "name": "Arjun Reddy",
            "email": "arjun@university.edu",
            "password_hash": pwd_context.hash("password123"),
            "role": "ADMIN_ITC",
            "department": "IT Center",
            "school": "University",
        },
    ]

    result = await db.users.insert_many(users)
    user_ids = [str(uid) for uid in result.inserted_ids]
    print(f"Inserted {len(user_ids)} users.")

    # ---- Resources ----
    resources = [
        {"name": "Main Auditorium", "type": "AUDITORIUM", "total_capacity": 500, "active_status": True, "location": "Block A, Ground Floor"},
        {"name": "Seminar Hall A", "type": "SEMINAR_HALL", "total_capacity": 200, "active_status": True, "location": "Block B, 1st Floor"},
        {"name": "Seminar Hall B", "type": "SEMINAR_HALL", "total_capacity": 150, "active_status": True, "location": "Block C, 2nd Floor"},
        {"name": "CS Lab 1", "type": "LABORATORY", "total_capacity": 60, "active_status": True, "location": "Block D, 3rd Floor", "department": "Computer Science"},
        {"name": "Electronics Lab", "type": "LABORATORY", "total_capacity": 50, "active_status": True, "location": "Block D, 2nd Floor", "department": "Electronics"},
        {"name": "Conference Room 1", "type": "CONFERENCE_ROOM", "total_capacity": 30, "active_status": True, "location": "Admin Block, 1st Floor"},
        {"name": "Sports Ground", "type": "SPORTS_GROUND", "total_capacity": 1000, "active_status": True, "location": "Campus Ground"},
        {"name": "Projector Set A", "type": "PROJECTOR", "total_capacity": 5, "active_status": True, "location": "AV Room"},
        {"name": "Sound System", "type": "SOUND_SYSTEM", "total_capacity": 3, "active_status": True, "location": "AV Room"},
        {"name": "Seminar Hall C", "type": "SEMINAR_HALL", "total_capacity": 100, "active_status": False, "location": "Block E, 1st Floor"},
    ]

    res_result = await db.resources.insert_many(resources)
    res_ids = [str(rid) for rid in res_result.inserted_ids]
    print(f"Inserted {len(res_ids)} resources.")

    # ---- Events ----
    events = [
        {
            "title": "Annual Tech Symposium",
            "description": "Annual department technology symposium with guest speakers.",
            "coordinator_id": user_ids[0],
            "department": "Computer Science",
            "school": "School of Engineering",
            "start_time": future(days=5, hours=9),
            "end_time": future(days=5, hours=17),
            "participants": 300,
            "requested_resources": [
                {"resource_id": res_ids[0], "requested_quantity": 300},
                {"resource_id": res_ids[7], "requested_quantity": 2},
            ],
            "state": "APPROVED",
            "rejection_reason": None,
            "approval_history": [
                {"role": "HOD", "approver_id": user_ids[2], "approver_name": "Dr. Anand Kumar", "action": "APPROVED", "timestamp": now().isoformat()},
                {"role": "DEAN", "approver_id": user_ids[4], "approver_name": "Prof. Suresh Iyer", "action": "APPROVED", "timestamp": now().isoformat()},
                {"role": "INSTITUTIONAL_HEAD", "approver_id": user_ids[6], "approver_name": "Dr. Vikram Singh", "action": "APPROVED", "timestamp": now().isoformat()},
            ],
            "created_at": now(),
            "updated_at": now(),
        },
        {
            "title": "Robotics Workshop",
            "description": "Hands-on robotics workshop for electronics students.",
            "coordinator_id": user_ids[1],
            "department": "Electronics",
            "school": "School of Engineering",
            "start_time": future(days=3, hours=10),
            "end_time": future(days=3, hours=16),
            "participants": 50,
            "requested_resources": [
                {"resource_id": res_ids[4], "requested_quantity": 50},
            ],
            "state": "HOD_PENDING",
            "rejection_reason": None,
            "approval_history": [],
            "created_at": now(),
            "updated_at": now(),
        },
        {
            "title": "AI/ML Conference",
            "description": "Inter-university AI and ML conference.",
            "coordinator_id": user_ids[0],
            "department": "Computer Science",
            "school": "School of Engineering",
            "start_time": future(days=10, hours=9),
            "end_time": future(days=10, hours=18),
            "participants": 200,
            "requested_resources": [
                {"resource_id": res_ids[1], "requested_quantity": 200},
                {"resource_id": res_ids[7], "requested_quantity": 3},
                {"resource_id": res_ids[8], "requested_quantity": 2},
            ],
            "state": "DEAN_PENDING",
            "rejection_reason": None,
            "approval_history": [
                {"role": "HOD", "approver_id": user_ids[2], "approver_name": "Dr. Anand Kumar", "action": "APPROVED", "timestamp": now().isoformat()},
            ],
            "created_at": now(),
            "updated_at": now(),
        },
        {
            "title": "Sports Day 2026",
            "description": "Annual sports day event.",
            "coordinator_id": user_ids[0],
            "department": "Computer Science",
            "school": "School of Engineering",
            "start_time": future(days=15, hours=7),
            "end_time": future(days=15, hours=18),
            "participants": 800,
            "requested_resources": [
                {"resource_id": res_ids[6], "requested_quantity": 800},
                {"resource_id": res_ids[8], "requested_quantity": 3},
            ],
            "state": "HEAD_PENDING",
            "rejection_reason": None,
            "approval_history": [
                {"role": "HOD", "approver_id": user_ids[2], "approver_name": "Dr. Anand Kumar", "action": "APPROVED", "timestamp": now().isoformat()},
                {"role": "DEAN", "approver_id": user_ids[4], "approver_name": "Prof. Suresh Iyer", "action": "APPROVED", "timestamp": now().isoformat()},
            ],
            "created_at": now(),
            "updated_at": now(),
        },
        {
            "title": "Code Sprint",
            "description": "24-hour competitive coding event.",
            "coordinator_id": user_ids[0],
            "department": "Computer Science",
            "school": "School of Engineering",
            "start_time": future(days=1, hours=8),
            "end_time": future(days=2, hours=8),
            "participants": 60,
            "requested_resources": [
                {"resource_id": res_ids[3], "requested_quantity": 60},
            ],
            "state": "DRAFT",
            "rejection_reason": None,
            "approval_history": [],
            "created_at": now(),
            "updated_at": now(),
        },
    ]

    ev_result = await db.events.insert_many(events)
    ev_ids = [str(eid) for eid in ev_result.inserted_ids]
    print(f"Inserted {len(ev_ids)} events.")

    # ---- Allocations (for APPROVED events) ----
    allocations = [
        {
            "event_id": ev_ids[0],
            "resource_id": res_ids[0],
            "start_time": future(days=5, hours=9),
            "end_time": future(days=5, hours=17),
            "allocated_quantity": 300,
        },
        {
            "event_id": ev_ids[0],
            "resource_id": res_ids[7],
            "start_time": future(days=5, hours=9),
            "end_time": future(days=5, hours=17),
            "allocated_quantity": 2,
        },
    ]

    await db.allocations.insert_many(allocations)
    print(f"Inserted {len(allocations)} allocations.")

    # ---- Audit Logs ----
    audit_logs = [
        {"event_id": ev_ids[0], "action": "EVENT_CREATED", "actor_id": user_ids[0], "actor_name": "Raj Patel", "timestamp": now(), "metadata": {}},
        {"event_id": ev_ids[0], "action": "SUBMITTED_FOR_APPROVAL", "actor_id": user_ids[0], "actor_name": "Raj Patel", "timestamp": now(), "metadata": {}},
        {"event_id": ev_ids[0], "action": "HOD_APPROVED", "actor_id": user_ids[2], "actor_name": "Dr. Anand Kumar", "timestamp": now(), "metadata": {}},
        {"event_id": ev_ids[0], "action": "DEAN_APPROVED", "actor_id": user_ids[4], "actor_name": "Prof. Suresh Iyer", "timestamp": now(), "metadata": {}},
        {"event_id": ev_ids[0], "action": "HEAD_APPROVED", "actor_id": user_ids[6], "actor_name": "Dr. Vikram Singh", "timestamp": now(), "metadata": {}},
        {"event_id": ev_ids[0], "action": "RESOURCES_ALLOCATED", "actor_id": "system", "actor_name": "System", "timestamp": now(), "metadata": {}},
    ]

    await db.audit_logs.insert_many(audit_logs)
    print(f"Inserted {len(audit_logs)} audit logs.")

    # ---- Create indexes ----
    await db.users.create_index("email", unique=True)
    await db.events.create_index("state")
    await db.events.create_index("coordinator_id")
    await db.events.create_index("department")
    await db.events.create_index("school")
    await db.allocations.create_index([("resource_id", 1), ("start_time", 1), ("end_time", 1)])
    await db.audit_logs.create_index([("event_id", 1)])
    await db.audit_logs.create_index([("timestamp", -1)])
    print("Created indexes.")

    print("\nSeed complete!")
    print(f"\nSample login credentials (all passwords: password123):")
    for u in users:
        print(f"  {u['role']:25s} -> {u['email']}")

    client.close()


if __name__ == "__main__":
    asyncio.run(seed())
