"""
WebSocket connection manager for real-time state synchronization.
Broadcasts event state changes to all connected dashboard clients.
"""

import json
from typing import Any

from fastapi import WebSocket


class ConnectionManager:
    """Manages active WebSocket connections and broadcasts messages."""

    def __init__(self) -> None:
        self._active: list[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self._active.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        if websocket in self._active:
            self._active.remove(websocket)

    async def broadcast(self, event_type: str, data: dict[str, Any]) -> None:
        """
        Broadcast a JSON message to all connected clients.
        Automatically removes disconnected clients.
        """
        message = json.dumps({"type": event_type, "data": data})
        disconnected = []
        for ws in self._active:
            try:
                await ws.send_text(message)
            except Exception:
                disconnected.append(ws)
        for ws in disconnected:
            self.disconnect(ws)

    @property
    def active_count(self) -> int:
        return len(self._active)


# Singleton instance
ws_manager = ConnectionManager()
