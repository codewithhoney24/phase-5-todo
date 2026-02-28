# Port Forwarding Guide

## Quick Start

**Run this batch file to start all port forwards:**
```
start-port-forwards.bat
```

## Ports

| Service | URL | Port | Status |
|---------|-----|------|--------|
| Dapr Dashboard | http://localhost:8080 | 8080 | ✅ Running |
| Redpanda Console | http://localhost:8081 | 8081 | ✅ Running |

## Manual Port Forward Commands

### Dapr Dashboard
```bash
kubectl port-forward svc/dapr-dashboard -n dapr-system 8080:8080
```

### Redpanda Console
```bash
kubectl port-forward svc/redpanda-console -n redpanda 8081:8080
```

## Troubleshooting

### If Dapr Dashboard shows "Unhealthy"

**Option 1: Quick Fix (Recommended)**
```
fix-dapr-health.bat
```

**Option 2: Complete Reinstall**
```
fix-dapr-install.bat
```

**Option 3: Manual Fix**
```bash
# Restart Dapr components
kubectl rollout restart deployment -n dapr-system
kubectl delete pod -n dapr-system dapr-placement-server-0 --force --grace-period=0
kubectl delete pod -n dapr-system dapr-scheduler-server-0 dapr-scheduler-server-1 dapr-scheduler-server-2 --force --grace-period=0

# Wait 30 seconds for pods to stabilize
timeout /t 30

# Check status
kubectl get pods -n dapr-system
```

### If page shows "ERR_CONNECTION_REFUSED"

1. **Check if port-forward is running:**
   ```bash
   netstat -ano | findstr ":8080 :8081"
   ```

2. **If ports are not listening, run:**
   ```
   start-port-forwards.bat
   ```

3. **Or manually start port-forward:**
   ```bash
   # For Dapr
   kubectl port-forward svc/dapr-dashboard -n dapr-system 8080:8080
   
   # For Redpanda (in new terminal)
   kubectl port-forward svc/redpanda-console -n redpanda 8081:8080
   ```

### Check Kubernetes Services

```bash
# Check Dapr Dashboard service
kubectl get svc -n dapr-system

# Check Redpanda Console service
kubectl get svc -n redpanda

# Check if pods are running
kubectl get pods -n dapr-system
kubectl get pods -n redpanda
```

### Check Dapr Component Health

```bash
# View all Dapr pods
kubectl get pods -n dapr-system

# Check specific pod logs
kubectl logs -n dapr-system dapr-operator-<pod-id>
kubectl logs -n dapr-system dapr-placement-server-0
kubectl logs -n dapr-system dapr-scheduler-server-0
```

## Stop Port Forwards

To stop port forwarding, find and kill the kubectl processes:
```bash
taskkill /F /IM kubectl.exe
```

Or use Task Manager to end `kubectl.exe` processes.

## Helper Scripts

| Script | Purpose |
|--------|---------|
| `start-port-forwards.bat` | Start port forwards |
| `fix-dapr-health.bat` | Fix unhealthy Dapr components |
| `fix-dapr-install.bat` | Complete Dapr reinstall |
| `check-dashboard-status.bat` | Check dashboard accessibility |
