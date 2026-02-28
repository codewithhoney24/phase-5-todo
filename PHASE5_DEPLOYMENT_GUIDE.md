# Phase 5 Deployment Guide - Finance Todo AI Chatbot

## 📋 Overview

Complete Phase 5 deployment with:
- ✅ Lightweight Redpanda (Kafka alternative) - 512MB RAM only
- ✅ Dapr Pub/Sub for event-driven architecture
- ✅ Backend (FastAPI) with Dapr Sidecar
- ✅ Frontend (Next.js) with Dapr Sidecar
- ✅ Notification Service (consumes reminders)
- ✅ Neon DB as external state store

---

## 🚀 Quick Deploy (One Command)

### PowerShell:
```powershell
.\deploy-phase5.ps1
```

### CMD:
```cmd
deploy-phase5.bat
```

---

## 📦 Manual Step-by-Step Deployment

### Step 1: Deploy Redpanda (Lightweight Kafka)

```bash
kubectl apply -f k8s/redpanda-single-node.yaml
```

**Resources:**
- CPU: 100m request, 500m limit
- Memory: 256Mi request, 512Mi limit
- Storage: 1Gi

**Wait for ready:**
```bash
kubectl get pods -n redpanda -w
```

---

### Step 2: Create Kafka Topics

```bash
kubectl apply -f k8s/kafka-topics-job.yaml
```

**Topics created:**
- `task-events` - All task CRUD operations
- `reminders` - Scheduled reminder triggers
- `task-updates` - Real-time client sync

**Verify:**
```bash
kubectl get jobs -n redpanda
kubectl logs job/kafka-topics-create -n redpanda
```

---

### Step 3: Deploy Dapr Components

#### 3.1 Pub/Sub (Kafka/Redpanda)

```bash
kubectl apply -f dapr/components/pubsub-kafka.yaml
```

**Configuration:**
- Brokers: `redpanda.redpanda.svc.cluster.local:9092`
- Consumer Group: `finance-todo-service`
- Max concurrent handlers: 10

#### 3.2 State Store (Neon DB)

```bash
kubectl apply -f dapr/components/statestore-neon.yaml
```

**⚠️ IMPORTANT:** Update connection string in `statestore-neon.yaml`:

```yaml
stringData:
  connectionString: "postgresql://YOUR_USER:YOUR_PASSWORD@ep-xxx.us-east-2.aws.neon.tech/dbname?sslmode=require"
```

**Verify:**
```bash
kubectl get components
```

---

### Step 4: Deploy Backend (FastAPI + Dapr)

```bash
kubectl apply -f k8s/backend-deployment.yaml
```

**Dapr Annotations:**
```yaml
dapr.io/enabled: "true"
dapr.io/app-id: "todo-backend"
dapr.io/app-port: "8000"
```

**Environment Variables (Update in YAML):**
- `DATABASE_URL` - Your Neon DB connection
- `OPENAI_API_KEY` - Your OpenAI API key
- `JWT_SECRET` - Random secure string

**Verify:**
```bash
kubectl get pods -l app=todo-backend
kubectl logs -l app=todo-backend -c backend
```

**Backend publishes events via Dapr:**
```python
# Example: Publish to task-events topic
import httpx

await httpx.post(
    "http://localhost:3500/v1.0/publish/kafka-pubsub/task-events",
    json={
        "event_type": "created",
        "task_id": 123,
        "user_id": "user_456"
    }
)
```

---

### Step 5: Deploy Frontend (Next.js + Dapr)

```bash
kubectl apply -f k8s/frontend-deployment.yaml
```

**Access:**
- NodePort: `http://localhost:30000`

**Verify:**
```bash
kubectl get pods -l app=todo-frontend
```

---

### Step 6: Deploy Notification Service

```bash
kubectl apply -f k8s/notification-service.yaml
```

**How it works:**
1. Backend publishes to `reminders` topic via Dapr
2. Notification Service automatically receives via Dapr Subscription
3. Sends email/push notification to user

**Dapr Subscription:**
```yaml
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: notification-reminders-subscription
spec:
  topic: reminders
  routes:
    http:
      path: /api/notifications/remind
  pubsubname: kafka-pubsub
  scopes:
  - notification-service
```

---

## 🔍 Verification Commands

### Check All Pods
```bash
kubectl get pods
```

Expected output:
```
NAME                                    READY   STATUS    RESTARTS   AGE
todo-backend-7d9f8b6c5-x2v4n           2/2     Running   0          5m
todo-frontend-5c8d7b9a4-k9m2p          2/2     Running   0          4m
notification-service-6b7c8d9e-n3p5q    2/2     Running   0          3m
redpanda-0                             1/1     Running   0          10m
```

### Check Dapr Apps
```bash
dapr apps -k
```

Expected output:
```
APP ID              NAMESPACE   CLUSTER ID  APP PORT  PROTOCOL
todo-backend        default                 8000      http
todo-frontend       default                 3000      http
notification-service default                8002      http
```

