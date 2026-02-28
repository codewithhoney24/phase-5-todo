from fastapi import APIRouter, Depends, HTTPException
from typing import List, Optional
from sqlmodel import Session, select, func
from models.finance_task import FinanceTask, FinanceTaskCreate, FinanceTaskUpdate, FinanceTaskRead, PriorityEnum
from core.database import get_db
from core.security import get_current_user
from services.recurring_task_service import process_completed_recurring_task
from services.kafka_producer import KafkaProducerService
from datetime import datetime


router = APIRouter()


@router.get("/tasks", response_model=List[FinanceTaskRead])
async def get_tasks(
    user_id: str,
    current_user: str = Depends(get_current_user),
    session: Session = Depends(get_db),
    status: Optional[str] = None,
    priority: Optional[PriorityEnum] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: Optional[str] = "created_at",
    sort_order: Optional[str] = "desc",
    due_after: Optional[datetime] = None,
    due_before: Optional[datetime] = None,
    tags: Optional[str] = None  # Comma-separated tags
):
    """
    Get tasks with filtering, sorting, and search capabilities
    """
    # Verify that the authenticated user matches the requested user_id
    if current_user != user_id:
        raise HTTPException(status_code=403, detail="Access denied: Cannot access another user's resources")

    # Build query with filters
    query = select(FinanceTask).where(FinanceTask.user_id == user_id)

    # Apply filters
    if status:
        query = query.where(FinanceTask.status == status)
    if priority:
        query = query.where(FinanceTask.priority == priority)
    if category:
        query = query.where(FinanceTask.category == category)
    if due_after:
        query = query.where(FinanceTask.due_date >= due_after)
    if due_before:
        query = query.where(FinanceTask.due_date <= due_before)
    
    # Apply search (search in title and description)
    if search:
        search_pattern = f"%{search}%"
        query = query.where(
            FinanceTask.title.ilike(search_pattern) | 
            FinanceTask.description.ilike(search_pattern)
        )
    
    # Apply tags filter (if tags provided)
    if tags:
        tag_list = [tag.strip() for tag in tags.split(',')]
        for tag in tag_list:
            # Since tags are stored as JSON, we need to search within the JSON string
            query = query.where(FinanceTask.tags.contains(tag))

    # Apply sorting
    if sort_by == "due_date":
        if sort_order == "desc":
            query = query.order_by(FinanceTask.due_date.desc())
        else:
            query = query.order_by(FinanceTask.due_date.asc())
    elif sort_by == "priority":
        if sort_order == "desc":
            query = query.order_by(FinanceTask.priority.desc())
        else:
            query = query.order_by(FinanceTask.priority.asc())
    elif sort_by == "created_at":
        if sort_order == "desc":
            query = query.order_by(FinanceTask.created_at.desc())
        else:
            query = query.order_by(FinanceTask.created_at.asc())
    else:  # Default sort by created_at desc
        query = query.order_by(FinanceTask.created_at.desc())

    tasks = session.exec(query).all()
    
    return tasks


@router.post("/tasks", response_model=FinanceTaskRead)
async def create_task(
    user_id: str,
    task_data: FinanceTaskCreate,
    current_user: str = Depends(get_current_user),
    session: Session = Depends(get_db)
):
    """
    Create a new task with advanced features
    """
    # Verify that the authenticated user matches the requested user_id
    if current_user != user_id:
        raise HTTPException(status_code=403, detail="Access denied: Cannot access another user's resources")

    # Create task instance
    task = FinanceTask(
        user_id=user_id,
        title=task_data.title,
        description=task_data.description,
        category=task_data.category,
        amount=task_data.amount,
        priority=task_data.priority,
        due_date=task_data.due_date,
        remind_at=task_data.remind_at,
        recurrence_pattern=task_data.recurrence_pattern,
        status="pending"
    )

    # Set tags if provided
    if task_data.tags:
        task.set_tags(task_data.tags)

    # Add to database
    session.add(task)
    session.commit()
    session.refresh(task)

    # Publish event to Kafka via Dapr
    await KafkaProducerService.publish_task_event("created", task.dict(), user_id)
    await KafkaProducerService.publish_task_update_event("create", task.dict(), user_id)

    # If reminder is set, schedule it using Dapr Jobs API
    if task.remind_at:
        await KafkaProducerService.schedule_reminder_with_dapr_jobs(
            str(task.id), 
            user_id, 
            task.remind_at.isoformat(), 
            task.title
        )

    return task


