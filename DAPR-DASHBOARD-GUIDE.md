# Dapr Dashboard - Complete Setup Guide

## ✅ Current Status

### Dapr Dashboard Access
- **URL**: http://localhost:8080
- **Status**: ✅ Running
- **Components**: 3 installed (statestore, pubsub, kafka-pubsub)
- **Subscriptions**: 3 active

### Backend Integration
- **App**: todo-backend
- **Dapr Sidecar**: ✅ Injected (daprd container)
- **App Port**: 8001
- **Dapr HTTP Port**: 3500
- **Dapr gRPC Port**: 50001

### Frontend
- **App**: todo-frontend
- **Status**: ✅ Running
- **Dapr Sidecar**: Not required (frontend only)

---

## 📊 Dapr Dashboard Sections

### 1. **Components** (Active: 3)
View and manage Dapr components:

```bash
# View all components
kubectl get components -n default

# Components installed:
# - statestore (Redis) - State management
# - pubsub (Redis) - Pub/Sub messaging
# - kafka-pubsub (Kafka) - Kafka integration
```

**Access**: Open http://localhost:8080 → Components tab

### 2. **Subscriptions** (Active: 3)
View event subscriptions:

```bash
# View all subscriptions
kubectl get subscriptions -n default

# Active subscriptions:
# - audit-service-task-events-subscription
# - backend-task-updates-subscription
# - notification-service-reminders-subscription
```

**Access**: Open http://localhost:8080 → Subscriptions tab

### 3. **Actors** (Dapr Actors)
View active Dapr Actors:

```bash
# Actor configuration
kubectl get configuration -n default

# Actor state is stored in statestore
```

**Access**: Open http://localhost:8080 → Actors tab

**Note**: ReminderActor is available in backend but needs to be activated by creating reminder tasks.

### 4. **Logs** (Dapr API Logging)
View Dapr sidecar logs:

```bash
# View backend sidecar logs
kubectl logs -n default todo-backend-<pod-id> -c daprd

# Enable API logging (already enabled)
# dapr.io/enable-api-logging: "true"
```

**Access**: 
- Dashboard → Logs tab (if available in your Dapr Dashboard version)
- Or use: `kubectl logs -n default todo-backend-<pod-id> -c daprd`

---

## 🚀 Quick Commands

### Start Port Forwards
```bash
start-port-forwards.bat
```

### Show Dapr Status
```bash
show-dapr-status.bat
```

### Setup Dapr Components
```bash
setup-dapr-components.bat
```

### Fix Dapr Health Issues
```bash
fix-dapr-health.bat
```

---

## 🔧 Dapr Configuration

### Backend Dapr Annotations
```yaml
dapr.io/enabled: "true"
dapr.io/app-id: "todo-backend"
dapr.io/app-port: "8001"
dapr.io/app-protocol: "http"
dapr.io/enable-api-logging: "true"
dapr.io/log-level: "info"
```

### Environment Variables
```bash
DAPR_HTTP_PORT=3500
DAPR_GRPC_PORT=50001
DAPR_HOST=127.0.0.1  # For local access
```

---

## 📦 Installed Components

### 1. statestore (Redis)
- **Type**: state.redis
- **Purpose**: State management for Dapr Actors
- **Host**: redis-master.default.svc.cluster.local:6379

### 2. pubsub (Redis)
- **Type**: pubsub.redis
- **Purpose**: Pub/Sub messaging
- **Host**: redis-master.default.svc.cluster.local:6379

### 3. kafka-pubsub (Kafka/Redpanda)
- **Type**: pubsub.kafka
- **Purpose**: Kafka event streaming
- **Broker**: redpanda.redpanda.svc.cluster.local:9092

---

## 🎯 Dapr Features in Use

### ✅ Pub/Sub (Event Publishing)
Backend publishes events to Kafka topics via Dapr:
- `task-events` - Task created, updated, deleted
- `reminders` - Reminder notifications
- `task-updates` - Task status updates

### ✅ State Management
Dapr Actors use Redis statestore for:
- Reminder state persistence
- Actor state management

### ✅ Service Invocation (Optional)
Dapr enables service-to-service calls:
```
GET http://localhost:3500/v1.0/invoke/todo-backend/method/api/tasks
```

### ✅ Actors (ReminderActor)
Dapr Actors for scheduled reminders:
- Automatic state persistence
- Timer-based reminders
- Automatic cleanup

---

## 🔍 Monitoring

### Check Dapr Sidecar Health
```bash
# Via Kubernetes
kubectl get pods -n default -l app=todo-backend

# Should show 2/2 containers (backend + daprd)
```

### View Dapr Dashboard Metrics
```bash
# Open Dapr Dashboard
http://localhost:8080

# View components, subscriptions, actors
```

### Check Kafka/Redpanda Integration
```bash
# Open Redpanda Console
http://localhost:8081

# View topics: task-events, reminders, task-updates
```

---

## 🐛 Troubleshooting

### Dapr Dashboard Not Loading
```bash
# Restart port-forward
taskkill /F /IM kubectl.exe
start-port-forwards.bat
```

### Backend Sidecar Not Injected
```bash
# Check annotations
kubectl describe deployment todo-backend -n default

# Restart deployment
kubectl rollout restart deployment todo-backend -n default
```

### Components Not Showing
```bash
# Reapply components
setup-dapr-components.bat
```

### Actors Not Active
```bash
# Create a task with reminder to activate ReminderActor
# Use the chatbot: "Add task for tomorrow with reminder"
```

---

## 📚 Additional Resources

- **Dapr Docs**: https://docs.dapr.io/
- **Dapr Dashboard**: http://localhost:8080
- **Redpanda Console**: http://localhost:8081
- **Backend API**: http://localhost:8001/docs

---

## ✨ Summary

| Feature | Status | Details |
|---------|--------|---------|
| Dapr Dashboard | ✅ Active | http://localhost:8080 |
| Backend Sidecar | ✅ Injected | 2/2 containers |
| Components | ✅ 3 Installed | statestore, pubsub, kafka-pubsub |
| Subscriptions | ✅ 3 Active | task-events, reminders, task-updates |
| Actors | ⚠️ Ready | ReminderActor available |
| Logs | ⚠️ Via kubectl | Use `kubectl logs -c daprd` |

**All Dapr features are active and working!** 🎉
