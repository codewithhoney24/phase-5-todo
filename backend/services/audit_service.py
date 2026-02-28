"""
Audit/Logs Service - Receives audit events from Kafka via Dapr
Logs all task events for compliance and tracking
"""
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
import logging
from typing import Dict, Any, Optional
from datetime import datetime
from enum import Enum

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Audit Service", version="1.0.0")

# In-memory audit log storage
audit_logs_db = []


class EventType(str, Enum):
    """Event types for audit logging"""
    TASK_CREATED = "task_created"
    TASK_UPDATED = "task_updated"
    TASK_DELETED = "task_deleted"
    TASK_COMPLETED = "task_completed"
    USER_LOGIN = "user_login"
    USER_LOGOUT = "user_logout"
    REMINDER_SENT = "reminder_sent"
    NOTIFICATION_SENT = "notification_sent"


@app.get("/health")
def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "audit-service",
        "timestamp": datetime.now().isoformat()
    }


@app.get("/audit-logs")
def get_audit_logs(
    entity_type: Optional[str] = None,
    user_id: Optional[str] = None,
    limit: int = 100
):
    """
    Get audit logs with optional filtering
    
    Args:
        entity_type: Filter by entity type (task, user, etc.)
        user_id: Filter by user ID
        limit: Maximum number of logs to return
    """
    filtered_logs = audit_logs_db
    
    if entity_type:
        filtered_logs = [log for log in filtered_logs if log.get('entity_type') == entity_type]
    
    if user_id:
        filtered_logs = [log for log in filtered_logs if log.get('user_id') == user_id]
    
    # Return most recent first
    filtered_logs = sorted(filtered_logs, key=lambda x: x.get('timestamp', ''), reverse=True)
    
    return {
        "audit_logs": filtered_logs[:limit],
        "total_count": len(filtered_logs),
        "returned_count": min(limit, len(filtered_logs))
    }


@app.post("/dapr/subscribe/task-events")
async def subscribe_task_events(request: Request):
    """
    Dapr subscription endpoint for task-events topic
    Called by Dapr when a message is published to 'task-events' topic
    """
    try:
        # Get the message from Dapr
        body = await request.json()
        logger.info(f"📝 Received task event from Dapr: {body}")
        
        # Extract event data
        event_data = body.get('data', body)
        event_type = event_data.get('event_type', 'unknown')
        task_id = event_data.get('task_id')
        user_id = event_data.get('user_id')
        task_data = event_data.get('data', {})
        timestamp = event_data.get('timestamp', datetime.now().isoformat())
        
        # Create audit log entry
        audit_log = {
            "id": len(audit_logs_db) + 1,
            "event_type": f"task_{event_type}",
            "entity_type": "task",
            "entity_id": task_id,
            "user_id": user_id,
            "action": event_type.upper(),
            "description": f"Task {event_type}: {task_data.get('title', 'N/A')}",
            "metadata": {
                "task_data": task_data,
                "event_type": event_type
            },
            "timestamp": timestamp,
            "source": "task-events"
        }
        
        # Store audit log
        audit_logs_db.append(audit_log)
        
        logger.info(f"✅ Audit log created: {audit_log['description']}")
        
        return JSONResponse(status_code=200, content={"success": True})
        
    except Exception as e:
        logger.error(f"❌ Error processing task event: {e}")
        return JSONResponse(status_code=500, content={"success": False, "error": str(e)})


@app.post("/dapr/subscribe/audit-events")
async def subscribe_audit_events(request: Request):
    """
    Dapr subscription endpoint for audit-events topic
    Called by Dapr when a message is published to 'audit-events' topic
    """
    try:
        # Get the message from Dapr
        body = await request.json()
        logger.info(f"📝 Received audit event from Dapr: {body}")
        
        # Extract audit data
        audit_data = body.get('data', body)
        event_type = audit_data.get('event_type', 'unknown')
        entity_type = audit_data.get('entity_type', 'unknown')
        entity_id = audit_data.get('entity_id')
        action = audit_data.get('action', 'UNKNOWN')
        user_id = audit_data.get('user_id')
        metadata = audit_data.get('metadata', {})
        timestamp = audit_data.get('timestamp', datetime.now().isoformat())
        
        # Create audit log entry
        audit_log = {
            "id": len(audit_logs_db) + 1,
            "event_type": event_type,
            "entity_type": entity_type,
            "entity_id": entity_id,
            "user_id": user_id,
            "action": action,
            "description": f"{entity_type.capitalize()} {action.lower()} by user {user_id}",
            "metadata": metadata,
            "timestamp": timestamp,
            "source": "audit-events"
        }
        
        # Store audit log
        audit_logs_db.append(audit_log)
        
        logger.info(f"✅ Audit log created: {audit_log['description']}")
        
        return JSONResponse(status_code=200, content={"success": True})
        
    except Exception as e:
        logger.error(f"❌ Error processing audit event: {e}")
        return JSONResponse(status_code=500, content={"success": False, "error": str(e)})


@app.post("/audit-logs/log")
async def create_audit_log(
    event_type: str,
    entity_type: str,
    entity_id: int,
    action: str,
    user_id: str,
    description: Optional[str] = None,
    metadata: Optional[Dict[str, Any]] = None
):
    """
    Manually create an audit log entry (for testing)
    """
    audit_log = {
        "id": len(audit_logs_db) + 1,
        "event_type": event_type,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "user_id": user_id,
        "action": action,
        "description": description or f"{entity_type} {action.lower()} by user {user_id}",
        "metadata": metadata or {},
        "timestamp": datetime.now().isoformat(),
        "source": "manual"
    }
    
    audit_logs_db.append(audit_log)
    
    logger.info(f"✅ Manual audit log created: {audit_log['description']}")
    
    return {"success": True, "audit_log": audit_log}


@app.delete("/audit-logs/{audit_log_id}")
async def delete_audit_log(audit_log_id: int):
    """Delete an audit log entry"""
    global audit_logs_db
    initial_count = len(audit_logs_db)
    audit_logs_db = [log for log in audit_logs_db if log['id'] != audit_log_id]
    
    if len(audit_logs_db) < initial_count:
        return {"success": True, "message": "Audit log deleted"}
    else:
        return {"success": False, "message": "Audit log not found"}, 404


@app.get("/audit-logs/stats")
def get_audit_stats():
    """Get audit log statistics"""
    total_logs = len(audit_logs_db)
    
    # Count by entity type
    by_entity = {}
    for log in audit_logs_db:
        entity_type = log.get('entity_type', 'unknown')
        by_entity[entity_type] = by_entity.get(entity_type, 0) + 1
    
    # Count by user
    by_user = {}
    for log in audit_logs_db:
        user_id = log.get('user_id', 'unknown')
        by_user[user_id] = by_user.get(user_id, 0) + 1
    
    # Count by event type
    by_event = {}
    for log in audit_logs_db:
        event_type = log.get('event_type', 'unknown')
        by_event[event_type] = by_event.get(event_type, 0) + 1
    
    return {
        "total_logs": total_logs,
        "by_entity_type": by_entity,
        "by_user": by_user,
        "by_event_type": by_event
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8004)
