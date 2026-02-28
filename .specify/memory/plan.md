# Finance Todo AI Chatbot - Technical Implementation Plan

## Section 1: System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                            ORACLE KUBERNETES ENGINE (OKE)                                     │
│  ┌─────────────────────────────────────────────────────────────────────────────────────────┐  │
│  │                    OKE Cluster (Production)                                           │  │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐   │  │
│  │  │ Frontend Pod    │  │ Chat API Pod    │  │ Notification    │  │ Recurring Task  │   │  │
│  │  │ ┌─────────────┐ │  │ ┌─────────────┐ │  │ Pod             │  │ Pod             │   │  │
│  │  │ │ Next.js App │ │  │ │ FastAPI +   │ │  │ ┌─────────────┐ │  │ ┌─────────────┐ │   │  │
│  │  │ │             │ │  │ │ MCP Tools   │ │  │ │ FastAPI     │ │  │ │ FastAPI     │ │   │  │
│  │  │ │ Dapr Sidecar│ │  │ │ Dapr Sidecar│ │  │ │ Dapr Sidecar│ │  │ │ Dapr Sidecar│ │   │  │
│  │  │ └─────────────┘ │  │ └─────────────┘ │  │ └─────────────┘ │  │ └─────────────┘ │   │  │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────┘  └─────────────────┘   │  │
│  │                                                                                       │  │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌───────────────────────────────────────┐   │  │
│  │  │ Audit Service   │  │ WebSocket       │  │ DAPR SYSTEM                         │   │  │
│  │  │ Pod             │  │ Service Pod     │  │ ┌───────────────────────────────────┐ │   │  │
│  │  │ ┌─────────────┐ │  │ ┌─────────────┐ │  │ │ Dapr Control Plane              │ │   │  │
│  │  │ │ FastAPI     │ │  │ │ FastAPI     │ │  │ │ (dapr-system namespace)         │ │   │  │
│  │  │ │ Dapr Sidecar│ │  │ │ Dapr Sidecar│ │  │ └───────────────────────────────────┘ │   │  │
│  │  │ └─────────────┘ │  │ └─────────────┘ │  └───────────────────────────────────────┘   │  │
│  │  └─────────────────┘  └─────────────────┘                                              │  │
│  └─────────────────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────────────────────────┐  │
│  │ DAPR COMPONENTS (Configured in OKE Cluster)                                         │  │
│  │ ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐   │  │
│  │ │ pubsub.kafka    │  │ state.pgsql     │  │ secrets.k8s     │  │ bindings.kafka  │   │  │
│  │ │ (Redpanda Cloud)│  │ (Neon DB)       │  │ (K8s Secrets)   │  │ (Scheduled ops) │   │  │
│  │ └─────────────────┘  └─────────────────┘  └─────────────────┘  └─────────────────┘   │  │
│  └─────────────────────────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────────────────────────┘
           │                        │                        │                        │
           ▼                        ▼                        ▼                        ▼
    ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
    │ REDPANDA CLOUD  │    │    NEON DB      │    │  ORACLE CLOUD   │    │  CLIENT DEVICES │
    │ (Kafka Service) │    │ (PostgreSQL)    │    │  INFRASTRUCTURE │    │                 │
    │ task-events     │    │                 │    │                 │    │                 │
    │ reminders       │    │                 │    │                 │    │                 │
    │ task-updates    │    │                 │    │                 │    │                 │
    └─────────────────┘    └─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Section 2: Service Design

### 2.1 frontend-service (Next.js)
- **Responsibility:** Provides the user interface for interacting with the Todo Chatbot
- **Dapr Components:** service invocation (to chat-api), secrets (for API keys)
- **Kafka Topics:** N/A (consumes via WebSocket service)
- **Key API Endpoints:** 
  - `/` - Main application UI
  - `/api/chat` - Proxy to chat-api
- **Environment/Secrets:** 
  - `DAPR_HOST` - Dapr sidecar address
  - `CHAT_API_SERVICE` - Chat API service name for Dapr service invocation

### 2.2 chat-api (FastAPI + MCP)
- **Responsibility:** Main backend service handling chat processing and task operations
- **Dapr Components:** pub/sub (publish to Kafka), state (conversation state), secrets (API keys), jobs (for reminders)
- **Kafka Topics:** 
  - Produces: `task-events`, `reminders`, `task-updates`
  - Consumes: N/A