@router.get("/tasks/{task_id}", response_model=FinanceTaskRead)
async def get_task(
    user_id: str,
    task_id: int,
    current_user: str = Depends(get_current_user),
    session: Session = Depends(get_db)
):
    """
    Get a specific task by ID
    """
    # Verify that the authenticated user matches the requested user_id
    if current_user != user_id:
        raise HTTPException(status_code=403, detail="Access denied: Cannot access another user's resources")

    task = session.get(FinanceTask, task_id)
    if not task or task.user_id != user_id:
        raise HTTPException(status_code=404, detail="Task not found")

    return task


@router.put("/tasks/{task_id}", response_model=FinanceTaskRead)
async def update_task(
    user_id: str,
    task_id: int,
    task_data: FinanceTaskUpdate,
    current_user: str = Depends(get_current_user),
    session: Session = Depends(get_db)
):
    """
    Update a specific task
    """
    # Verify that the authenticated user matches the requested user_id
    if current_user != user_id:
        raise HTTPException(status_code=403, detail="Access denied: Cannot access another user's resources")

    task = session.get(FinanceTask, task_id)
    if not task or task.user_id != user_id:
        raise HTTPException(status_code=404, detail="Task not found")

    # Store old values for audit
    old_values = task.dict()

    # Update task fields
    update_data = task_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        if field == "tags" and value is not None:
            task.set_tags(value)
        else:
            setattr(task, field, value)

    task.updated_at = datetime.utcnow()

    session.add(task)
    session.commit()
    session.refresh(task)

    # Publish event to Kafka via Dapr
    await KafkaProducerService.publish_task_event("updated", task.dict(), user_id, old_values=old_values)
    await KafkaProducerService.publish_task_update_event("update", task.dict(), user_id)

    # If reminder is updated, reschedule it using Dapr Jobs API
    if task.remind_at:
        await KafkaProducerService.schedule_reminder_with_dapr_jobs(
            str(task.id), 
            user_id, 
            task.remind_at.isoformat(), 
            task.title
        )

    return task


@router.delete("/tasks/{task_id}")
async def delete_task(
    user_id: str,
    task_id: int,
    current_user: str = Depends(get_current_user),
    session: Session = Depends(get_db)
):
    """
    Delete a specific task
    """
    # Verify that the authenticated user matches the requested user_id
    if current_user != user_id:
        raise HTTPException(status_code=403, detail="Access denied: Cannot access another user's resources")

    task = session.get(FinanceTask, task_id)
    if not task or task.user_id != user_id:
        raise HTTPException(status_code=404, detail="Task not found")

    # Store old values for audit
    old_values = task.dict()

    session.delete(task)
    session.commit()

    # Publish event to Kafka via Dapr
    await KafkaProducerService.publish_task_event("deleted", old_values, user_id, old_values=old_values)
    await KafkaProducerService.publish_task_update_event("delete", old_values, user_id)

    return {"message": "Task deleted successfully"}


@router.post("/tasks/{task_id}/complete")
async def complete_task(
    user_id: str,
    task_id: int,
    current_user: str = Depends(get_current_user),
    session: Session = Depends(get_db)
):
    """
    Mark a task as completed
    """
    # Verify that the authenticated user matches the requested user_id
    if current_user != user_id:
        raise HTTPException(status_code=403, detail="Access denied: Cannot access another user's resources")

    task = session.get(FinanceTask, task_id)
    if not task or task.user_id != user_id:
        raise HTTPException(status_code=404, detail="Task not found")

    # Store old values for audit
    old_values = task.dict()

    task.completed = True
    task.status = "completed"
    task.updated_at = datetime.utcnow()

    session.add(task)
    session.commit()
    session.refresh(task)

    # Publish event to Kafka via Dapr
    await KafkaProducerService.publish_task_event("completed", task.dict(), user_id, old_values=old_values)
    await KafkaProducerService.publish_task_update_event("complete", task.dict(), user_id)

    # If this is a recurring task, create the next occurrence
    if task.recurrence_pattern.value != "none":
        await process_completed_recurring_task(task.id)

    return {"message": "Task marked as completed", "task": task}