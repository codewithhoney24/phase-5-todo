from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import uuid

app = FastAPI(title="Audit Service", version="1.0.0")

class AuditLog(BaseModel):
    id: str
    user_id: str
    task_id: str
    event_type: str  # 'created', 'updated', 'completed', 'deleted', 'reminder_sent', etc.
    old_values: Optional[dict] = None
    new_values: Optional[dict] = None
    timestamp: str = datetime.now().isoformat()
    source_service: str = "unknown"

# In-memory storage for audit logs (would use Neon DB in production)
audit_logs_db = {}

class AuditService:
    @staticmethod
    async def store_audit_log(audit_log: AuditLog):
        """Store audit log in database"""
        user_id = audit_log.user_id
        if user_id not in audit_logs_db:
            audit_logs_db[user_id] = []
        audit_logs_db[user_id].append(audit_log)
        print(f"Audit log stored for user {user_id}: {audit_log.event_type} on task {audit_log.task_id}")

    @staticmethod
    async def get_audit_logs_for_task(user_id: str, task_id: str) -> List[AuditLog]:
        """Get all audit logs for a specific task"""
        if user_id not in audit_logs_db:
            return []
        
        task_logs = [log for log in audit_logs_db[user_id] if log.task_id == task_id]
        return task_logs

    @staticmethod
    async def get_audit_logs_for_user(user_id: str, limit: int = 50) -> List[AuditLog]:
        """Get audit logs for a user with optional limit"""
        if user_id not in audit_logs_db:
            return []
        
        # Return most recent logs first
        user_logs = sorted(audit_logs_db[user_id], key=lambda x: x.timestamp, reverse=True)
        return user_logs[:limit]

# Dapr subscription endpoint for consuming task events
@app.post("/dapr/subscribe/task-events")
async def handle_task_event_subscription(event: dict):
    """Handle task events from Kafka via Dapr pub/sub for audit logging"""
    try:
        event_type = event.get("data", {}).get("event_type")
        task_data = event.get("data", {}).get("task_data", {})
        user_id = event.get("data", {}).get("user_id")
        task_id = event.get("data", {}).get("task_id")
        
        if not user_id or not task_data:
            return {"error": "Missing user_id or task_data"}
        
        # Create audit log entry
        audit_log = AuditLog(
            id=str(uuid.uuid4()),
            user_id=user_id,
            task_id=task_id or task_data.get("id"),
            event_type=event_type,
            old_values=event.get("data", {}).get("old_values"),
            new_values=event.get("data", {}).get("new_values"),
            source_service="chat-api"
        )
        
        # Store the audit log
        await AuditService.store_audit_log(audit_log)
        
        return {
            "status": "SUCCESS", 
            "message": f"Audit log created for {event_type} event on task {task_id}",
            "audit_log_id": audit_log.id
        }
    except Exception as e:
        print(f"Error handling task event subscription for audit: {str(e)}")
        return {"status": "ERROR", "message": str(e)}

# Dapr subscription endpoint for consuming reminder events
@app.post("/dapr/subscribe/reminders")
async def handle_reminder_event_subscription(event: dict):
    """Handle reminder events from Kafka via Dapr pub/sub for audit logging"""
    try:
        task_id = event.get("data", {}).get("task_id")
        user_id = event.get("data", {}).get("user_id")
        title = event.get("data", {}).get("title")
        
        if not user_id or not task_id:
            return {"error": "Missing user_id or task_id"}
        
        # Create audit log for reminder event
        audit_log = AuditLog(
            id=str(uuid.uuid4()),
            user_id=user_id,
            task_id=task_id,
            event_type="reminder_triggered",
            new_values={"title": title},
            source_service="notification-service"
        )
        
        # Store the audit log
        await AuditService.store_audit_log(audit_log)
        
        return {
            "status": "SUCCESS", 
            "message": f"Audit log created for reminder event on task {task_id}",
            "audit_log_id": audit_log.id
        }
    except Exception as e:
        print(f"Error handling reminder event subscription for audit: {str(e)}")
        return {"status": "ERROR", "message": str(e)}

# API endpoint to get audit logs for a task
@app.get("/api/users/{user_id}/tasks/{task_id}/audit-logs")
async def get_task_audit_logs(user_id: str, task_id: str):
    """Get all audit logs for a specific task"""
    audit_logs = await AuditService.get_audit_logs_for_task(user_id, task_id)
    
    return {
        "task_id": task_id,
        "audit_logs": [log.dict() for log in audit_logs]
    }

# API endpoint to get audit logs for a user
@app.get("/api/users/{user_id}/audit-logs")
async def get_user_audit_logs(user_id: str, limit: int = 50):
    """Get audit logs for a user with optional limit"""
    audit_logs = await AuditService.get_audit_logs_for_user(user_id, limit)
    
    return {
        "user_id": user_id,
        "audit_logs": [log.dict() for log in audit_logs]
    }

# API endpoint to get all audit logs (admin endpoint)
@app.get("/api/audit-logs")
async def get_all_audit_logs(limit: int = 100):
    """Get all audit logs across all users (admin endpoint)"""
    all_logs = []
    for user_logs in audit_logs_db.values():
        all_logs.extend(user_logs)
    
    # Sort by timestamp, most recent first
    all_logs.sort(key=lambda x: x.timestamp, reverse=True)
    
    return {
        "audit_logs": [log.dict() for log in all_logs[:limit]]
    }

# Health check endpoint
@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "audit-service"}

# Initialize the audit logs database
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8003)