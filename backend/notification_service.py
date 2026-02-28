from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Dict, List, Optional
import asyncio
import json
from datetime import datetime
import uuid

app = FastAPI(title="Notification Service", version="1.0.0")

# Notification model
class Notification(BaseModel):
    id: str
    user_id: str
    message: str
    task_id: Optional[str] = None
    task_title: Optional[str] = None
    notification_type: str  # 'reminder', 'due_date', 'recurring_task', 'urgent', etc.
    is_read: bool = False
    created_at: str = datetime.now().isoformat()

# In-memory storage for notifications (would use Neon DB in production)
notifications_db: Dict[str, List[Notification]] = {}

# WebSocket connections
active_connections: Dict[str, List[WebSocket]] = {}

class NotificationService:
    @staticmethod
    async def store_notification(notification: Notification):
        """Store notification in database"""
        user_id = notification.user_id
        if user_id not in notifications_db:
            notifications_db[user_id] = []
        notifications_db[user_id].append(notification)
        print(f"Stored notification for user {user_id}: {notification.message}")

    @staticmethod
    async def broadcast_to_user(user_id: str, message: dict):
        """Broadcast notification to all connected websockets for a user"""
        if user_id in active_connections:
            for connection in active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except:
                    # Remove disconnected connections
                    active_connections[user_id].remove(connection)

    @staticmethod
    async def get_unread_count(user_id: str) -> int:
        """Get count of unread notifications for a user"""
        if user_id not in notifications_db:
            return 0
        return len([n for n in notifications_db[user_id] if not n.is_read])

# WebSocket endpoint for real-time notifications
@app.websocket("/ws/notifications/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    await websocket.accept()
    
    if user_id not in active_connections:
        active_connections[user_id] = []
    active_connections[user_id].append(websocket)
    
    try:
        while True:
            # Keep connection alive
            data = await websocket.receive_text()
            # Process any commands from frontend if needed
    except WebSocketDisconnect:
        active_connections[user_id].remove(websocket)
        if not active_connections[user_id]:
            del active_connections[user_id]

# Dapr subscription endpoint for consuming reminder events
@app.post("/dapr/subscribe/reminders")
async def handle_reminder_subscription(event: dict):
    """Handle reminder events from Kafka via Dapr pub/sub"""
    try:
        # Extract reminder data from event
        task_id = event.get("data", {}).get("task_id")
        task_title = event.get("data", {}).get("title")
        user_id = event.get("data", {}).get("user_id")
        due_at = event.get("data", {}).get("due_at")
        remind_at = event.get("data", {}).get("remind_at")
        
        if not user_id or not task_title:
            return JSONResponse({"error": "Missing user_id or task_title"}, status_code=400)
        
        # Create notification
        notification = Notification(
            id=str(uuid.uuid4()),
            user_id=user_id,
            message=f"⏰ Reminder: {task_title} is due soon!",
            task_id=task_id,
            task_title=task_title,
            notification_type="reminder"
        )
        
        # Store notification
        await NotificationService.store_notification(notification)
        
        # Broadcast to connected clients
        await NotificationService.broadcast_to_user(user_id, {
            "type": "notification",
            "data": notification.dict()
        })
        
        return {"status": "SUCCESS", "message": f"Reminder notification processed for user {user_id}"}
    except Exception as e:
        print(f"Error handling reminder subscription: {str(e)}")
        return {"status": "ERROR", "message": str(e)}

# Dapr subscription endpoint for consuming task events (for recurring tasks, overdue, etc.)
@app.post("/dapr/subscribe/task-events")
async def handle_task_event_subscription(event: dict):
    """Handle task events from Kafka via Dapr pub/sub"""
    try:
        event_type = event.get("data", {}).get("event_type")
        task_data = event.get("data", {}).get("task_data", {})
        user_id = event.get("data", {}).get("user_id")
        task_id = event.get("data", {}).get("task_id")
        
        if not user_id or not task_data:
            return JSONResponse({"error": "Missing user_id or task_data"}, status_code=400)
        
        notification_type = ""
        message = ""
        
        if event_type == "created" and task_data.get("recurrence_pattern") and task_data["recurrence_pattern"] != "NONE":
            notification_type = "recurring_task"
            message = f"🔄 Recurring task created: {task_data.get('title', 'Untitled task')}"
        elif event_type == "due_soon":
            notification_type = "due_date"
            message = f"📅 Task due soon: {task_data.get('title', 'Untitled task')}"
        elif event_type == "overdue":
            notification_type = "overdue"
            message = f"⚠️ Overdue task: {task_data.get('title', 'Untitled task')}"
        elif task_data.get("priority") == "URGENT":
            notification_type = "urgent"
            message = f"🚨 URGENT: {task_data.get('title', 'Untitled task')}"
        else:
            # Not a notification-worthy event
            return {"status": "IGNORED", "message": "Event not requiring notification"}
        
        # Create notification
        notification = Notification(
            id=str(uuid.uuid4()),
            user_id=user_id,
            message=message,
            task_id=task_id,
            task_title=task_data.get("title"),
            notification_type=notification_type
        )
        
        # Store notification
        await NotificationService.store_notification(notification)
        
        # Broadcast to connected clients
        await NotificationService.broadcast_to_user(user_id, {
            "type": "notification",
            "data": notification.dict()
        })
        
        return {"status": "SUCCESS", "message": f"Task event notification processed for user {user_id}"}
    except Exception as e:
        print(f"Error handling task event subscription: {str(e)}")
        return {"status": "ERROR", "message": str(e)}

# API endpoint to get notifications for a user
@app.get("/api/users/{user_id}/notifications")
async def get_notifications(user_id: str):
    """Get all notifications for a user"""
    if user_id not in notifications_db:
        return {"notifications": [], "unread_count": 0}
    
    user_notifications = notifications_db[user_id]
    unread_count = await NotificationService.get_unread_count(user_id)
    
    return {
        "notifications": [n.dict() for n in user_notifications],
        "unread_count": unread_count
    }

# API endpoint to mark notification as read
@app.put("/api/notifications/{notification_id}/read")
async def mark_notification_as_read(notification_id: str):
    """Mark a notification as read"""
    for user_notifications in notifications_db.values():
        for notification in user_notifications:
            if notification.id == notification_id:
                notification.is_read = True
                return {"status": "SUCCESS", "message": "Notification marked as read"}
    
    return JSONResponse({"error": "Notification not found"}, status_code=404)

# API endpoint to get unread notification count
@app.get("/api/users/{user_id}/notifications/unread")
async def get_unread_notifications_count(user_id: str):
    """Get count of unread notifications for a user"""
    unread_count = await NotificationService.get_unread_count(user_id)
    return {"unread_count": unread_count}

# Health check endpoint
@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "notification-service"}