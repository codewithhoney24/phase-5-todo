"""
Kafka Producer Service - Dapr Pub/Sub integration
Publishes events to Kafka topics via Dapr pub/sub building block
"""
import httpx
import json
import os
from datetime import datetime
from typing import Optional, Dict, Any

# Dapr configuration
DAPR_HTTP_PORT = os.getenv("DAPR_HTTP_PORT", "3500")
DAPR_HOST = os.getenv("DAPR_HOST", "127.0.0.1")
DAPR_BASE_URL = f"http://{DAPR_HOST}:{DAPR_HTTP_PORT}"

# PubSub configuration
DAPR_PUBSUB_NAME = os.getenv("DAPR_PUBSUB_NAME", "kafka-pubsub")

# Topic names
TOPIC_TASK_EVENTS = "task-events"
TOPIC_REMINDERS = "reminders"
TOPIC_NOTIFICATION_EVENTS = "notification-events"
TOPIC_AUDIT_EVENTS = "audit-events"
TOPIC_TASK_UPDATES = "task-updates"


class DaprKafkaProducer:
    """
    Dapr-based Kafka producer for publishing events to Kafka topics
    """
    
    def __init__(self):
        self.dapr_base_url = DAPR_BASE_URL
        self.pubsub_name = DAPR_PUBSUB_NAME
        self._client: Optional[httpx.AsyncClient] = None
    
    async def _get_client(self) -> httpx.AsyncClient:
        """Get or create HTTP client"""
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(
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
        event_data: Dict[str, Any],
        metadata: Optional[Dict[str, str]] = None
    ) -> bool:
        """
        Publish an event to a Kafka topic via Dapr pub/sub
        
        Args:
            topic: The Kafka topic name
            event_data: The event data dictionary
            metadata: Optional metadata for the event
            
        Returns:
            bool: True if successful, False otherwise
        """
        try:
            client = await self._get_client()
            
            # Dapr pub/sub endpoint
            url = f"{self.dapr_base_url}/v1.0/publish/{self.pubsub_name}/{topic}"
            
            # Prepare the payload
            payload = {
                "data": event_data,
                "datacontenttype": "application/json"
            }
            
            if metadata:
                payload["metadata"] = metadata
            
            # Publish to Dapr
            response = await client.post(url, json=payload)
            
            if response.status_code in [200, 204]:
                print(f"✅ Published event to topic '{topic}' via Dapr pub/sub")
                return True
            else:
                print(f"❌ Failed to publish event to topic '{topic}': {response.status_code} - {response.text}")
                return False
                
        except httpx.ConnectError as e:
            print(f"❌ Dapr sidecar not available - Cannot publish to topic '{topic}': {e}")
            print(f"⚠️ Ensure Dapr sidecar is running with: dapr run --app-id <app-id> --app-port <port>")
            return False
        except Exception as e:
            print(f"❌ Error publishing event to topic '{topic}': {e}")
            return False
    
    async def publish_task_event(
        self,
        event_type: str,
        task_data: Dict[str, Any],
        task_id: int,
        user_id: str = "default_user"
    ) -> bool:
        """
        Publish a task event to the task-events topic
        
        Args:
            event_type: Type of event (created, updated, deleted, completed)
            task_data: Task data dictionary
            task_id: Task ID
            user_id: User ID associated with the task
            
        Returns:
            bool: True if successful, False otherwise
        """
        event = {
            "event_type": event_type,
            "task_id": task_id,
            "user_id": user_id,
            "task_data": task_data,
            "timestamp": datetime.utcnow().isoformat(),
            "source": "todo-backend"
        }
        
        # Publish to task-events topic
        success = await self.publish_event(TOPIC_TASK_EVENTS, event)
        
        # Also publish to audit-events for audit trail
        audit_event = {
            "event_type": f"task_{event_type}",
            "task_id": task_id,
            "user_id": user_id,
            "data": task_data,
            "timestamp": datetime.utcnow().isoformat(),
            "source": "todo-backend"
        }
        await self.publish_event(TOPIC_AUDIT_EVENTS, audit_event)
        
        return success
    
    async def publish_reminder_event(
        self,
        task_id: int,
        title: str,
        user_id: str,
        due_at: str,
        remind_at: Optional[str] = None
    ) -> bool:
        """
        Publish a reminder event to the reminders topic
        
        Args:
            task_id: Task ID
            title: Task title
            user_id: User ID
            due_at: When the task is due
            remind_at: When to send the reminder
            
        Returns:
            bool: True if successful, False otherwise
        """
        event = {
            "task_id": task_id,
            "title": title,
            "user_id": user_id,
            "due_at": due_at,
            "remind_at": remind_at or datetime.utcnow().isoformat(),
            "timestamp": datetime.utcnow().isoformat(),
            "source": "todo-backend"
        }
        
        return await self.publish_event(TOPIC_REMINDERS, event)
    
    async def publish_notification_event(
        self,
        notification_type: str,
        message: str,
        user_id: str,
        task_id: Optional[int] = None,
        task_title: Optional[str] = None
    ) -> bool:
        """
        Publish a notification event to the notification-events topic
        
        Args:
            notification_type: Type of notification (reminder, due_date, recurring_task, urgent)
            message: Notification message
            user_id: User ID
            task_id: Optional task ID
            task_title: Optional task title
            
        Returns:
            bool: True if successful, False otherwise
        """
        event = {
            "notification_type": notification_type,
            "message": message,
            "user_id": user_id,
            "task_id": task_id,
            "task_title": task_title,
            "timestamp": datetime.utcnow().isoformat(),
            "source": "todo-backend"
        }
        
        return await self.publish_event(TOPIC_NOTIFICATION_EVENTS, event)
    
    async def publish_task_update(
        self,
        operation: str,
        task_data: Dict[str, Any],
        task_id: int,
        user_id: str
    ) -> bool:
        """
        Publish a task update event to the task-updates topic for real-time sync
        
        Args:
            operation: Operation type (create, update, delete, complete)
            task_data: Task data dictionary
            task_id: Task ID
            user_id: User ID
            
        Returns:
            bool: True if successful, False otherwise
        """
        event = {
            "operation": operation,
            "task_id": task_id,
            "user_id": user_id,
            "task_data": task_data,
            "timestamp": datetime.utcnow().isoformat(),
            "source": "todo-backend"
        }
        
        return await self.publish_event(TOPIC_TASK_UPDATES, event)
    
    async def test_connection(self) -> bool:
        """
        Test connection to Dapr sidecar
        
        Returns:
            bool: True if Dapr sidecar is reachable, False otherwise
        """
        try:
            client = await self._get_client()
            # Try to get Dapr health endpoint
            response = await client.get(f"{self.dapr_base_url}/v1.0/healthz")
            if response.status_code in [200, 204]:
                print(f"✅ Dapr sidecar is healthy at {self.dapr_base_url}")
                return True
            else:
                print(f"❌ Dapr sidecar health check failed: {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Cannot connect to Dapr sidecar at {self.dapr_base_url}: {e}")
            return False


