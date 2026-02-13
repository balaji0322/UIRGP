"""
UIRGP FastAPI Application Entry Point.

- Registers all routers
- Sets up CORS middleware
- Connects to MongoDB on startup
- Provides WebSocket endpoint for real-time updates
- Includes global exception handler
"""

import traceback
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import settings
from .database import connect_db, close_db
from .routers import auth_router, event_router, resource_router, audit_router
from .websocket_manager import ws_manager


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown lifecycle."""
    await connect_db()
    print(f"Connected to MongoDB: {settings.MONGO_DB_NAME}")
    yield
    await close_db()
    print("MongoDB connection closed.")


app = FastAPI(
    title=settings.APP_NAME,
    description="Unified Institutional Resource Governance Platform API",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS - allow frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---- Global Exception Handler ----
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Catch-all exception handler for structured JSON error responses."""
    if settings.DEBUG:
        traceback.print_exc()
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal server error.",
            "error": str(exc) if settings.DEBUG else "An unexpected error occurred.",
        },
    )


# ---- Register Routers ----
app.include_router(auth_router.router)
app.include_router(event_router.router)
app.include_router(resource_router.router)
app.include_router(audit_router.router)


# ---- WebSocket Endpoint ----
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint for real-time dashboard updates.
    Clients connect here to receive broadcasts about:
    - Event state changes
    - Resource allocations/deallocations
    - Resource maintenance toggles
    """
    await ws_manager.connect(websocket)
    try:
        while True:
            # Keep connection alive; we could also handle
            # client-to-server messages here if needed
            data = await websocket.receive_text()
            # Echo back as acknowledgement
            await websocket.send_text(f"ack:{data}")
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)


# ---- Health Check ----
@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "websocket_connections": ws_manager.active_count,
    }
