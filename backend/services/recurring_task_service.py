"""
Service for handling recurring tasks functionality
"""
import asyncio
from datetime import datetime, timedelta
from typing import List, Optional
from sqlmodel import Session, select
from models.finance_task import FinanceTask, RecurrencePatternEnum
from core.database import engine


async def create_next_occurrence(task: FinanceTask) -> Optional[FinanceTask]:
    """
    Creates the next occurrence of a recurring task based on the recurrence pattern
    """
    if task.recurrence_pattern == RecurrencePatternEnum.NONE:
        return None

    # Calculate next due date based on recurrence pattern
    next_due_date = calculate_next_occurrence(task.due_date, task.recurrence_pattern)
    
    # Create new task with same properties but updated due date
    new_task = FinanceTask(
        user_id=task.user_id,
        title=task.title,
        description=task.description,
        category=task.category,
        amount=task.amount,
        priority=task.priority,
        tags=task.tags,
        due_date=next_due_date,
        remind_at=calculate_reminder_time(next_due_date, task.remind_at, task.due_date) if task.remind_at else None,
        recurrence_pattern=task.recurrence_pattern,
        recurrence_parent_id=task.id if task.recurrence_parent_id is None else task.recurrence_parent_id,  # Maintain original parent
        status="pending"
    )
    
    # Save to database
    with Session(engine) as session:
        session.add(new_task)
        session.commit()
        session.refresh(new_task)
    
    return new_task


def calculate_next_occurrence(current_due_date: Optional[datetime], pattern: RecurrencePatternEnum) -> Optional[datetime]:
    """
    Calculates the next occurrence date based on the recurrence pattern
    """
    if not current_due_date:
        return None
        
    if pattern == RecurrencePatternEnum.DAILY:
        return current_due_date + timedelta(days=1)
    elif pattern == RecurrencePatternEnum.WEEKLY:
        return current_due_date + timedelta(weeks=1)
    elif pattern == RecurrencePatternEnum.MONTHLY:
        # Add approximately one month (handle month-end edge cases)
        if current_due_date.month == 12:
            next_month = 1
            next_year = current_due_date.year + 1
        else:
            next_month = current_due_date.month + 1
            next_year = current_due_date.year
            
        # Handle case where day doesn't exist in next month (e.g., Jan 31 -> Feb 31)
        next_day = min(current_due_date.day, 28)  # Conservative approach
        return current_due_date.replace(year=next_year, month=next_month, day=next_day)
    elif pattern == RecurrencePatternEnum.YEARLY:
        return current_due_date.replace(year=current_due_date.year + 1)
    else:
        return None


def calculate_reminder_time(next_due_date: Optional[datetime], original_reminder: Optional[datetime], original_due_date: Optional[datetime]) -> Optional[datetime]:
    """
    Calculates the reminder time for the next occurrence based on the offset from the original due date
    """
    if not next_due_date or not original_reminder or not original_due_date:
        return None
    
    # Calculate the time difference between original due date and reminder
    time_diff = original_due_date - original_reminder
    
    # Apply the same time difference to the next occurrence
    return next_due_date - time_diff


async def process_completed_recurring_task(task_id: int):
    """
    Process a completed recurring task and create the next occurrence if applicable
    """
    with Session(engine) as session:
        task = session.get(FinanceTask, task_id)
        if not task or task.recurrence_pattern == RecurrencePatternEnum.NONE:
            return
        
        # Create the next occurrence
        await create_next_occurrence(task)