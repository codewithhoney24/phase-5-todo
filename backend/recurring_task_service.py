from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timedelta
from enum import Enum
import uuid
import asyncio

app = FastAPI(title="Recurring Task Service", version="1.0.0")

class RecurrencePattern(str, Enum):
    NONE = "NONE"
    DAILY = "DAILY"
    WEEKLY = "WEEKLY"
    MONTHLY = "MONTHLY"
    YEARLY = "YEARLY"

class Task(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    category: str
    amount: Optional[float] = None
    completed: bool = False
    status: str = "pending"  # Added status field
    priority: str = "MEDIUM"
    tags: List[str] = []
    due_date: Optional[str] = None
    recurrence_pattern: RecurrencePattern = RecurrencePattern.NONE
    recurrence_parent_id: Optional[str] = None
    user_id: str
    created_at: str = datetime.now().isoformat()

# In-memory storage for tasks (would use Neon DB in production)
tasks_db = {}

class RecurringTaskService:
    @staticmethod
    async def calculate_next_occurrence(task: Task) -> Optional[str]:
        """Calculate the next occurrence date based on recurrence pattern"""
        if task.recurrence_pattern == RecurrencePattern.NONE:
            return None
            
        current_due_date = datetime.fromisoformat(task.due_date) if task.due_date else datetime.now()
        
        if task.recurrence_pattern == RecurrencePattern.DAILY:
            next_date = current_due_date + timedelta(days=1)
        elif task.recurrence_pattern == RecurrencePattern.WEEKLY:
            next_date = current_due_date + timedelta(weeks=1)
        elif task.recurrence_pattern == RecurrencePattern.MONTHLY:
            # Add one month (handle month-end edge cases)
            if current_due_date.month == 12:
                next_date = current_due_date.replace(year=current_due_date.year + 1, month=1)
            else:
                next_date = current_due_date.replace(month=current_due_date.month + 1)
        elif task.recurrence_pattern == RecurrencePattern.YEARLY:
            next_date = current_due_date.replace(year=current_due_date.year + 1)
        else:
            return None
            
        return next_date.isoformat()

    @staticmethod
    async def create_next_occurrence(task: Task) -> Optional[Task]:
        """Create the next occurrence of a recurring task"""
        if task.recurrence_pattern == RecurrencePattern.NONE:
            return None
            
        next_due_date = await RecurringTaskService.calculate_next_occurrence(task)
        if not next_due_date:
            return None
            
        # Create new task with same properties but updated due date
        new_task = Task(
            id=str(uuid.uuid4()),
            title=task.title,
            description=task.description,
            category=task.category,
            amount=task.amount,
            completed=False,
            status="pending",  # Set status to pending for new occurrences
            priority=task.priority,
            tags=task.tags,
            due_date=next_due_date,
            recurrence_pattern=task.recurrence_pattern,
            recurrence_parent_id=task.recurrence_parent_id or task.id,  # Maintain original parent
            user_id=task.user_id,
            created_at=datetime.now().isoformat()
        )
        
        # Store in database
        if new_task.user_id not in tasks_db:
            tasks_db[new_task.user_id] = []
        tasks_db[new_task.user_id].append(new_task)
        
        print(f"Created next occurrence of task {task.title} for user {task.user_id} with due date {next_due_date}")
        
        # Publish event to Kafka via Dapr
        await publish_task_event("created", new_task.dict(), new_task.user_id)
        
        return new_task

    @staticmethod
    async def process_completed_recurring_task(task_id: str, user_id: str):
        """Process a completed recurring task and create the next occurrence"""
        if user_id not in tasks_db:
            return None
            
        # Find the completed task
        completed_task = None
        for task in tasks_db[user_id]:
            if task.id == task_id:
                completed_task = task
                break
                
        if not completed_task or completed_task.recurrence_pattern == RecurrencePattern.NONE:
            return None
            
        # Create the next occurrence
        next_task = await RecurringTaskService.create_next_occurrence(completed_task)
        return next_task

# Dapr subscription endpoint for consuming task events
@app.post("/dapr/subscribe/task-events")
async def handle_task_event_subscription(event: dict):
    """Handle task events from Kafka via Dapr pub/sub"""
    try:
        event_type = event.get("data", {}).get("event_type")
        task_data = event.get("data", {}).get("task_data", {})
        user_id = event.get("data", {}).get("user_id")
        task_id = event.get("data", {}).get("task_id")
        
        if not user_id or not task_data:
            return {"error": "Missing user_id or task_data"}
        
        # Convert task_data to Task object
        task = Task(**task_data)
        
        # Only process completed events for recurring tasks
        if event_type == "completed" and task.recurrence_pattern != RecurrencePattern.NONE:
            # Create next occurrence
            next_task = await RecurringTaskService.process_completed_recurring_task(task_id, user_id)
            
            if next_task:
                return {
                    "status": "SUCCESS", 
                    "message": f"Next occurrence created for recurring task {task.title}",
                    "next_task_id": next_task.id
                }
            else:
                return {
                    "status": "SUCCESS",
                    "message": f"Task {task.title} completed, but no next occurrence needed"
                }
        
        # Store the task in our local DB if it's a new recurring task
        if event_type == "created" and task.recurrence_pattern != RecurrencePattern.NONE:
            if user_id not in tasks_db:
                tasks_db[user_id] = []
            tasks_db[user_id].append(task)
        
        return {"status": "PROCESSED", "event_type": event_type}
    except Exception as e:
        print(f"Error handling task event subscription: {str(e)}")
        return {"status": "ERROR", "message": str(e)}

# API endpoint to get recurring tasks for a user
@app.get("/api/users/{user_id}/recurring-tasks")
async def get_recurring_tasks(user_id: str):
    """Get all recurring tasks for a user"""
    if user_id not in tasks_db:
        return {"recurring_tasks": []}
    
    recurring_tasks = [task for task in tasks_db[user_id] if task.recurrence_pattern != RecurrencePattern.NONE]
    
    return {"recurring_tasks": [task.dict() for task in recurring_tasks]}

# API endpoint to create a recurring task manually (for testing)
@app.post("/api/tasks/recurring")
async def create_recurring_task(task: Task):
    """Create a recurring task manually (for testing purposes)"""
    if task.recurrence_pattern == RecurrencePattern.NONE:
        raise HTTPException(status_code=400, detail="Task must have a recurrence pattern")
    
    if task.user_id not in tasks_db:
        tasks_db[task.user_id] = []
    
    tasks_db[task.user_id].append(task)
    
    # Publish event to Kafka via Dapr
    await publish_task_event("created", task.dict(), task.user_id)
    
    return {"status": "SUCCESS", "message": f"Recurring task {task.title} created", "task_id": task.id}

# Health check endpoint
@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "recurring-task-service"}

# Placeholder function for publishing events to Kafka via Dapr
async def publish_task_event(event_type: str, task_data: dict, user_id: str):
    """Placeholder for publishing task events to Kafka via Dapr pub/sub"""
    # This would use Dapr's pub/sub API to publish to Kafka
    print(f"Publishing {event_type} event for task {task_data.get('id')} to Kafka")
    pass