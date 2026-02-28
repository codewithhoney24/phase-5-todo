"""
Notification Service - Receives notifications from Kafka via Dapr
Listens to notification-events topic and sends notifications to users
"""
from fastapi import FastAPI, Request, BackgroundTasks
from fastapi.responses import JSONResponse
import logging
from typing import Dict, Any
from datetime import datetime

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Notification Service", version="1.0.0")

# In-memory notification storage
notifications_db = []


@app.get("/health")
def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "notification-service",
        "timestamp": datetime.now().isoformat()
    }


@app.get("/notifications")
def get_notifications():
    """Get all notifications"""
    return {
        "notifications": notifications_db,
        "count": len(notifications_db)
    }


@app.post("/dapr/subscribe/reminders")
async def subscribe_reminders(request: Request):
    """
    Dapr subscription endpoint for reminders topic
    Called by Dapr when a message is published to 'reminders' topic
    """
    try:
        # Get the message from Dapr
        body = await request.json()
        logger.info(f"📬 Received reminder from Dapr: {body}")
        
        # Extract reminder data
        reminder_data = body.get('data', body)
        task_id = reminder_data.get('task_id')
        user_id = reminder_data.get('user_id')
        reminder_type = reminder_data.get('reminder_type', 'general')
        due_date = reminder_data.get('due_date')
        
        # Create notification
        notification = {
            "id": len(notifications_db) + 1,
            "type": "reminder",
            "reminder_type": reminder_type,
            "task_id": task_id,
            "user_id": user_id,
            "due_date": due_date,
            "message": f"Reminder: Task #{task_id} is {reminder_type.replace('_', ' ')}",
            "timestamp": datetime.now().isoformat(),
            "read": False
        }
        
        # Store notification
        notifications_db.append(notification)
        
        logger.info(f"✅ Reminder stored: {notification['message']}")
        
        # TODO: Send actual notification (email, push, SMS)
        # await send_notification(user_id, notification)
        
        return JSONResponse(status_code=200, content={"success": True})
        
    except Exception as e:
        logger.error(f"❌ Error processing reminder: {e}")
        return JSONResponse(status_code=500, content={"success": False, "error": str(e)})


@app.post("/dapr/subscribe/notification-events")
async def subscribe_notification_events(request: Request):
    """
    Dapr subscription endpoint for notification-events topic
    Called by Dapr when a message is published to 'notification-events' topic
    """
    try:
        # Get the message from Dapr
        body = await request.json()
        logger.info(f"📬 Received notification event from Dapr: {body}")
        
        # Extract notification data
        notification_data = body.get('data', body)
        notification_type = notification_data.get('notification_type', 'general')
        message = notification_data.get('message')
        user_id = notification_data.get('user_id')
        task_id = notification_data.get('task_id')
        
        # Create notification
        notification = {
            "id": len(notifications_db) + 1,
            "type": "notification",
            "notification_type": notification_type,
            "user_id": user_id,
            "task_id": task_id,
            "message": message,
            "timestamp": datetime.now().isoformat(),
            "read": False
        }
        
        # Store notification
        notifications_db.append(notification)
        
        logger.info(f"✅ Notification stored: {notification['message']}")
        
        # TODO: Send actual notification based on type
        # if notification_type == 'email':
        #     await send_email(user_id, message)
        # elif notification_type == 'push':
        #     await send_push_notification(user_id, message)
        # elif notification_type == 'sms':
        #     await send_sms(user_id, message)
        
        return JSONResponse(status_code=200, content={"success": True})
        
    except Exception as e:
        logger.error(f"❌ Error processing notification: {e}")
        return JSONResponse(status_code=500, content={"success": False, "error": str(e)})


@app.post("/notifications/send")
async def send_notification(
    user_id: str,
    message: str,
    notification_type: str = "general",
    task_id: int = None
):
    """
    Manually send a notification (for testing)
    """
    notification = {
        "id": len(notifications_db) + 1,
        "type": "manual",
        "notification_type": notification_type,
        "user_id": user_id,
        "task_id": task_id,
        "message": message,
        "timestamp": datetime.now().isoformat(),
        "read": False
    }
    
    notifications_db.append(notification)
    
    logger.info(f"✅ Manual notification sent: {message}")
    
    return {"success": True, "notification": notification}


@app.delete("/notifications/{notification_id}")
async def delete_notification(notification_id: int):
    """Delete a notification"""
    global notifications_db
    initial_count = len(notifications_db)
    notifications_db = [n for n in notifications_db if n['id'] != notification_id]
    
    if len(notifications_db) < initial_count:
        return {"success": True, "message": "Notification deleted"}
    else:
        return {"success": False, "message": "Notification not found"}, 404


@app.delete("/notifications")
async def clear_notifications():
    """Clear all notifications"""
    global notifications_db
    count = len(notifications_db)
    notifications_db = []
    return {"success": True, "message": f"Cleared {count} notifications"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