### Check Dapr Components
```bash
kubectl get components
```

Expected output:
```
NAME           AGE
kafka-pubsub   10m
statestore     10m
```

### Check Services
```bash
kubectl get svc
```

---

## 🔌 Port Forwarding

### Option 1: Manual Port Forwarding

```powershell
# Terminal 1 - Frontend
kubectl port-forward svc/todo-frontend 30000:3000

# Terminal 2 - Backend
kubectl port-forward svc/todo-backend 8000:8000

# Terminal 3 - Dapr Dashboard
kubectl port-forward svc/dapr-dashboard 8080:80 -n dapr-system
```

### Option 2: Automated Script

```powershell
.\port-forward-all.ps1
```

---

## 🌐 Access URLs

| Service | URL | Port |
|---------|-----|------|
| Frontend | http://localhost:30000 | 30000 |
| Backend API Docs | http://localhost:8000/docs | 8000 |
| Dapr Dashboard | http://localhost:8080 | 8080 |

---

## 🧪 Testing Event-Driven Architecture

### Test 1: Publish Task Event

```bash
curl -X POST http://localhost:3500/v1.0/publish/kafka-pubsub/task-events \
  -H "Content-Type: application/json" \
  -d '{"event_type": "created", "task_id": 1, "title": "Test Task"}'
```

### Test 2: Check Notification Service Logs

```bash
kubectl logs -l app=notification-service -c notification-service
```

### Test 3: View Dapr Logs

```bash
dapr logs --app-id todo-backend -k
```

---

## 🛠️ Troubleshooting

### Redpanda Not Ready
```bash
kubectl describe pod redpanda-0 -n redpanda
kubectl logs redpanda-0 -n redpanda
```

### Backend Pod CrashLoopBackOff
```bash
kubectl describe pod <backend-pod-name>
kubectl logs <backend-pod-name> -c backend
kubectl logs <backend-pod-name> -c daprd
```

### Dapr Component Not Found
```bash
kubectl get components
kubectl describe component kafka-pubsub
```

### Check Dapr Sidecar Injection
```bash
kubectl get pod <pod-name> -o jsonpath='{.metadata.annotations}'
```

Should show:
```json
"dapr.io/enabled": "true"
"dapr.io/app-id": "todo-backend"
```

---

## 📊 Resource Usage

| Service | CPU Request | CPU Limit | Memory Request | Memory Limit |
|---------|-------------|-----------|----------------|--------------|
| Redpanda | 100m | 500m | 256Mi | 512Mi |
| Backend | 100m | 500m | 256Mi | 512Mi |
| Frontend | 100m | 500m | 256Mi | 512Mi |
| Notification | 50m | 200m | 128Mi | 256Mi |

**Total:** ~1.4GB RAM (well within 3GB limit)

---

## 🎯 Architecture Flow

```
┌─────────────┐     ┌─────────────────┐     ┌──────────────┐
│  Frontend   │────▶│  Backend (API)  │────▶│  Redpanda    │
│  (Next.js)  │     │  (FastAPI+Dapr) │     │  (Kafka)     │
└─────────────┘     └─────────────────┘     └──────────────┘
                           │                       │
                           │                       ├────▶ task-events
                           │                       ├────▶ reminders
                           │                       └────▶ task-updates
                           │
                    ┌──────┴──────┐
                    │             │
              ┌─────▼─────┐ ┌────▼────────┐
              │ Neon DB   │ │ Notification│
              │(StateStore)│ │  Service    │
              └───────────┘ └─────────────┘
```

---

## ✅ Deployment Checklist

- [ ] Redpanda pod running (1/1)
- [ ] Kafka topics created (task-events, reminders, task-updates)
- [ ] Dapr pubsub component deployed
- [ ] Dapr statestore component deployed
- [ ] Backend pod running with sidecar (2/2)
- [ ] Frontend pod running with sidecar (2/2)
- [ ] Notification service running with sidecar (2/2)
- [ ] Dapr apps showing all 3 services
- [ ] Port forwarding working
- [ ] Frontend accessible at http://localhost:30000
- [ ] Backend docs accessible at http://localhost:8000/docs
- [ ] Dapr dashboard accessible at http://localhost:8080

---

## 📝 Next Steps

1. Update secrets in `backend-deployment.yaml` with your actual values
2. Update Neon DB connection string in `statestore-neon.yaml`
3. Build and push Docker images to container registry
4. Update image names in deployment YAMLs
5. Test complete event flow
6. Monitor with Dapr dashboard

---

## 🎉 Success!

Agar sab kuch chal raha hai to:

1. ✅ Frontend open karein: http://localhost:30000
2. ✅ Task create karein with due date
3. ✅ Backend `task-events` topic par event publish karega
4. ✅ Notification Service reminder receive karega
5. ✅ Dapr dashboard par apps dikhengi

**Phase 5 Complete! 🚀**
