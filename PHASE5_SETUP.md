# Phase 5: Advanced Cloud Deployment - Setup Guide

## 🎯 Objectives

1. Implement advanced features (Recurring Tasks, Reminders, Priorities, Tags, Search/Filter/Sort)
2. Setup Redpanda/Kafka for event-driven architecture
3. Setup Dapr for distributed application runtime
4. Deploy to Minikube (local) and Oracle OKE (production)
5. Make dashboard links functional

---

## 📋 Current Status

| Service | Port | Status | Notes |
|---------|------|--------|-------|
| Frontend | 3000 | ✅ Running | Docker container |
| Backend | 8001 | ✅ Running | Docker container |
| Redis | 6379 | ✅ Running | Docker container |
| Dapr Sidecar | 3500 | ⚠️ Config needed | Needs proper setup |
| Redpanda/Kafka | 9092 | ❌ Not running | Network issue |
| Redpanda Console | 9000 | ❌ Not running | Depends on Kafka |

---

## 🚀 Quick Start (Once Network Available)

### 1. Start Redpanda (Kafka-compatible)

```bash
# Option A: Redpanda (Recommended)
docker run -d --name redpanda \
  -p 9092:9092 -p 9644:9644 \
  docker.redpanda.com/redpandadata/redpanda:latest \
  redpanda start --mode dev-container

# Option B: Bitnami Kafka (KRaft mode, no Zookeeper)
docker run -d --name kafka \
  -p 9092:9092 \
  -e KAFKA_CFG_NODE_ID=0 \
  -e KAFKA_CFG_PROCESS_ROLES=controller,broker \
  -e KAFKA_CFG_CONTROLLER_QUORUM_VOTERS=0@localhost:9093 \
  -e KAFKA_CFG_LISTENERS=PLAINTEXT://:9092,CONTROLLER://:9093 \
  -e KAFKA_CFG_ADVERTISED_LISTENERS=PLAINTEXT://localhost:9092 \
  -e KAFKA_CFG_CONTROLLER_LISTENER_NAMES=CONTROLLER \
  bitnami/kafka:latest
```

### 2. Start Redpanda Console (Kafka UI)

```bash
docker run -d --name redpanda-console \
  -p 9000:9000 \
  -e KAFKA_BROKERS=localhost:9092 \
  docker.redpanda.com/redpandadata/console:latest
```

### 3. Start Dapr Sidecar

```bash
docker run -d --name dapr-sidecar \
  --network host \
  -v C:\dapr-components:/components \
  -v C:\dapr-config:/config \
  daprio/daprd:1.16.9 \
  ./daprd \
  --app-id backend \
  --dapr-http-port 3500 \
  --resources-path /components \
  --config /config/config-local.yaml \
  --placement-host-address "" \
  --scheduler-host-address ""
```

### 4. Create Kafka Topics

```bash
# Using kafka-cli or Redpanda CLI
docker exec kafka kafka-topics.sh --create --topic task-events --bootstrap-server localhost:9092
docker exec kafka kafka-topics.sh --create --topic reminders --bootstrap-server localhost:9092
docker exec kafka kafka-topics.sh --create --topic task-updates --bootstrap-server localhost:9092
```

---

## 📦 Dapr Components

### kafka-pubsub.yaml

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
      value: "localhost:9092"
    - name: authType
      value: "none"
    - name: consumerGroup
      value: "todo-service"
    - name: disableTls
      value: "true"
```

### statestore.yaml (Redis)

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: statestore
spec:
  type: state.redis
  version: v1
  metadata:
    - name: redisHost
      value: "localhost:6379"
    - name: redisPassword
      value: ""
    - name: actorStateStore
      value: "true"
```

### secrets.yaml

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kubernetes-secrets
spec:
  type: secretstores.kubernetes
  version: v1
