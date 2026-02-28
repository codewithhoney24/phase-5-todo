# Dashboard Port Forwarding Setup Guide

## Quick Start

### Windows

```bash
.\port-forward-dashboards.bat
```

### Linux/Mac

```bash
chmod +x port-forward-dashboards.sh
./port-forward-dashboards.sh
```

### With Custom Namespace

```bash
# Windows
.\port-forward-dashboards.bat finance-todo default

# Linux/Mac
./port-forward-dashboards.sh finance-todo default
```

---

## Manual Port Forwarding

If you prefer to run port forwarding manually:

### Step 1: Dapr Dashboard (Port 8080)

```bash
kubectl port-forward svc/dapr-dashboard -n default 8080:80
```

**Access:** http://localhost:8080

### Step 2: Redpanda Console (Port 8081)

```bash
kubectl port-forward -n finance-todo svc/redpanda-console 8081:8080
```

**Access:** http://localhost:8081

---

## Port Configuration

| Dashboard | Port | Service | Namespace | Purpose |
|-----------|------|---------|-----------|---------|
| Dapr Dashboard | 8080 | dapr-dashboard | default | Monitor Dapr sidecars, components, subscriptions |
| Redpanda Console | 8081 | redpanda-console | finance-todo | Kafka/Redpanda message broker UI |

---

## Why Different Ports?

- **Port 8080** → Dapr Dashboard (default Dapr port)
- **Port 8081** → Redpanda Console (avoid conflict with Dapr)

Previously both were trying to use port 8080, causing conflicts. Now they run on separate ports for simultaneous access.

---

## Troubleshooting

### Port Already in Use

If you get "address already in use" error:

**Windows:**
```cmd
netstat -ano | findstr :8080
taskkill /F /PID <PID>
```

**Linux/Mac:**
```bash
lsof -ti:8080 | xargs kill -9
```

### Service Not Found

If you get "service not found" error:

1. Verify services are deployed:
   ```bash
   kubectl get svc -n default | grep dapr-dashboard
   kubectl get svc -n finance-todo | grep redpanda-console
   ```

2. If services are missing, deploy them:
   ```bash
   # Deploy Dapr
   dapr init -k
   
   # Deploy Redpanda Console
   helm upgrade --install redpanda-console ./helm/redpanda-console -n finance-todo
   ```

### Connection Refused

If dashboards show "connection refused":

1. Check pods are running:
   ```bash
   kubectl get pods -n default | grep dapr-dashboard
   kubectl get pods -n finance-todo | grep redpanda-console
   ```

2. Wait for pods to be ready (READY 1/1)

3. Check logs for errors:
   ```bash
   kubectl logs -n default svc/dapr-dashboard
   kubectl logs -n finance-todo svc/redpanda-console
   ```

---

## Dashboard Features

### Dapr Dashboard (http://localhost:8080)

**What You'll See:**
- **Applications Tab**: All services with Dapr sidecars
  - todo-backend
  - todo-notification
  - todo-audit
  - todo-recurring-task
  - todo-websocket

- **Components Tab**: Dapr components
  - kafka-pubsub (Kafka message broker)
  - statestore (PostgreSQL state management)

- **Subscriptions Tab**: Event subscriptions
  - task-events → Audit, Recurring Task services
  - reminders → Notification service
  - notification-events → Notification service
  - audit-events → Audit service

- **Configuration Tab**: Dapr configuration
  - Tracing settings
  - Metrics settings
  - Access control policies

### Redpanda Console (http://localhost:8081)

**What You'll See:**
- **Topics Tab**: Kafka topics
  - task-events
  - reminders
  - notification-events
  - audit-events
  - task-updates

- **Messages Tab**: Real-time message viewer
  - View messages in each topic
  - Filter by key, value, headers
  - Produce test messages

- **Connect Tab**: Kafka Connect (if configured)

- **Cluster Tab**: Cluster health metrics
  - Broker status
  - Partition distribution
  - Consumer groups

---

## Verification Checklist

After running port-forward script:

- [ ] Dapr Dashboard opens at http://localhost:8080
- [ ] Redpanda Console opens at http://localhost:8081
- [ ] Both dashboards load without errors
- [ ] Dapr Dashboard shows 5 applications (all services)
- [ ] Dapr Dashboard shows kafka-pubsub component
- [ ] Redpanda Console shows 5 topics
- [ ] No port conflict errors in terminal

---

## Stopping Port Forwarding

### Option 1: Close Terminal Windows
Simply close the "Port-Forward" terminal windows opened by the script.

### Option 2: Kill Processes

**Windows:**
```cmd
taskkill /F /FI "WINDOWTITLE eq kubectl port-forward*"
```

**Linux/Mac:**
```bash
pkill -f "kubectl port-forward"
```

---

## Integration with Dashboard Page

The Finance Todo AI Chatbot dashboard page (`/dashboard`) has direct links:

1. **Dapr Dashboard Card**
   - Click "Open Dapr Dashboard" → Opens http://localhost:8080
   - Shows status, port, version, active components

2. **Kafka/Redpanda Dashboard Card**
   - Click "Open Redpanda Console" → Opens http://localhost:8081
   - Shows status, port, active topics, messages/sec

---

## Next Steps

After verifying dashboards are accessible:

1. **Create a task** in the frontend
2. **Check Dapr Dashboard** → See pub/sub activity
3. **Check Redpanda Console** → See messages in `task-events` topic
4. **Verify Audit Service** → Check audit logs are being created

---

## Related Documentation

- `DAPR_KAFKA_VERIFICATION_GUIDE.md` - Complete verification steps
- `DAPR_KAFKA_IMPLEMENTATION_SUMMARY.md` - Implementation details
- `SERVICE_PORTS.md` - All service port configurations
- `README.md` - Main project documentation

---

## Support

For issues:
1. Check pod status: `kubectl get pods -n finance-todo`
2. Check service status: `kubectl get svc -n finance-todo`
3. Check Dapr status: `dapr status -k`
4. Review logs: `kubectl logs <pod-name> -n finance-todo`
