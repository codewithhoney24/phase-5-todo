"""
Reminder Actor for Finance Todo AI Chatbot

This Dapr Actor manages task reminders with state persistence.
Each actor instance is uniquely identified by a task_id and handles
reminder lifecycle operations for that specific task.
"""

import logging
import json
from datetime import datetime
from typing import Optional, Dict, Any

from dapr.actor import Actor, ActorInterface, actormethod

logger = logging.getLogger(__name__)


class ReminderActor(ActorInterface, Actor):
    """
    Dapr Actor for managing task reminders.

    Each actor instance is uniquely identified by a task_id.
    The actor persists reminder state using the configured state store (PostgreSQL).
    """

    # Actor type name - must match the registration name
    ACTOR_TYPE_NAME = "ReminderActor"

    # State key for storing reminder data
    STATE_KEY = "reminder_data"

    # Timer name for reminder trigger
    REMINDER_TIMER_NAME = "reminderTrigger"

    def __init__(self, ctx, actor_id: str):
        """
        Initialize the ReminderActor.

        Args:
            ctx: Actor runtime context
            actor_id: Unique identifier for this actor instance (task_id)
        """
        super().__init__(ctx, actor_id)
        self._actor_id = actor_id
        logger.info(f"ReminderActor initialized for task_id: {actor_id}")

    async def _on_activate(self) -> None:
        """
        Called when the actor is activated.
        Use this for initialization logic.
        """
        logger.info(f"✅ ReminderActor activated for task_id: {self._actor_id}")

    async def _on_deactivate(self) -> None:
        """
        Called when the actor is deactivated.
        Use this for cleanup logic.
        """
        logger.info(f"🔻 ReminderActor deactivated for task_id: {self._actor_id}")

    @actormethod(name="set_reminder")
    async def set_reminder(
        self,
        task_id: str,
        message: str,
        due_time: str,
        reminder_time: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Save or update a reminder for a task.

        Args:
            task_id: The task identifier
            message: Reminder message content
            due_time: ISO format datetime when the task is due
            reminder_time: Optional ISO format datetime when reminder should fire

        Returns:
            Dict containing the saved reminder data
        """
        try:
            reminder_data = {
                "task_id": task_id,
                "message": message,
                "due_time": due_time,
                "reminder_time": reminder_time or due_time,
                "created_at": datetime.utcnow().isoformat() + "Z",
                "updated_at": datetime.utcnow().isoformat() + "Z",
                "status": "pending",
                "fired": False
            }

            # Save state to PostgreSQL via Dapr state store
            await self.save_state(self.STATE_KEY, json.dumps(reminder_data).encode('utf-8'))

            logger.info(f"✅ Reminder saved for task {task_id}: {message}")

            # Register a timer to fire the reminder at the specified time
            await self._register_reminder_timer(reminder_time)

            return {
                "success": True,
                "task_id": task_id,
                "reminder": reminder_data
            }

        except Exception as e:
            logger.error(f"❌ Error setting reminder for task {task_id}: {e}")
            return {
                "success": False,
                "error": str(e)
            }

    @actormethod(name="get_reminder")
    async def get_reminder(self, task_id: str) -> Dict[str, Any]:
        """
        Retrieve a reminder for a task.

        Args:
            task_id: The task identifier

        Returns:
            Dict containing the reminder data or error
        """
        try:
            # Get state from PostgreSQL via Dapr state store
            state = await self.get_state(self.STATE_KEY)

            if state is None or len(state) == 0:
                logger.warning(f"⚠️ No reminder found for task {task_id}")
                return {
                    "success": False,
                    "error": "Reminder not found",
                    "task_id": task_id
                }

            reminder_data = json.loads(state.decode('utf-8'))
            logger.info(f"📋 Retrieved reminder for task {task_id}")

            return {
                "success": True,
                "task_id": task_id,
                "reminder": reminder_data
            }

        except Exception as e:
            logger.error(f"❌ Error getting reminder for task {task_id}: {e}")
            return {
                "success": False,
                "error": str(e)
            }

    @actormethod(name="delete_reminder")
    async def delete_reminder(self, task_id: str) -> Dict[str, Any]:
        """
        Delete a reminder for a task.

        Args:
            task_id: The task identifier

        Returns:
            Dict containing deletion status
        """
        try:
            # Unregister any active timers
            await self._unregister_reminder_timer()

            # Remove state from PostgreSQL via Dapr state store
            await self.delete_state(self.STATE_KEY)

            logger.info(f"🗑️ Reminder deleted for task {task_id}")

            return {
                "success": True,
                "task_id": task_id,
                "message": "Reminder deleted successfully"
            }

        except Exception as e:
            logger.error(f"❌ Error deleting reminder for task {task_id}: {e}")
            return {
                "success": False,
                "error": str(e)
            }

    @actormethod(name="fire_reminder")
    async def fire_reminder(self, task_id: str) -> Dict[str, Any]:
        """
        Called by Dapr timer when the reminder should trigger.
        This method handles the actual reminder firing logic.

        Args:
            task_id: The task identifier

        Returns:
            Dict containing fire status
        """
        try:
            # Get current reminder state
            state = await self.get_state(self.STATE_KEY)

            if state is None or len(state) == 0:
                logger.warning(f"⚠️ Cannot fire reminder - no reminder found for task {task_id}")
                return {
                    "success": False,
                    "error": "Reminder not found"
                }

            reminder_data = json.loads(state.decode('utf-8'))

            # Update reminder status
            reminder_data["status"] = "fired"
            reminder_data["fired"] = True
            reminder_data["fired_at"] = datetime.utcnow().isoformat() + "Z"
            reminder_data["updated_at"] = datetime.utcnow().isoformat() + "Z"

            # Save updated state
            await self.save_state(self.STATE_KEY, json.dumps(reminder_data).encode('utf-8'))

            logger.info(f"🔔 Reminder FIRED for task {task_id}: {reminder_data.get('message')}")

            # Here you could publish an event via Dapr pub/sub to notify other services
            # For example, to trigger email/SMS notifications

            return {
                "success": True,
                "task_id": task_id,
                "message": f"Reminder fired: {reminder_data.get('message')}",
                "reminder": reminder_data
            }

        except Exception as e:
            logger.error(f"❌ Error firing reminder for task {task_id}: {e}")
            return {
                "success": False,
                "error": str(e)
            }

    @actormethod(name="update_reminder_status")
    async def update_reminder_status(
        self,
        task_id: str,
        status: str
    ) -> Dict[str, Any]:
        """
        Update the status of a reminder.

        Args:
            task_id: The task identifier
            status: New status (pending, fired, dismissed, completed)

        Returns:
            Dict containing update status
        """
        try:
            state = await self.get_state(self.STATE_KEY)

            if state is None or len(state) == 0:
                return {
                    "success": False,
                    "error": "Reminder not found"
                }

            reminder_data = json.loads(state.decode('utf-8'))
            reminder_data["status"] = status
            reminder_data["updated_at"] = datetime.utcnow().isoformat() + "Z"

            await self.save_state(self.STATE_KEY, json.dumps(reminder_data).encode('utf-8'))

            logger.info(f"📝 Reminder status updated for task {task_id}: {status}")

            return {
                "success": True,
                "task_id": task_id,
                "status": status
            }

        except Exception as e:
            logger.error(f"❌ Error updating reminder status for task {task_id}: {e}")
            return {
                "success": False,
                "error": str(e)
            }

    async def _register_reminder_timer(self, due_time: str) -> None:
        """
        Register a Dapr timer to fire the reminder at the specified time.

        Args:
            due_time: ISO format datetime when the reminder should fire
        """
        try:
            # Calculate the due time in the format Dapr expects
            # Dapr timer uses Go duration format or ISO 8601 datetime
            await self.register_timer(
                timer_name=self.REMINDER_TIMER_NAME,
                callback="fire_reminder",
                data=self._actor_id,
                due_time=self._calculate_due_time(due_time),
                period=None  # One-time timer, not recurring
            )

            logger.info(f"⏰ Timer registered for reminder at {due_time}")

        except Exception as e:
            logger.error(f"❌ Error registering reminder timer: {e}")

    async def _unregister_reminder_timer(self) -> None:
        """Unregister the reminder timer."""
        try:
            await self.unregister_timer(self.REMINDER_TIMER_NAME)
            logger.info(f"⏰ Timer unregistered for task {self._actor_id}")
        except Exception as e:
            logger.warning(f"⚠️ Error unregistering timer (may not exist): {e}")

    def _calculate_due_time(self, due_time: str) -> str:
        """
        Calculate the due time for Dapr timer.

        Args:
            due_time: ISO format datetime string

        Returns:
            Duration string in Go format (e.g., "1h", "30m", "10s")
        """
        try:
            # Parse the due time
            due_datetime = datetime.fromisoformat(due_time.replace('Z', '+00:00'))
            now = datetime.utcnow().replace(tzinfo=due_datetime.tzinfo)

            # Calculate the difference
            diff = due_datetime - now

            # Convert to seconds (minimum 1 second)
            total_seconds = max(1, int(diff.total_seconds()))

            # Convert to Go duration format
            if total_seconds >= 3600:
                hours = total_seconds // 3600
                return f"{hours}h"
            elif total_seconds >= 60:
                minutes = total_seconds // 60
                return f"{minutes}m"
            else:
                return f"{total_seconds}s"

        except Exception as e:
            logger.warning(f"⚠️ Error calculating due time, defaulting to 1m: {e}")
            return "1m"