- **Key API Endpoints:**
  - `POST /api/chat` - Send message, get AI response
  - `GET /api/tasks` - List with filter/sort/search params
  - `POST /api/tasks` - Create task
  - `PUT /api/tasks/{id}` - Update task
  - `DELETE /api/tasks/{id}` - Delete task
  - `POST /api/tasks/{id}/complete` - Mark complete
  - `POST /api/jobs/trigger` - Dapr Jobs callback endpoint
- **Environment/Secrets:**
  - `OPENAI_API_KEY` - From Dapr secrets
  - `DATABASE_URL` - From Dapr secrets
  - `KAFKA_BROKER` - From Dapr secrets

### 2.3 notification-service (FastAPI)
- **Responsibility:** Consumes reminder events and sends notifications to users
- **Dapr Components:** pub/sub (consume from Kafka), secrets (for notification services)
- **Kafka Topics:**
  - Produces: N/A
  - Consumes: `reminders`
- **Key API Endpoints:**
  - `POST /api/notifications/subscribe` - Dapr Pub/Sub subscription endpoint
- **Environment/Secrets:**
  - `NOTIFICATION_PROVIDER_API_KEY` - From Dapr secrets

### 2.4 recurring-task-service (FastAPI)
- **Responsibility:** Consumes task events and creates recurring tasks
- **Dapr Components:** pub/sub (consume from Kafka), state (task state), secrets (for database access)
- **Kafka Topics:**
  - Produces: `task-events` (for new recurring tasks)
  - Consumes: `task-events`
- **Key API Endpoints:**
  - `POST /api/recurring/subscribe` - Dapr Pub/Sub subscription endpoint
- **Environment/Secrets:**
  - `DATABASE_URL` - From Dapr secrets

### 2.5 audit-service (FastAPI)
- **Responsibility:** Consumes task events and maintains audit logs
- **Dapr Components:** pub/sub (consume from Kafka), state (audit state), secrets (for database access)
- **Kafka Topics:**
  - Produces: N/A
  - Consumes: `task-events`
- **Key API Endpoints:**
  - `POST /api/audit/subscribe` - Dapr Pub/Sub subscription endpoint
- **Environment/Secrets:**
  - `DATABASE_URL` - From Dapr secrets

### 2.6 websocket-service (FastAPI)
- **Responsibility:** Provides real-time synchronization to connected clients
- **Dapr Components:** pub/sub (consume from Kafka), secrets (for authentication)
- **Kafka Topics:**
  - Produces: N/A
  - Consumes: `task-updates`
- **Key API Endpoints:**
  - `GET /ws` - WebSocket connection endpoint
  - `POST /api/sync/subscribe` - Dapr Pub/Sub subscription endpoint
- **Environment/Secrets:**
  - `AUTH_SECRET` - From Dapr secrets

## Section 3: Dapr Component Configurations

### 3.1 pubsub.kafka (Redpanda Cloud)
```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kafka-pubsub
spec:
  type: pubsub.kafka
  version: v1
  metadata:
  - name: brokers
    value: "{{ .Values.kafka.brokers }}"
  - name: authType
    value: "sasl_plaintext"
  - name: saslUsername
    secretKeyRef:
      name: kafka-secrets
      key: username
  - name: saslPassword
    secretKeyRef:
      name: kafka-secrets
      key: password
  - name: consumerGroup
    value: "todo-service"
  - name: disableTls
    value: "false"
```

### 3.2 state.postgresql (Neon DB)
```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: statestore
spec:
  type: state.postgresql
  version: v1
  metadata:
  - name: connectionString
    secretKeyRef:
      name: postgres-secrets
      key: connectionString
  - name: actorStateStore
    value: "true"
```

### 3.3 secretstores.kubernetes
```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kubernetes-secrets
spec:
  type: secretstores.kubernetes
  version: v1
  metadata: []
```

### 3.4 Jobs API Usage Pattern
```python
import httpx

async def schedule_reminder(task_id: int, remind_at: datetime, user_id: str):
    """Schedule reminder using Dapr Jobs API."""
    await httpx.post(
        f"http://localhost:3500/v1.0-alpha1/jobs/reminder-task-{task_id}",
        json={
            "dueTime": remind_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "data": {
                "task_id": task_id,
                "user_id": user_id,
                "type": "reminder"
            }
        }
    )
```

