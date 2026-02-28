"""
Dapr Client Configuration
Handles communication with Dapr sidecar for pub/sub and state management
"""
import httpx
import os
import logging
from typing import Optional, Dict, Any

logger = logging.getLogger(__name__)

# Dapr configuration
# For Docker multi-container setup, use DAPR_HOST=dapr-sidecar
# For local/host setup, use DAPR_HOST=127.0.0.1
DAPR_HTTP_PORT = os.getenv("DAPR_HTTP_PORT", "3500")
DAPR_HOST = os.getenv("DAPR_HOST", "dapr-sidecar")  # Default to Docker network hostname
DAPR_BASE_URL = os.getenv("DAPR_BASE_URL", f"http://{DAPR_HOST}:{DAPR_HTTP_PORT}")

# PubSub configuration
DAPR_PUBSUB_NAME = os.getenv("DAPR_PUBSUB_NAME", "kafka-pubsub")

# Topic names
TOPIC_TASK_EVENTS = "task-events"
TOPIC_REMINDERS = "reminders"
TOPIC_NOTIFICATION_EVENTS = "notification-events"
TOPIC_AUDIT_EVENTS = "audit-events"
TOPIC_TASK_UPDATES = "task-updates"


class DaprClient:
    """
    Dapr HTTP client for pub/sub and state management
    """
    
    def __init__(self):
        self.base_url = DAPR_BASE_URL
        self.pubsub_name = DAPR_PUBSUB_NAME
        self._client: Optional[httpx.AsyncClient] = None
    
    async def _get_client(self) -> httpx.AsyncClient:
        """Get or create HTTP client"""
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(
                base_url=self.base_url,
                timeout=httpx.Timeout(10.0, connect=5.0)
            )
        return self._client
    
    async def close(self):
        """Close the HTTP client"""
        if self._client and not self._client.is_closed:
            await self._client.aclose()
    
    async def publish_event(
        self,
        topic: str,
        data: Dict[str, Any],
        pubsub_name: Optional[str] = None
    ) -> bool:
        """
        Publish event to Kafka topic via Dapr pub/sub
        
        Args:
            topic: Kafka topic name
            data: Event data to publish
            pubsub_name: Dapr pubsub component name (default: kafka-pubsub)
            
        Returns:
            bool: True if successful, False otherwise
        """
        try:
            client = await self._get_client()
            url = f"{self.base_url}/v1.0/publish/{pubsub_name or self.pubsub_name}/{topic}"
            
            response = await client.post(url, json=data)
            response.raise_for_status()
            
            logger.info(f"✅ Published event to topic '{topic}' via Dapr")
            return True
            
        except httpx.HTTPError as e:
            logger.error(f"❌ Failed to publish event to topic '{topic}': {e}")
            return False
        except Exception as e:
            logger.error(f"❌ Unexpected error publishing event: {e}")
            return False
    
    async def publish_task_event(
        self,
        event_type: str,
        task_data: Dict[str, Any],
        task_id: int,
        user_id: str = "default_user"
    ) -> bool:
        """
        Publish task event to task-events topic
        
        Args:
            event_type: Type of event (created, updated, deleted, completed)
            task_data: Task data
            task_id: Task ID
            user_id: User ID
            
        Returns:
            bool: Success status
        """
        event = {
            "event_type": event_type,
            "task_id": task_id,
            "user_id": user_id,
            "data": task_data,
            "timestamp": self._get_timestamp()
        }
        
        return await self.publish_event(TOPIC_TASK_EVENTS, event)
    
    async def publish_reminder_event(
        self,
        task_id: int,
        user_id: str,
        reminder_type: str,
        due_date: str
    ) -> bool:
        """
        Publish reminder event to reminders topic
        
        Args:
            task_id: Task ID
            user_id: User ID
            reminder_type: Type of reminder (due_today, due_tomorrow, overdue)
            due_date: Due date
            
        Returns:
            bool: Success status
        """
        event = {
            "task_id": task_id,
            "user_id": user_id,
            "reminder_type": reminder_type,
            "due_date": due_date,
            "timestamp": self._get_timestamp()
        }
        
        return await self.publish_event(TOPIC_REMINDERS, event)
    
    async def publish_notification_event(
        self,
        notification_type: str,
        message: str,
        user_id: str,
        task_id: Optional[int] = None
    ) -> bool:
        """
        Publish notification event to notification-events topic
        
        Args:
            notification_type: Type of notification (email, push, sms)
            message: Notification message
            user_id: User ID
            task_id: Optional task ID
            
        Returns:
            bool: Success status
        """
        event = {
            "notification_type": notification_type,
            "message": message,
            "user_id": user_id,
            "task_id": task_id,
            "timestamp": self._get_timestamp()
        }
        
        return await self.publish_event(TOPIC_NOTIFICATION_EVENTS, event)
    
    async def publish_audit_event(
        self,
        event_type: str,
        entity_type: str,
        entity_id: int,
        action: str,
        user_id: str,
        metadata: Optional[Dict[str, Any]] = None
    ) -> bool:
        """
        Publish audit event to audit-events topic
        
        Args:
            event_type: Type of audit event
            entity_type: Type of entity (task, user, etc.)
            entity_id: Entity ID
            action: Action performed
            user_id: User ID
            metadata: Additional metadata
            
        Returns:
            bool: Success status
        """
        event = {
            "event_type": event_type,
            "entity_type": entity_type,
            "entity_id": entity_id,
            "action": action,
            "user_id": user_id,
            "metadata": metadata or {},
            "timestamp": self._get_timestamp()
        }
        
        return await self.publish_event(TOPIC_AUDIT_EVENTS, event)
    
    async def publish_task_update(
        self,
        task_id: int,
        update_type: str,
        update_data: Dict[str, Any]
    ) -> bool:
        """
        Publish task update event to task-updates topic
        
        Args:
            task_id: Task ID
            update_type: Type of update
            update_data: Update data
            
        Returns:
            bool: Success status
        """
        event = {
            "task_id": task_id,
            "update_type": update_type,
            "data": update_data,
            "timestamp": self._get_timestamp()
        }
        
        return await self.publish_event(TOPIC_TASK_UPDATES, event)
    
    @staticmethod
    def _get_timestamp() -> str:
        """Get current ISO timestamp"""
        from datetime import datetime
        return datetime.utcnow().isoformat() + "Z"


# Global Dapr client instance
dapr_client: Optional[DaprClient] = None


def get_dapr_client() -> DaprClient:
    """Get or create global Dapr client instance"""
    global dapr_client
    if dapr_client is None:
        dapr_client = DaprClient()
    return dapr_client


async def init_dapr_client() -> DaprClient:
    """Initialize Dapr client"""
    client = get_dapr_client()
    logger.info(f"✅ Dapr client initialized - Base URL: {DAPR_BASE_URL}")
    return client


async def close_dapr_client():
    """Close global Dapr client"""
    global dapr_client
    if dapr_client:
        await dapr_client.close()
        dapr_client = None
        logger.info("✅ Dapr client closed")