# Global producer instance
dapr_producer: Optional[DaprKafkaProducer] = None


async def init_dapr_producer() -> bool:
    """
    Initialize Dapr Kafka producer
    
    Returns:
        bool: True if initialization successful, False otherwise
    """
    global dapr_producer
    try:
        dapr_producer = DaprKafkaProducer()
        
        # Test connection to Dapr sidecar
        if await dapr_producer.test_connection():
            print(f"[OK] Dapr Kafka producer initialized - Connected to Dapr at {DAPR_BASE_URL}")
            return True
        else:
            print("[WARN] Dapr sidecar not available - Events will not be published")
            return False
    except Exception as e:
        print(f"[ERROR] Failed to initialize Dapr producer: {e}")
        if dapr_producer:
            await dapr_producer.close()
        dapr_producer = None
        return False


async def close_dapr_producer():
    """Close Dapr producer"""
    global dapr_producer
    if dapr_producer:
        await dapr_producer.close()
        print("[OK] Dapr producer closed")
        dapr_producer = None


async def publish_task_event(
    event_type: str,
    task_data: Dict[str, Any],
    task_id: int,
    user_id: str = "default_user"
) -> bool:
    """
    Publish task event via Dapr producer
    
    Args:
        event_type: Type of event (created, updated, deleted, completed)
        task_data: Task data dictionary
        task_id: Task ID
        user_id: User ID
        
    Returns:
        bool: True if successful, False otherwise
    """
    if not dapr_producer:
        print(f"⚠️ Dapr producer not available - skipping event publish")
        return False
    
    return await dapr_producer.publish_task_event(event_type, task_data, task_id, user_id)


async def publish_reminder_event(
    task_id: int,
    title: str,
    user_id: str,
    due_at: str,
    remind_at: Optional[str] = None
) -> bool:
    """
    Publish reminder event via Dapr producer
    
    Args:
        task_id: Task ID
        title: Task title
        user_id: User ID
        due_at: When the task is due
        remind_at: When to send the reminder
        
    Returns:
        bool: True if successful, False otherwise
    """
    if not dapr_producer:
        print(f"⚠️ Dapr producer not available - skipping reminder publish")
        return False
    
    return await dapr_producer.publish_reminder_event(task_id, title, user_id, due_at, remind_at)


async def publish_task_update(
    operation: str,
    task_data: Dict[str, Any],
    task_id: int,
    user_id: str
) -> bool:
    """
    Publish task update via Dapr producer for real-time sync
    
    Args:
        operation: Operation type (create, update, delete, complete)
        task_data: Task data dictionary
        task_id: Task ID
        user_id: User ID
        
    Returns:
        bool: True if successful, False otherwise
    """
    if not dapr_producer:
        print(f"⚠️ Dapr producer not available - skipping task update publish")
        return False
    
    return await dapr_producer.publish_task_update(operation, task_data, task_id, user_id)
