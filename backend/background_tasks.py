"""
Background Tasks for Dapr/Kafka Integration
Handles async event publishing without blocking API responses
"""
import httpx
import os
from datetime import datetime

DAPR_HTTP_PORT = os.getenv("DAPR_HTTP_PORT", "3500")
DAPR_HOST = os.getenv("DAPR_HOST", "127.0.0.1")
DAPR_BASE_URL = f"http://{DAPR_HOST}:{DAPR_HTTP_PORT}"


async def publish_to_dapr(event_type: str, data: dict):
    """
    Publish event to Kafka via Dapr pub/sub
    
    Args:
        event_type: Type of event (search_performed, filter_applied, sort_applied)
        data: Event data dictionary
    """
    try:
        payload = {
            "event_type": event_type,
            **data,
            "timestamp": datetime.utcnow().isoformat()
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{DAPR_BASE_URL}/v1.0/publish/kafka-pubsub/task-events",
                json=payload,
                timeout=3.0
            )
            
            if response.status_code == 200:
                print(f"✅ Published {event_type} event to Kafka via Dapr")
            else:
                print(f"⚠️ Dapr returned status {response.status_code}")
    except httpx.TimeoutException:
        print(f"⚠️ Timeout publishing {event_type} event")
    except httpx.ConnectError as e:
        print(f"⚠️ Could not connect to Dapr: {e}")
    except Exception as e:
        print(f"⚠️ Error publishing {event_type}: {e}")
