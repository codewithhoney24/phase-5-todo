# Comprehensive Architecture Overview: Finance Todo AI Chatbot

## Current Setup Analysis

### Services Running
| Service | Port | Status | Notes |
|---------|------|--------|-------|
| Frontend | 3001 | ✅ Running | Next.js application |
| Backend | 8002 | ✅ Running | FastAPI application |
| Redpanda (Kafka) | 9092 | ✅ Running | Message broker |
| Redpanda Console | 8080 | ✅ Running | UI for monitoring |
| Dapr Sidecar | 3500 | ✅ Running | Inside backend container |
| Dapr Placement | 50005 | ✅ Running | Placement service |
| PostgreSQL | 5433 | ✅ Running | Database |
| Redis | 6379 | ✅ Running | State/cache management |

## Understanding the Components

### 1. Kafka/Redpanda
- **Purpose**: Message broker for event-driven architecture
- **Port**: 9092 (actual broker), 8080 (UI/console)
- **Current Topics**:
  - `todo-events` (created and tested)
  - `reminders` (created for bindings)
  - `test-topic` (default)

### 2. Dapr (Distributed Application Runtime)
- **Purpose**: Provides building blocks for microservices:
  - Service-to-service invocation
  - State management
  - Pub/Sub messaging
  - Bindings to external systems
  - Secret management
- **Integration**: Acts as a bridge between your app and Kafka
- **Port**: 3500 (inside container, not exposed to host)

### 3. Event Flow
```
Frontend (3001) → Backend (8002) → Dapr (3500) → Kafka/Redpanda (9092) → Consumers
```

## Current Dapr Configuration

### Pub/Sub Component (dapr/components/pubsub.yaml)
```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: todo-pubsub
spec:
  type: pubsub.kafka
  version: v1
  metadata:
  - name: brokers
    value: "redpanda:29092"  # Internal Docker network address
  - name: consumerGroup
    value: "todo-group"
  - name: authRequired
    value: "false"
  - name: initialOffset
    value: "newest"
```

### Binding Component (dapr/components/bindings.yaml)
```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kafka-bindings
spec:
  type: bindings.kafka
  version: v1
  metadata:
  - name: brokers
    value: "redpanda:9092"
  - name: topics
    value: "reminders"
  - name: consumerGroup
    value: "reminder-consumer"
  - name: authType
    value: "none"
  - name: disableTls
    value: "true"
```

## How to Use Dapr with Kafka in Your Application

### Publishing Events from Backend
```python
import requests

# Example: Publish a task created event
def publish_task_created(task_id, user_id):
    dapr_base_url = "http://localhost:3500"  # Dapr sidecar runs on same container
    pubsub_name = "todo-pubsub"
    topic_name = "todo-events"
    
    payload = {
        "taskId": task_id,
        "userId": user_id,
        "eventType": "task.created",
        "timestamp": "2026-02-13T16:00:00Z"
    }
    
    response = requests.post(
        f"{dapr_base_url}/v1.0/publish/{pubsub_name}/{topic_name}",
        json=payload,
        headers={"Content-Type": "application/json"}
    )
    
    return response.status_code == 200
```

### Using Input Bindings (Receiving from Kafka)
For consuming messages, you would typically expose an endpoint in your backend that Dapr can call:

```python
from fastapi import FastAPI
import uvicorn

app = FastAPI()

@app.post("/reminders")  # Matches the binding name
async def process_reminder(data: dict):
    # Process reminder data
    print(f"Received reminder: {data}")
    return {"status": "processed"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8001)
```

## Docker Compose Architecture
Your current docker-compose-with-dapr-kafka.yml creates a network where all services can communicate using service names:
- `frontend` can reach `backend` using `http://backend:8001`
- `backend` can reach `redpanda` using `redpanda:29092`
- Dapr sidecar communicates with backend on the same container

## Testing the Integration
We've already verified:
1. ✅ Dapr sidecar is running and accessible from backend
2. ✅ Kafka/Redpanda is running and accessible
3. ✅ Topics can be created and messages published
4. ✅ Services can communicate within the Docker network

## Recommendations

### 1. For Production
- Use proper authentication for Kafka
- Implement consumer groups properly
- Add monitoring and alerting
- Set up proper logging

### 2. For Development
- Use the current setup as it's already working well
- Add more topic-specific consumers as needed
- Implement error handling for message processing

### 3. Scaling Considerations
- Consider partitioning topics based on user or task categories
- Monitor consumer lag
- Plan for dead letter queues if needed

## How to Run Everything Together

1. Make sure Docker is running
2. Execute: `docker-compose -f docker-compose-with-dapr-kafka.yml up -d`
3. Access the application:
   - Frontend: http://localhost:3001
   - Redpanda Console: http://localhost:8080/topics
   - Dapr Dashboard: http://localhost:8080 (if running separately)
4. Your backend is already integrated with Dapr and Kafka

Your architecture is well-designed with proper separation of concerns and event-driven communication between services!