## Section 4: Kafka Topic Design

### 4.1 task-events
- **Producer Service:** chat-api
- **Consumer Services:** recurring-task-service, audit-service
- **Message Schema:**
```json
{
  "event_type": "string",
  "task_id": "integer",
  "task_data": "object",
  "user_id": "string",
  "timestamp": "datetime"
}
```
- **Partitioning Strategy:** By user_id to ensure ordering within user context
- **Retention Policy:** 7 days

### 4.2 reminders
- **Producer Service:** chat-api (when due date set)
- **Consumer Services:** notification-service
- **Message Schema:**
```json
{
  "task_id": "integer",
  "title": "string",
  "due_at": "datetime",
  "remind_at": "datetime",
  "user_id": "string"
}
```
- **Partitioning Strategy:** By user_id
- **Retention Policy:** 1 day (short-lived events)

### 4.3 task-updates
- **Producer Service:** chat-api
- **Consumer Services:** websocket-service
- **Message Schema:**
```json
{
  "operation": "string",
  "task_id": "integer",
  "task_data": "object",
  "user_id": "string",
  "timestamp": "datetime"
}
```
- **Partitioning Strategy:** By user_id
- **Retention Policy:** 1 hour (ephemeral events)

## Section 5: Database Schema

### 5.1 tasks table
```sql
CREATE TABLE tasks (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(20) DEFAULT 'pending',
    priority VARCHAR(10) DEFAULT 'MEDIUM',
    tags TEXT[],
    due_date TIMESTAMP WITH TIME ZONE,
    remind_at TIMESTAMP WITH TIME ZONE,
    recurrence_pattern VARCHAR(20),
    recurrence_parent_id INTEGER REFERENCES tasks(id),
    user_id VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_priority ON tasks(priority);
CREATE INDEX idx_tasks_tags ON tasks USING GIN(tags);
```

### 5.2 audit_logs table
```sql
CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    task_id INTEGER REFERENCES tasks(id),
    event_type VARCHAR(50) NOT NULL,
    user_id VARCHAR(255) NOT NULL,
    old_values JSONB,
    new_values JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_task_id ON audit_logs(task_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);
```

### 5.3 conversations table (for Dapr state backup)
```sql
CREATE TABLE conversations (
    id VARCHAR(255) PRIMARY KEY,
    state JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_conversations_updated_at ON conversations(updated_at);
```

## Section 6: API Design

### 6.1 chat-api endpoints
```python
from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import uuid
from datetime import datetime

app = FastAPI()

# Models
class Task(BaseModel):
    id: Optional[int] = None
    title: str
    description: Optional[str] = None
    status: str = "pending"
    priority: str = "MEDIUM"
    tags: List[str] = []
    due_date: Optional[datetime] = None
    remind_at: Optional[datetime] = None
    recurrence_pattern: Optional[str] = None
    user_id: str

class TaskFilter(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None
    tags: Optional[List[str]] = None
    due_after: Optional[datetime] = None
    due_before: Optional[datetime] = None

# Endpoints
@app.post("/api/chat")
async def chat(message: str, user_id: str):
    # Process chat message and return AI response
    pass

@app.get("/api/tasks")
async def get_tasks(
    user_id: str,
    filters: TaskFilter = Depends(),
    search: Optional[str] = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    page: int = 1,
    limit: int = 20
):
    # Return filtered, sorted, and paginated tasks
    pass

@app.post("/api/tasks")
async def create_task(task: Task):
    # Create new task and publish event to Kafka
    pass

@app.put("/api/tasks/{id}")
async def update_task(id: int, task: Task):
    # Update task and publish event to Kafka
    pass

@app.delete("/api/tasks/{id}")
async def delete_task(id: int):
    # Delete task and publish event to Kafka
    pass

@app.post("/api/tasks/{id}/complete")
async def complete_task(id: int):
    # Mark task as complete and publish event to Kafka
    pass

@app.post("/api/jobs/trigger")
async def handle_job_trigger(request: Request):
    # Handle Dapr Jobs callback for scheduled operations
    pass
```

