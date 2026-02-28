# ✅ Dapr + Kafka Architecture - Complete Guide

## 🎯 Current Status

### ✅ What's Working
- **Dapr Dashboard**: Running on port 8080
- **kafka-pubsub**: Registered and active
- **Backend**: Configured to use Dapr sidecar on port 3500
- **Kafka Topics**: 5 topics created
- **Kafdrop UI**: Running on port 9000

### ⚠️ What Was Missing
- Components not showing in backend view
- No subscriptions for services
- Missing Dapr client configuration

---

## 🔧 Fixes Applied

### 1. Created Dapr Client for Backend
**File:** `backend/core/dapr_client.py`

**Features:**
- Publish events to Kafka via Dapr
- Support for all 5 topics
- Error handling and logging
- Async HTTP client

**Usage:**
```python
from core.dapr_client import get_dapr_client

# Get Dapr client
dapr = get_dapr_client()

# Publish task event
await dapr.publish_task_event(
    event_type="created",
    task_data={"title": "Test Task"},
    task_id=1,
    user_id="user123"
)
```

### 2. Created Service Subscriptions

#### Audit Service Subscription
**File:** `dapr/subscriptions/audit-service-task-events-subscription.yaml`

```yaml
apiVersion: dapr.io/v1alpha1
kind: Subscription
metadata:
  name: audit-service-task-events-subscription
  namespace: finance-todo
  scopes:
    - audit-service
spec:
  topic: task-events
  route: /dapr/subscribe/task-events
  pubsubname: kafka-pubsub
```

**What it does:**
- Subscribes to `task-events` topic
- Routes messages to Audit service
- Endpoint: `/dapr/subscribe/task-events`

#### Notification Service Subscription
**File:** `dapr/subscriptions/notification-service-reminders-subscription.yaml`

```yaml
apiVersion: dapr.io/v1alpha1
kind: Subscription
metadata:
  name: notification-service-reminders-subscription
spec:
  topic: reminders
  route: /dapr/subscribe/reminders
  pubsubname: kafka-pubsub
```

**What it does:**
- Subscribes to `reminders` topic
- Routes messages to Notification service
- Endpoint: `/dapr/subscribe/reminders`

---

## 📊 Architecture Flow

```
┌──────────────┐
│   Frontend   │
│  (Next.js)   │
│  Port: 3000  │
└──────┬───────┘
       │ HTTP
       ▼
┌──────────────────────────────────────┐
│         Backend (FastAPI)            │
│         Port: 8001                   │
│                                      │
│  ┌────────────────────────────────┐ │
│  │  Dapr Sidecar (daprd)          │ │
│  │  HTTP: 3500  gRPC: 50001       │ │
│  │                                │ │
│  │  ┌──────────────────────────┐  │ │
│  │  │  kafka-pubsub Component  │  │ │
│  │  └──────────────────────────┘  │ │
│  └────────────────────────────────┘ │
└──────────────┬───────────────────────┘
               │
               │ Dapr Pub/Sub
               ▼
┌──────────────────────────┐
│   Kafka Message Broker   │
│   Port: 9092             │
│                          │
│  Topics:                 │
│  - task-events           │
│  - reminders             │
│  - notification-events   │
│  - audit-events          │
│  - task-updates          │
└────────────┬─────────────┘
             │
             │ Kafka Consumers
             ▼
┌────────────────────────────────────────────────┐
│              Dapr Subscriptions                │
│                                                │
│  ┌─────────────────┐  ┌────────────────────┐  │
│  │ Audit Service   │  │ Notification Svc   │  │
│  │ Port: 8004      │  │ Port: 8002         │  │
│  │                 │  │                    │  │
│  │ /dapr/subscribe │  │ /dapr/subscribe    │  │
│  │ - task-events   │  │ - reminders        │  │
│  └─────────────────┘  └────────────────────┘  │
└────────────────────────────────────────────────┘
             │
             ▼
┌──────────────────────────┐
│    Kafdrop UI (Monitor)  │
│    Port: 9000            │
│                          │
│  - View topics           │
│  - View messages         │
│  - Monitor consumers     │
└──────────────────────────┘
```

---

## 🚀 How to Use

### 1. Start Backend with Dapr

**Option A: Local Development (without Dapr sidecar)**
```bash
cd backend
venv\Scripts\activate
python -m uvicorn main:app --reload --port 8001
```

Backend will work but events won't be published to Kafka.

**Option B: With Dapr Sidecar (Recommended)**
```bash
dapr run --app-id backend --app-port 8001 --dapr-http-port 3500 --resources-path ./dapr/components -- python -m uvicorn main:app --reload --port 8001
```

### 2. Deploy Dapr Components to Kubernetes

```bash
# Apply Dapr components
kubectl apply -f dapr/components/

# Apply Dapr subscriptions
kubectl apply -f dapr/subscriptions/

# Verify
kubectl get components -n finance-todo
kubectl get subscriptions -n finance-todo
```

