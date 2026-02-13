"""
MongoDB async connection using Motor.
Provides the database handle and index creation.
"""

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo import ASCENDING, DESCENDING

from .config import settings

_client: AsyncIOMotorClient | None = None
_db: AsyncIOMotorDatabase | None = None


async def connect_db() -> None:
    """Initialize the Motor client and create indexes."""
    global _client, _db
    _client = AsyncIOMotorClient(settings.MONGO_URI)
    _db = _client[settings.MONGO_DB_NAME]

    # Create indexes for performance (idempotent)
    await _db.users.create_index("email", unique=True)
    await _db.events.create_index([("state", ASCENDING)])
    await _db.events.create_index([("coordinator_id", ASCENDING)])
    await _db.events.create_index([("department", ASCENDING)])
    await _db.events.create_index([("school", ASCENDING)])
    await _db.allocations.create_index([("resource_id", ASCENDING)])
    await _db.allocations.create_index([
        ("resource_id", ASCENDING),
        ("start_time", ASCENDING),
        ("end_time", ASCENDING),
    ])
    await _db.audit_logs.create_index([("event_id", ASCENDING)])
    await _db.audit_logs.create_index([("timestamp", DESCENDING)])


async def close_db() -> None:
    """Close the Motor client."""
    global _client
    if _client:
        _client.close()


def get_db() -> AsyncIOMotorDatabase:
    """Return the database handle. Must be called after connect_db()."""
    if _db is None:
        raise RuntimeError("Database not initialized. Call connect_db() first.")
    return _db


def get_client() -> AsyncIOMotorClient:
    """Return the Motor client for transaction sessions."""
    if _client is None:
        raise RuntimeError("Database not initialized. Call connect_db() first.")
    return _client