```

---

## 🔧 Advanced Features Implementation

### 1. Update Task Model

Add to `backend/models/task.py`:

```python
class Priority(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    URGENT = "URGENT"

class RecurrencePattern(str, Enum):
    NONE = "NONE"
    DAILY = "DAILY"
    WEEKLY = "WEEKLY"
    MONTHLY = "MONTHLY"
    YEARLY = "YEARLY"

class Task(BaseModel):
    id: int
    title: str
    description: str
    priority: Priority = Priority.MEDIUM
    tags: List[str] = []
    due_date: Optional[datetime] = None
    remind_at: Optional[datetime] = None
    recurrence_pattern: RecurrencePattern = RecurrencePattern.NONE
    # ... existing fields
```

### 2. Add Search/Filter/Sort Endpoints

Add to `backend/api/tasks.py`:

```python
@app.get("/tasks/search")
async def search_tasks(q: str, priority: Optional[Priority] = None):
    # Search by keyword and filter by priority

@app.get("/tasks/filter")
async def filter_tasks(
    status: Optional[str] = None,
    priority: Optional[Priority] = None,
    tags: Optional[List[str]] = None
):
    # Filter by multiple criteria

@app.get("/tasks/sort")
async def sort_tasks(
    sort_by: str = "created_at",
    order: str = "desc"
):
    # Sort by field
```

### 3. Publish Events via Dapr

```python
async def publish_event(topic: str, event: dict):
    async with httpx.AsyncClient() as client:
        await client.post(
            f"http://localhost:3500/v1.0/publish/kafka-pubsub/{topic}",
            json=event
        )
```

### 4. Schedule Reminder with Dapr Jobs API

```python
async def schedule_reminder(task_id: int, remind_at: datetime):
    async with httpx.AsyncClient() as client:
        await client.post(
            f"http://localhost:3500/v1.0-alpha1/jobs/reminder-{task_id}",
            json={
                "dueTime": remind_at.isoformat(),
                "data": {"task_id": task_id, "type": "reminder"}
            }
        )
```

---

## 🎨 Dashboard Updates

Update `frontend/app/dashboard/page.tsx`:

1. **Dapr Link**: Change to `http://localhost:3500/v1.0/healthz`
2. **Kafka UI Link**: Change to `http://localhost:9000` (Redpanda Console)
3. **Add Status Indicators**: Show real-time service status
4. **Add Event Stream**: Show live events from Kafka topics

---

## ☁️ Kubernetes Deployment

### Minikube Setup

```bash
# Start Minikube
minikube start --cpus=4 --memory=8192

# Install Dapr
dapr init -k

# Install Redpanda
helm repo add redpanda https://charts.redpanda.com
helm install redpanda redpanda/redpanda --namespace redpanda --create-namespace

# Deploy services
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/dapr-components/
kubectl apply -f k8s/services/
```

### Oracle OKE Setup

```bash
# Create OKE cluster (Always Free)
oci ce cluster create --name todo-cluster --kubernetes-version v1.27.0

# Configure kubectl
oci ce cluster create-kubeconfig --cluster-id <cluster-id>

# Deploy with Helm
helm upgrade --install todo-app ./helm/todo-app \
  --namespace todo \
  --create-namespace \
  --set image.repository=ghcr.io/your-username/todo-backend \
  --set dapr.enabled=true
```

---

## ✅ Acceptance Criteria

- [ ] Redpanda/Kafka running on port 9092
- [ ] Redpanda Console accessible on port 9000
- [ ] Dapr sidecar running on port 3500
- [ ] Dashboard links open working UIs
- [ ] Events published to Kafka topics via Dapr
- [ ] Recurring tasks auto-created
- [ ] Reminders scheduled via Dapr Jobs API
- [ ] Search/Filter/Sort working in UI
- [ ] Priority badges visible on tasks
- [ ] Tags filtering working
- [ ] Minikube deployment successful
- [ ] OKE deployment successful

---

## 🐛 Troubleshooting

### Dapr Sidecar Crashing
- Check if backend is running on port 8001
- Use `--disable-app-health-check` flag
- Check logs: `docker logs dapr-sidecar`

### Kafka Not Accessible
- Ensure port 9092 is not blocked by firewall
- Check Kafka logs: `docker logs kafka`
- Verify advertised listeners configuration

### Redpanda Console Not Loading
- Ensure Kafka is running first
- Check broker connection: `docker logs redpanda-console`
- Use `host.docker.internal` if running on Docker

---

## 📚 Resources

- Dapr Docs: https://docs.dapr.io
- Redpanda Docs: https://docs.redpanda.com
- Kafka Docs: https://kafka.apache.org
- Oracle OKE: https://www.oracle.com/cloud/free/