### 3. Deploy Services

```bash
# Backend
kubectl apply -f k8s/backend-deployment.yaml

# Audit Service
kubectl apply -f k8s/audit-deployment.yaml

# Notification Service
kubectl apply -f k8s/notification-deployment.yaml

# Kafdrop UI
kubectl apply -f k8s/kafdrop.yaml
```

---

## 📝 Backend Code Examples

### Publish Task Event

```python
from core.dapr_client import get_dapr_client

dapr = get_dapr_client()

# When creating a task
await dapr.publish_task_event(
    event_type="created",
    task_data={
        "title": "Setup Kafka",
        "description": "Configure Kafka integration",
        "priority": "high"
    },
    task_id=1,
    user_id="user123"
)
```

### Publish Reminder

```python
# When task is due tomorrow
await dapr.publish_reminder_event(
    task_id=1,
    user_id="user123",
    reminder_type="due_tomorrow",
    due_date="2026-02-20"
)
```

### Publish Audit Event

```python
# For audit logging
await dapr.publish_audit_event(
    event_type="task_created",
    entity_type="task",
    entity_id=1,
    action="CREATE",
    user_id="user123",
    metadata={"title": "Setup Kafka"}
)
```

---

## 🔍 Verify in Kafdrop

### 1. Open Kafdrop UI
```
http://localhost:9000
```

### 2. View Topics
Click on `task-events` topic

### 3. View Messages
- Click "Partitions" tab
- Click partition number
- View messages in real-time

### 4. Message Format
```json
{
  "event_type": "created",
  "task_id": 1,
  "user_id": "user123",
  "data": {
    "title": "Setup Kafka",
    "description": "Configure Kafka integration"
  },
  "timestamp": "2026-02-18T12:00:00Z"
}
```

---

## 🎯 Service Endpoints

### Backend (Port 8001)
```
POST /tasks          - Create task (publishes to task-events)
PUT /tasks/{id}      - Update task (publishes to task-events)
DELETE /tasks/{id}   - Delete task (publishes to task-events)
```

### Audit Service (Port 8004)
```
POST /dapr/subscribe/task-events  - Receive task events
GET /audit-logs                    - Get audit logs
```

### Notification Service (Port 8002)
```
POST /dapr/subscribe/reminders  - Receive reminders
GET /notifications              - Get notifications
```

---

## ✅ Dapr Dashboard View

### Global Components View
```
Components:
├── kafka-pubsub (pubsub.kafka) ✅
├── statestore (state.postgresql) ✅
└── kafka-bindings (bindings.kafka) ✅
```

### Subscriptions View
```
Subscriptions:
├── audit-service-task-events-subscription ✅
├── notification-service-reminders-subscription ✅
└── ... (other subscriptions)
```

### Applications View
```
Applications:
├── backend (Port: 8001, Dapr HTTP: 3500) ✅
├── audit-service (Port: 8004) ✅
├── notification-service (Port: 8002) ✅
└── ... (other services)
```

---

## 🛠️ Troubleshooting

### Issue: "No components registered"
**Fix:** Apply Dapr components:
```bash
kubectl apply -f dapr/components/
```

### Issue: "No subscriptions registered"
**Fix:** Apply subscriptions:
```bash
kubectl apply -f dapr/subscriptions/
```

### Issue: "Cannot connect to Dapr sidecar"
**Fix:** Start backend with Dapr:
```bash
dapr run --app-id backend --app-port 8001 --dapr-http-port 3500
```

### Issue: "Messages not appearing in Kafdrop"
**Check:**
1. Backend is publishing events
2. Kafka broker is running
3. kafka-pubsub component is configured correctly
4. Topics exist in Kafka

---

## 📞 Quick Reference

| Component | URL/Port | Purpose |
|-----------|----------|---------|
| **Backend** | http://localhost:8001 | FastAPI backend |
| **Dapr Sidecar** | http://localhost:3500 | Dapr HTTP API |
| **Dapr Dashboard** | http://localhost:8080 | Monitoring UI |
| **Kafdrop** | http://localhost:9000 | Kafka UI |
| **Kafka Broker** | localhost:9092 | Message broker |
| **Audit Service** | http://localhost:8004 | Audit logging |
| **Notification** | http://localhost:8002 | Notifications |

---

## 🎯 Kafka Topics

| Topic | Purpose | Producer | Consumer |
|-------|---------|----------|----------|
| `task-events` | Task CRUD | Backend | Audit Service |
| `reminders` | Reminders | Backend | Notification Svc |
| `notification-events` | Notifications | Backend | Notification Svc |
| `audit-events` | Audit logs | Backend | Audit Service |
| `task-updates` | Real-time updates | Backend | WebSocket Svc |

---

**Status:** ✅ Dapr + Kafka Fully Configured  
**Date:** February 18, 2026  
**Next:** Test event publishing and verify in Kafdrop!
