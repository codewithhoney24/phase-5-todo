from fastapi import FastAPI, BackgroundTasks, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Dict, Any
from contextlib import asynccontextmanager
import asyncio
import json
import httpx
import os
import logging
from datetime import datetime, timedelta

# Setup logging
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager for startup and shutdown events"""
    # Startup
    global next_task_id, DAPR_ACTOR_AVAILABLE

    # Initialize Dapr Kafka producer (optional)
    try:
        await init_dapr_producer()
        logger.info("✅ Dapr Kafka producer initialized")
    except Exception as e:
        logger.warning(f"⚠️ Dapr Kafka producer not available: {e}")

    # Register Dapr Actor (optional)
    if dapr_actor is not None:
        try:
            from actors.reminder_actor import ReminderActor
            await dapr_actor.register_actor(ReminderActor)
            DAPR_ACTOR_AVAILABLE = True
            logger.info("✅ ReminderActor registered with Dapr")
        except Exception as e:
            logger.warning(f"⚠️ Failed to register ReminderActor: {e}. Actor endpoints will not be available.")
            DAPR_ACTOR_AVAILABLE = False
    else:
        logger.info("ℹ️ Dapr Actor not initialized. Actor endpoints will not be available.")
        DAPR_ACTOR_AVAILABLE = False

    # Initialize with some sample tasks
    sample_tasks = [
        Task(id=1, title="Setup Dapr", description="Configure Dapr for the application", completed=True, priority="high"),
        Task(id=2, title="Implement Kafka Integration", description="Connect to Kafka for event streaming", due_date="2026-02-20", priority="high"),
        Task(id=3, title="Deploy to Minikube", description="Deploy the application to Minikube", due_date="2026-02-25", priority="medium", tags=["deployment"]),
    ]

    for task in sample_tasks:
        tasks_db.append(task)

    next_task_id = 4

    yield

    # Shutdown
    try:
        await close_dapr_producer()
    except Exception:
        pass

app = FastAPI(title="Finance Todo AI Chatbot - Backend API", version="1.0.0", lifespan=lifespan)

# CORS configuration - allow frontend to access backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8080",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dapr Actor setup - optional (backend works without Dapr)
DAPR_ENABLED = os.getenv("DAPR_ENABLED", "true").lower() == "true"
dapr_actor = None
DAPR_ACTOR_AVAILABLE = False

try:
    if DAPR_ENABLED:
        from dapr.ext.fastapi import DaprActor
        from actors.reminder_actor import ReminderActor
        
        # Initialize Dapr Actor with FastAPI
        dapr_actor = DaprActor(app)
        logger.info("✅ Dapr Actor extension initialized")
    else:
        logger.info("ℹ️ Dapr disabled via DAPR_ENABLED environment variable")
except ImportError as e:
    logger.warning(f"⚠️ Dapr not available: {e}. Backend will run without Dapr Actors.")
except Exception as e:
    logger.warning(f"⚠️ Dapr initialization error: {e}. Backend will run without Dapr Actors.")

# Import background task helper
from background_tasks import publish_to_dapr

# Background tasks manager
background_tasks = BackgroundTasks()

# Include authentication routes
from api.auth import router as auth_router
app.include_router(auth_router, prefix="/auth", tags=["authentication"])

# Import Dapr Kafka producer service
from services.kafka_producer import (
    init_dapr_producer,
    close_dapr_producer,
    publish_task_event,
    publish_reminder_event,
    publish_task_update
)

# Kafka/Dapr configuration
DAPR_HTTP_PORT = os.getenv("DAPR_HTTP_PORT", 3500)
# In Kubernetes, Dapr sidecar runs on localhost within the same pod
# Use 127.0.0.1 for reliable connection
DAPR_HOST = os.getenv("DAPR_HOST", "127.0.0.1")
DAPR_BASE_URL = f"http://{DAPR_HOST}:{DAPR_HTTP_PORT}"

class Task(BaseModel):
    id: Optional[int] = None
    title: str
    description: Optional[str] = None
    completed: bool = False
    due_date: Optional[str] = None
    priority: Optional[str] = "medium"  # low, medium, high
    tags: Optional[list] = []
    recurring: Optional[bool] = False
    recurrence_pattern: Optional[str] = None  # daily, weekly, monthly
    user_id: Optional[str] = "default_user"

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    completed: Optional[bool] = None
    due_date: Optional[str] = None
    priority: Optional[str] = None
    tags: Optional[list] = None

class ReminderRequest(BaseModel):
    """Request model for creating a reminder"""
    task_id: str
    message: str
    due_time: str  # ISO format datetime when task is due
    reminder_time: Optional[str] = None  # ISO format datetime when reminder should fire

# In-memory storage for tasks (in a real app, use a database)
tasks_db = []
next_task_id = 1

from core.database import Base, engine

# Create all database tables
Base.metadata.create_all(bind=engine)

# Startup and shutdown events are now handled in lifespan context manager

@app.get("/")
def read_root():
    return {
        "message": "Finance Todo AI Chatbot Backend API", 
        "version": "Phase 5 - Advanced Cloud Deployment with Dapr Kafka",
        "dapr_enabled": DAPR_ENABLED,
        "dapr_actor_available": DAPR_ACTOR_AVAILABLE
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy", 
        "timestamp": datetime.now().isoformat(),
        "dapr_actor_available": DAPR_ACTOR_AVAILABLE
    }

@app.get("/tasks")
def get_tasks():
    return {"tasks": tasks_db}

@app.get("/tasks/{task_id}")
def get_task(task_id: int):
    task = next((t for t in tasks_db if t.id == task_id), None)
    if task is None:
        return {"error": "Task not found"}, 404
    return {"task": task}

@app.post("/tasks")
async def create_task(task: Task, background_tasks: BackgroundTasks):
    global next_task_id

    print(f"📝 Creating task: {task.title}")

    # Assign ID and add to DB
    task.id = next_task_id
    next_task_id += 1
    tasks_db.append(task)

    print(f"✅ Task created with ID: {task.id}")

    # Publish event to Kafka via Dapr pub/sub
    background_tasks.add_task(
        publish_task_event,
        "created",
        task.dict(),
        task.id,
        task.user_id or "default_user"
    )

    # Publish task update for real-time sync
    background_tasks.add_task(
        publish_task_update,
        "create",
        task.dict(),
        task.id,
        task.user_id or "default_user"
    )

    # If task has a due date, schedule a reminder
    if task.due_date:
        background_tasks.add_task(schedule_reminder, task)

    # If task is recurring, schedule the next occurrence
    if task.recurring and task.recurrence_pattern:
        background_tasks.add_task(schedule_next_occurrence, task)

    return {"task": task}

@app.put("/tasks/{task_id}")
async def update_task(task_id: int, task_update: TaskUpdate, background_tasks: BackgroundTasks):
    task = next((t for t in tasks_db if t.id == task_id), None)
    if task is None:
        return {"error": "Task not found"}, 404

    # Update task fields
    for field, value in task_update.dict(exclude_unset=True).items():
        setattr(task, field, value)

    # Publish event to Kafka via Dapr
    background_tasks.add_task(
        publish_task_event,
        "updated",
        task.dict(),
        task.id,
        task.user_id or "default_user"
    )

    # Publish task update for real-time sync
    background_tasks.add_task(
        publish_task_update,
        "update",
        task.dict(),
        task.id,
        task.user_id or "default_user"
    )

    return {"task": task}

@app.delete("/tasks/{task_id}")
async def delete_task(task_id: int, background_tasks: BackgroundTasks):
    task = next((t for t in tasks_db if t.id == task_id), None)
    if task is None:
        return {"error": "Task not found"}, 404

    tasks_db.remove(task)

    # Publish event to Kafka via Dapr
    background_tasks.add_task(
        publish_task_event,
        "deleted",
        task.dict(),
        task.id,
        task.user_id or "default_user"
    )

    # Publish task update for real-time sync
    background_tasks.add_task(
        publish_task_update,
        "delete",
        task.dict(),
        task.id,
        task.user_id or "default_user"
    )

    return {"message": "Task deleted successfully"}

@app.post("/tasks/{task_id}/complete")
async def complete_task(task_id: int, background_tasks: BackgroundTasks):
    task = next((t for t in tasks_db if t.id == task_id), None)
    if task is None:
        return {"error": "Task not found"}, 404

    task.completed = True

    # Publish event to Kafka via Dapr
    background_tasks.add_task(
        publish_task_event,
        "completed",
        task.dict(),
        task.id,
        task.user_id or "default_user"
    )

    # Publish task update for real-time sync
    background_tasks.add_task(
        publish_task_update,
        "complete",
        task.dict(),
        task.id,
        task.user_id or "default_user"
    )

    # If task is recurring, schedule the next occurrence
    if task.recurring and task.recurrence_pattern:
        background_tasks.add_task(schedule_next_occurrence, task)

    return {"task": task}

# Background task functions
async def schedule_reminder(task: Task):
    """Schedule a reminder for a task with a due date"""
    try:
        # Calculate when to send the reminder (1 hour before due date)
        due_datetime = datetime.fromisoformat(task.due_date.replace('Z', '+00:00'))
        reminder_time = due_datetime - timedelta(hours=1)

        # Publish reminder event via Dapr producer
        await publish_reminder_event(
            task_id=task.id,
            title=task.title,
            user_id=task.user_id or "default_user",
            due_at=task.due_date,
            remind_at=reminder_time.isoformat()
        )

        print(f"✅ Scheduled reminder for task {task.id}")
    except Exception as e:
        print(f"❌ Error scheduling reminder: {e}")

async def schedule_next_occurrence(task: Task):
    """Schedule the next occurrence of a recurring task"""
    try:
        # This would typically be handled by a separate recurring task service
        # For now, we'll just publish an event indicating a new task should be created
        recurrence_payload = {
            "original_task_id": task.id,
            "recurrence_pattern": task.recurrence_pattern,
            "last_completed": datetime.now().isoformat(),
            "user_id": task.user_id or "default_user"
        }

        # Publish to task-events topic
        await publish_task_event("recurring_scheduled", recurrence_payload, task.id, task.user_id or "default_user")

        print(f"✅ Scheduled next occurrence for task {task.id}")
    except Exception as e:
        print(f"❌ Error scheduling next occurrence: {e}")

# ============================================
# Dapr Actor Reminder Endpoints
# ============================================
# These endpoints provide REST API access to Dapr Actors for reminder management

@app.post("/reminders", tags=["reminders"])
async def create_reminder(reminder: ReminderRequest):
    """
    Create a reminder using Dapr Actor.

    The ReminderActor is uniquely identified by task_id and manages
    the reminder lifecycle with state persistence in PostgreSQL.

    Args:
        reminder: ReminderRequest containing task_id, message, due_time, and optional reminder_time

    Returns:
        JSON response with reminder creation status
    """
    # Check if Dapr Actor is available
    if not DAPR_ACTOR_AVAILABLE or dapr_actor is None:
        return JSONResponse(
            status_code=503,
            content={
                "success": False,
                "message": "Dapr Actor service is not available. Start Dapr sidecar to use this endpoint.",
                "hint": "Run: dapr run --app-id backend --app-port 8001 -- python -m uvicorn main:app --host 0.0.0.0 --port 8001"
            }
        )
    
    try:
        logger.info(f"📋 Creating reminder for task {reminder.task_id}")

        # Invoke Dapr Actor via HTTP
        result = await dapr_actor.invoke_method(
            actor_type="ReminderActor",
            actor_id=reminder.task_id,
            method="set_reminder",
            data={
                "task_id": reminder.task_id,
                "message": reminder.message,
                "due_time": reminder.due_time,
                "reminder_time": reminder.reminder_time
            }
        )

        if result.get("success"):
            logger.info(f"✅ Reminder created successfully for task {reminder.task_id}")
            return JSONResponse(
                status_code=201,
                content={
                    "success": True,
                    "message": "Reminder created successfully",
                    "data": result
                }
            )
        else:
            logger.error(f"❌ Failed to create reminder: {result.get('error')}")
            return JSONResponse(
                status_code=500,
                content={
                    "success": False,
                    "message": "Failed to create reminder",
                    "error": result.get("error")
                }
            )

    except Exception as e:
        logger.error(f"❌ Error creating reminder: {e}")
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "message": "Internal server error",
                "error": str(e)
            }
        )

@app.get("/reminders/{task_id}", tags=["reminders"])
async def get_reminder(task_id: str):
    """
    Retrieve a reminder using Dapr Actor.

    Args:
        task_id: The task identifier

    Returns:
        JSON response with reminder data
    """
    # Check if Dapr Actor is available
    if not DAPR_ACTOR_AVAILABLE or dapr_actor is None:
        return JSONResponse(
            status_code=503,
            content={
                "success": False,
                "message": "Dapr Actor service is not available. Start Dapr sidecar to use this endpoint.",
                "hint": "Run: dapr run --app-id backend --app-port 8001 -- python -m uvicorn main:app --host 0.0.0.0 --port 8001"
            }
        )
    
    try:
        logger.info(f"📋 Retrieving reminder for task {task_id}")

        # Invoke Dapr Actor to get reminder
        result = await dapr_actor.invoke_method(
            actor_type="ReminderActor",
            actor_id=task_id,
            method="get_reminder"
        )

        if result.get("success"):
            logger.info(f"✅ Reminder retrieved successfully for task {task_id}")
            return JSONResponse(
                status_code=200,
                content={
                    "success": True,
                    "data": result
                }
            )
        else:
            logger.warning(f"⚠️ Reminder not found for task {task_id}")
            return JSONResponse(
                status_code=404,
                content={
                    "success": False,
                    "message": "Reminder not found",
                    "error": result.get("error")
                }
            )

    except Exception as e:
        logger.error(f"❌ Error getting reminder: {e}")
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "message": "Internal server error",
                "error": str(e)
            }
        )

@app.delete("/reminders/{task_id}", tags=["reminders"])
async def delete_reminder(task_id: str):
    """
    Delete a reminder using Dapr Actor.

    Args:
        task_id: The task identifier

    Returns:
        JSON response with deletion status
    """
    # Check if Dapr Actor is available
    if not DAPR_ACTOR_AVAILABLE or dapr_actor is None:
        return JSONResponse(
            status_code=503,
            content={
                "success": False,
                "message": "Dapr Actor service is not available. Start Dapr sidecar to use this endpoint.",
                "hint": "Run: dapr run --app-id backend --app-port 8001 -- python -m uvicorn main:app --host 0.0.0.0 --port 8001"
            }
        )
    
    try:
        logger.info(f"🗑️ Deleting reminder for task {task_id}")

        # Invoke Dapr Actor to delete reminder
        result = await dapr_actor.invoke_method(
            actor_type="ReminderActor",
            actor_id=task_id,
            method="delete_reminder"
        )

        if result.get("success"):
            logger.info(f"✅ Reminder deleted successfully for task {task_id}")
            return JSONResponse(
                status_code=200,
                content={
                    "success": True,
                    "message": "Reminder deleted successfully",
                    "data": result
                }
            )
        else:
            logger.error(f"❌ Failed to delete reminder: {result.get('error')}")
            return JSONResponse(
                status_code=500,
                content={
                    "success": False,
                    "message": "Failed to delete reminder",
                    "error": result.get("error")
                }
            )

    except Exception as e:
        logger.error(f"❌ Error deleting reminder: {e}")
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "message": "Internal server error",
                "error": str(e)
            }
        )

@app.post("/reminders/{task_id}/fire", tags=["reminders"])
async def fire_reminder(task_id: str):
    """
    Manually trigger a reminder (for testing purposes).

    In production, reminders are automatically fired by Dapr timers.

    Args:
        task_id: The task identifier

    Returns:
        JSON response with fire status
    """
    # Check if Dapr Actor is available
    if not DAPR_ACTOR_AVAILABLE or dapr_actor is None:
        return JSONResponse(
            status_code=503,
            content={
                "success": False,
                "message": "Dapr Actor service is not available. Start Dapr sidecar to use this endpoint.",
                "hint": "Run: dapr run --app-id backend --app-port 8001 -- python -m uvicorn main:app --host 0.0.0.0 --port 8001"
            }
        )
    
    try:
        logger.info(f"🔔 Manually firing reminder for task {task_id}")

        # Invoke Dapr Actor to fire reminder
        result = await dapr_actor.invoke_method(
            actor_type="ReminderActor",
            actor_id=task_id,
            method="fire_reminder"
        )

        if result.get("success"):
            logger.info(f"✅ Reminder fired successfully for task {task_id}")
            return JSONResponse(
                status_code=200,
                content={
                    "success": True,
                    "message": "Reminder fired",
                    "data": result
                }
            )
        else:
            logger.error(f"❌ Failed to fire reminder: {result.get('error')}")
            return JSONResponse(
                status_code=500,
                content={
                    "success": False,
                    "message": "Failed to fire reminder",
                    "error": result.get("error")
                }
            )

    except Exception as e:
        logger.error(f"❌ Error firing reminder: {e}")
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "message": "Internal server error",
                "error": str(e)
            }
        )

@app.get("/reminders", tags=["reminders"])
async def list_all_reminders():
    """
    List all active reminders (debug endpoint).

    Note: This is a simplified implementation. In production,
    you would query the state store directly for all reminders.

    Returns:
        JSON response with list of reminders
    """
    # Check if Dapr Actor is available
    if not DAPR_ACTOR_AVAILABLE or dapr_actor is None:
        return JSONResponse(
            status_code=503,
            content={
                "success": False,
                "message": "Dapr Actor service is not available.",
                "dapr_actor_available": DAPR_ACTOR_AVAILABLE
            }
        )
    
    # This is a placeholder - in production you'd query the state store
    return JSONResponse(
        status_code=200,
        content={
            "success": True,
            "message": "Use individual GET /reminders/{task_id} to retrieve specific reminders",
            "note": "Dapr Actors are accessed by their unique ID (task_id)"
        }
    )

# ============================================
# Dapr Subscription Endpoints
# ============================================
# These endpoints receive events from Dapr pub/sub
# Dapr delivers messages to these endpoints based on subscription configurations

@app.post("/dapr/subscribe/task-events")
async def handle_task_events_subscription(request: Request):
    """
    Dapr subscription endpoint for task-events topic
    Receives all task events from Kafka via Dapr pub/sub
    """
    try:
        body = await request.json()

        # Dapr sends the event data in the 'data' field
        event_data = body.get('data', body)  # Handle both wrapped and unwrapped data

        event_type = event_data.get("event_type")
        task_id = event_data.get("task_id")
        user_id = event_data.get("user_id")
        task_data = event_data.get("task_data", {})

        print(f"📨 Received task event: {event_type} for task {task_id} by user {user_id}")

        # Process the event based on type
        if event_type == "created":
            print(f"   Task created: {task_data.get('title', 'Untitled')}")
        elif event_type == "updated":
            print(f"   Task updated: {task_data.get('title', 'Untitled')}")
        elif event_type == "completed":
            print(f"   Task completed: {task_data.get('title', 'Untitled')}")
        elif event_type == "deleted":
            print(f"   Task deleted: {task_id}")

        return JSONResponse(
            status_code=200,
            content={"status": "SUCCESS", "message": f"Task event {event_type} processed"}
        )
    except Exception as e:
        print(f"❌ Error handling task event subscription: {e}")
        return JSONResponse(
            status_code=500,
            content={"status": "ERROR", "message": str(e)}
        )

@app.post("/dapr/subscribe/reminders")
async def handle_reminders_subscription(request: Request):
    """
    Dapr subscription endpoint for reminders topic
    Receives reminder events from Kafka via Dapr pub/sub
    """
    try:
        body = await request.json()
        event_data = body.get('data', body)

        task_id = event_data.get("task_id")
        title = event_data.get("title")
        user_id = event_data.get("user_id")
        due_at = event_data.get("due_at")

        print(f"📨 Received reminder: Task {task_id} - {title} due at {due_at}")

        # In a real implementation, this would trigger notification delivery
        # via email, SMS, push notification, etc.

        return JSONResponse(
            status_code=200,
            content={"status": "SUCCESS", "message": f"Reminder processed for task {task_id}"}
        )
    except Exception as e:
        print(f"❌ Error handling reminder subscription: {e}")
        return JSONResponse(
            status_code=500,
            content={"status": "ERROR", "message": str(e)}
        )

@app.post("/dapr/subscribe/audit-events")
async def handle_audit_events_subscription(request: Request):
    """
    Dapr subscription endpoint for audit-events topic
    Receives all audit events for logging purposes
    """
    try:
        body = await request.json()
        event_data = body.get('data', body)

        event_type = event_data.get("event_type")
        task_id = event_data.get("task_id")
        user_id = event_data.get("user_id")
        timestamp = event_data.get("timestamp")

        print(f"📋 Audit event: {event_type} for task {task_id} by user {user_id} at {timestamp}")

        # In a real implementation, this would write to an audit log database

        return JSONResponse(
            status_code=200,
            content={"status": "SUCCESS", "message": f"Audit event {event_type} logged"}
        )
    except Exception as e:
        print(f"❌ Error handling audit event subscription: {e}")
        return JSONResponse(
            status_code=500,
            content={"status": "ERROR", "message": str(e)}
        )

@app.post("/dapr/subscribe/notification-events")
async def handle_notification_events_subscription(request: Request):
    """
    Dapr subscription endpoint for notification-events topic
    Receives notification events from Kafka via Dapr pub/sub
    """
    try:
        body = await request.json()
        event_data = body.get('data', body)

        notification_type = event_data.get("notification_type")
        message = event_data.get("message")
        user_id = event_data.get("user_id")

        print(f"🔔 Notification [{notification_type}] for user {user_id}: {message}")

        # In a real implementation, this would deliver the notification
        # to the user via their preferred channel

        return JSONResponse(
            status_code=200,
            content={"status": "SUCCESS", "message": f"Notification {notification_type} processed"}
        )
    except Exception as e:
        print(f"❌ Error handling notification subscription: {e}")
        return JSONResponse(
            status_code=500,
            content={"status": "ERROR", "message": str(e)}
        )

@app.post("/dapr/subscribe/task-updates")
async def handle_task_updates_subscription(request: Request):
    """
    Dapr subscription endpoint for task-updates topic
    Receives task update events for real-time synchronization
    """
    try:
        body = await request.json()
        event_data = body.get('data', body)

        operation = event_data.get("operation")
        task_id = event_data.get("task_id")
        user_id = event_data.get("user_id")

        print(f"🔄 Task update [{operation}] for task {task_id} by user {user_id}")

        # In a real implementation, this would broadcast to connected WebSocket clients

        return JSONResponse(
            status_code=200,
            content={"status": "SUCCESS", "message": f"Task update {operation} processed"}
        )
    except Exception as e:
        print(f"❌ Error handling task update subscription: {e}")
        return JSONResponse(
            status_code=500,
            content={"status": "ERROR", "message": str(e)}
        )

# Additional endpoints for advanced features
@app.get("/tasks/search")
def search_tasks(query: str):
    """Search tasks by title or description with Dapr logging"""
    results = []
    for task in tasks_db:
        if query.lower() in task.title.lower() or (task.description and query.lower() in task.description.lower()):
            results.append(task)

    # Log search event via Dapr (in background)
    background_tasks.add_task(
        publish_to_dapr,
        "search_performed",
        {
            "search_query": query,
            "results_count": len(results)
        }
    )
    print(f"🔍 Search: '{query}' - {len(results)} results")

    return {"tasks": results, "count": len(results), "query": query}

@app.get("/tasks/filter")
def filter_tasks(completed: Optional[bool] = None, priority: Optional[str] = None, tag: Optional[str] = None):
    """Filter tasks by various criteria with Dapr logging"""
    results = tasks_db[:]

    if completed is not None:
        results = [t for t in results if t.completed == completed]

    if priority:
        results = [t for t in results if t.priority == priority]

    if tag:
        results = [t for t in results if tag in t.tags]

    # Log filter event via Dapr (in background)
    background_tasks.add_task(
        publish_to_dapr,
        "filter_applied",
        {
            "filters": {
                "completed": completed,
                "priority": priority,
                "tag": tag
            },
            "results_count": len(results)
        }
    )
    print(f"🎯 Filter: completed={completed}, priority={priority}, tag={tag} - {len(results)} results")

    return {"tasks": results, "count": len(results), "filters": {"completed": completed, "priority": priority, "tag": tag}}


@app.get("/tasks/sort")
def sort_tasks(by: str = "id", order: str = "asc"):
    """Sort tasks by various fields with Dapr logging"""
    reverse = order == "desc"

    if by == "id":
        sorted_tasks = sorted(tasks_db, key=lambda t: t.id, reverse=reverse)
    elif by == "title":
        sorted_tasks = sorted(tasks_db, key=lambda t: t.title.lower(), reverse=reverse)
    elif by == "priority":
        priority_order = {"low": 0, "medium": 1, "high": 2, "urgent": 3}
        sorted_tasks = sorted(tasks_db, key=lambda t: priority_order.get(t.priority.lower(), 1), reverse=reverse)
    elif by == "due_date":
        sorted_tasks = sorted(tasks_db, key=lambda t: t.due_date or "", reverse=reverse)
    elif by == "created_at":
        sorted_tasks = sorted(tasks_db, key=lambda t: t.created_at or "", reverse=reverse)
    else:
        sorted_tasks = tasks_db[:]  # Default order

    # Log sort event via Dapr (in background)
    background_tasks.add_task(
        publish_to_dapr,
        "sort_applied",
        {
            "sort_by": by,
            "sort_order": order,
            "tasks_count": len(sorted_tasks)
        }
    )
    print(f"📊 Sort: by={by}, order={order} - {len(sorted_tasks)} tasks")

    return {"tasks": sorted_tasks, "count": len(sorted_tasks), "sort": {"by": by, "order": order}}

# Dapr configuration endpoint (for debugging)
@app.get("/dapr/config")
def get_dapr_config():
    """Get Dapr configuration for debugging"""
    return {
        "dapr_host": DAPR_HOST,
        "dapr_http_port": DAPR_HTTP_PORT,
        "dapr_base_url": DAPR_BASE_URL,
        "pubsub_name": "kafka-pubsub",
        "dapr_enabled": DAPR_ENABLED,
        "dapr_actor_available": DAPR_ACTOR_AVAILABLE
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
