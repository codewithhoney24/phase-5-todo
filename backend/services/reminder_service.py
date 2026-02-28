"""
Service for handling reminder functionality
"""
import asyncio
from datetime import datetime
from typing import Optional
from sqlmodel import Session, select
from models.finance_task import FinanceTask
from core.database import engine
import httpx


async def schedule_reminder(task_id: int, remind_at: datetime, user_id: str):
    """
    Schedule a reminder using Dapr Jobs API
    """
    # This function would normally call the Dapr Jobs API to schedule a reminder
    # For now, we'll simulate the scheduling by checking if reminder time has arrived
    delay_seconds = (remind_at - datetime.now()).total_seconds()
    
    if delay_seconds > 0:
        await asyncio.sleep(delay_seconds)
        await trigger_reminder(task_id, user_id)


async def trigger_reminder(task_id: int, user_id: str):
    """
    Trigger a reminder by publishing to the reminders topic via Dapr
    """
    # Publish reminder event to Kafka via Dapr pub/sub
    reminder_payload = {
        "task_id": task_id,
        "user_id": user_id,
        "timestamp": datetime.now().isoformat()
    }
    
    # Call Dapr pub/sub to publish to reminders topic
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "http://localhost:3500/v1.0/publish/kafka-pubsub/reminders",
                json=reminder_payload
            )
            
            if response.status_code == 200:
                print(f"Reminder triggered successfully for task {task_id}")
            else:
                print(f"Failed to trigger reminder for task {task_id}: {response.text}")
                
    except Exception as e:
        print(f"Error triggering reminder for task {task_id}: {str(e)}")


async def check_and_schedule_reminders():
    """
    Check for tasks that need reminders scheduled and schedule them
    This would typically run periodically or be triggered by a scheduler
    """
    with Session(engine) as session:
        # Get all tasks that have a remind_at time in the future and haven't been reminded yet
        statement = select(FinanceTask).where(
            FinanceTask.remind_at > datetime.now(),
            FinanceTask.completed == False
        )
        tasks = session.exec(statement).all()
        
        for task in tasks:
            # Schedule the reminder
            await schedule_reminder(task.id, task.remind_at, task.user_id)