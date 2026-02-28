# Quick Reference - Dashboard Access

## 🚀 One-Command Setup

### Windows
```cmd
.\port-forward-dashboards.bat
```

### Linux/Mac
```bash
chmod +x port-forward-dashboards.sh
./port-forward-dashboards.sh
```

---

## 📊 Dashboard URLs

| Dashboard | URL | Port | Purpose |
|-----------|-----|------|---------|
| **Dapr Dashboard** | http://localhost:8080 | 8080 | Monitor Dapr sidecars, components, subscriptions |
| **Redpanda Console** | http://localhost:8081 | 8081 | Kafka/Redpanda message broker UI |

---

## 🔧 Manual Commands

### Dapr Dashboard Only
```bash
kubectl port-forward svc/dapr-dashboard -n default 8080:80
```

### Redpanda Console Only
```bash
kubectl port-forward -n finance-todo svc/redpanda-console 8081:8080
```

### Both Dashboards
```bash
# Terminal 1
kubectl port-forward svc/dapr-dashboard -n default 8080:80

# Terminal 2
kubectl port-forward -n finance-todo svc/redpanda-console 8081:8080
```

---

## ✅ Verification

After running port-forward:

1. **Open browser** → http://localhost:8080 (Dapr)
2. **Open browser** → http://localhost:8081 (Redpanda)
3. **Check Dapr** → Should show 5 applications with sidecars
4. **Check Redpanda** → Should show 5 Kafka topics

---

## 🎯 What You'll See

### Dapr Dashboard (8080)
- **Applications**: todo-backend, todo-notification, todo-audit, todo-recurring-task, todo-websocket
- **Components**: kafka-pubsub, statestore
- **Subscriptions**: task-events, reminders, notification-events, audit-events

### Redpanda Console (8081)
- **Topics**: task-events, reminders, notification-events, audit-events, task-updates
- **Messages**: Real-time event stream
- **Consumer Groups**: Service consumers

---

## 🛑 Stop Port Forwarding

### Windows
```cmd
taskkill /F /FI "WINDOWTITLE eq kubectl port-forward*"
```

### Linux/Mac
```bash
pkill -f "kubectl port-forward"
```

Or simply close the terminal windows.

---

## 📝 Frontend Integration

Dashboard page links (already updated):
- Dapr Dashboard Card → http://localhost:8080
- Kafka/Redpanda Dashboard Card → http://localhost:8081

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Port 8080 already in use | Kill process: `lsof -ti:8080 \| xargs kill -9` |
| Service not found | Check namespace: `kubectl get svc -n default` |
| Connection refused | Wait 5 seconds after starting port-forward |
| Dashboard not loading | Check pod status: `kubectl get pods -n default` |

---

## 📚 Related Docs

- `DASHBOARD_PORT_FORWARD_GUIDE.md` - Complete guide
- `README.md` - Main documentation
- `SERVICE_PORTS.md` - All service ports
- `DAPR_KAFKA_VERIFICATION_GUIDE.md` - Verification steps

---

**Last Updated:** February 2026  
**Version:** 1.0