### 6.2 notification-service endpoint
```python
@app.post("/api/notifications/subscribe")
async def handle_reminder_subscription(data: dict):
    # Process reminder event and send notification
    pass
```

### 6.3 websocket-service endpoints
```python
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, user_id: str = Query(...)):
    # Handle WebSocket connection for real-time sync
    pass

@app.post("/api/sync/subscribe")
async def handle_sync_subscription(data: dict):
    # Process task update event and broadcast to connected clients
    pass
```

## Section 7: Helm Chart Structure

```
helm/
├── todo-frontend/
│   ├── Chart.yaml
│   ├── values.yaml
│   ├── values-local.yaml
│   ├── values-production.yaml
│   └── templates/
│       ├── deployment.yaml
│       ├── service.yaml
│       ├── ingress.yaml
│       └── dapr-sidecar.yaml
├── todo-backend/
│   ├── Chart.yaml
│   ├── values.yaml
│   ├── values-local.yaml
│   ├── values-production.yaml
│   └── templates/
│       ├── deployment.yaml
│       ├── service.yaml
│       ├── hpa.yaml
│       └── dapr-sidecar.yaml
├── todo-notification/
│   ├── Chart.yaml
│   ├── values.yaml
│   └── templates/
│       ├── deployment.yaml
│       ├── service.yaml
│       └── dapr-sidecar.yaml
├── todo-recurring-task/
│   ├── Chart.yaml
│   ├── values.yaml
│   └── templates/
│       ├── deployment.yaml
│       ├── service.yaml
│       └── dapr-sidecar.yaml
├── todo-audit/
│   ├── Chart.yaml
│   ├── values.yaml
│   └── templates/
│       ├── deployment.yaml
│       ├── service.yaml
│       └── dapr-sidecar.yaml
├── todo-websocket/
│   ├── Chart.yaml
│   ├── values.yaml
│   └── templates/
│       ├── deployment.yaml
│       ├── service.yaml
│       └── dapr-sidecar.yaml
├── todo-database/
│   ├── Chart.yaml
│   ├── values.yaml
│   └── templates/
│       ├── statefulset.yaml
│       ├── service.yaml
│       └── pvc.yaml
└── todo-dapr-components/
    ├── Chart.yaml
    ├── values.yaml
    └── templates/
        ├── pubsub.yaml
        ├── statestore.yaml
        ├── secrets.yaml
        └── config.yaml
```

## Section 8: Technical Context

- **Language:** Python (FastAPI), TypeScript (Next.js)
- **Runtime:** Docker containers orchestrated by Kubernetes
- **Database:** Neon DB (PostgreSQL)
- **Message Broker:** Redpanda Cloud (Kafka-compatible)
- **Distributed Runtime:** Dapr (sidecar pattern)
- **Cloud Platform:** Oracle Cloud Infrastructure (OCI) / Oracle Kubernetes Engine (OKE)
- **CI/CD:** GitHub Actions
- **Monitoring:** Prometheus + Grafana

## Section 9: Constitution Check

- ✅ Event-Driven Architecture: All async operations go through Dapr Pub/Sub (backed by Redpanda/Kafka)
- ✅ Dapr Abstraction: Applications communicate with infrastructure ONLY via Dapr sidecar HTTP APIs
- ✅ Microservices Boundaries: Each service has ONE responsibility
- ✅ Spec-Driven: All code has Task ID references
- ✅ Cloud-Agnostic Code, OKE-Targeted Infra: App code is portable, infrastructure configs target OKE
- ✅ Secrets via Dapr: All credentials accessed via Dapr Secrets API backed by Kubernetes Secrets
- ✅ Helm-First Deployments: All K8s resources defined as Helm charts
- ✅ GitOps CI/CD: GitHub Actions pipeline for automated build → push → deploy to OKE

## Section 10: Implementation Gates

- ✅ Technology Stack Compliance: Uses mandated tech stack (FastAPI, Next.js, Neon DB, Redpanda, Dapr, OKE)
- ✅ Architecture Compliance: Follows event-driven, microservices architecture with Dapr
- ✅ Security Compliance: Secrets via Dapr, no hardcoded credentials
- ✅ Deployment Compliance: Helm-first, CI/CD pipeline to OKE
- ✅ Production Target Compliance: Configured for Oracle OKE (not Azure AKS, GCP GKE, or DigitalOcean)