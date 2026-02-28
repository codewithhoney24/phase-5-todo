# Dapr Dashboard "Unhealthy" Status - Fix Guide

## Current Issue

Dapr Dashboard showing **"Unhealthy"** status because several Dapr system pods are not in **Ready** state (0/1).

## Root Cause

1. **TLS Certificate Distribution Issue**: Dapr Sentry (certificate authority) is having trouble distributing certificates to other components
2. **Sidecar Injector CrashLoop**: `dapr-sidecar-injector` is in CrashLoopBackOff
3. **Operator/Placement/Scheduler Not Ready**: These components are running but not passing readiness checks

## Quick Fix (Recommended)

Run the fix script:
```bash
fix-dapr-unhealthy.bat
```

This will:
1. Restart all Dapr deployments
2. Delete and recreate StatefulSet pods
3. Wait for stabilization
4. Restart port-forwards

## Manual Fix

### Step 1: Restart All Dapr Components
```bash
kubectl rollout restart deployment -n dapr-system
kubectl delete pod -n dapr-system dapr-placement-server-0 --force --grace-period=0
kubectl delete pod -n dapr-system dapr-scheduler-server-0 dapr-scheduler-server-1 dapr-scheduler-server-2 --force --grace-period=0
```

### Step 2: Wait for Stabilization
```bash
# Wait 2-3 minutes
timeout /t 120
```

### Step 3: Check Status
```bash
kubectl get pods -n dapr-system
```

**Expected Output** (all should show 1/1 Running):
```
dapr-dashboard-xxxxx          1/1   Running
dapr-operator-xxxxx           1/1   Running
dapr-placement-server-0       1/1   Running
dapr-scheduler-server-0       1/1   Running
dapr-scheduler-server-1       1/1   Running
dapr-scheduler-server-2       1/1   Running
dapr-sentry-xxxxx             1/1   Running
dapr-sidecar-injector-xxxxx   1/1   Running
```

### Step 4: Restart Port-Forwards
```bash
taskkill /F /IM kubectl.exe
kubectl port-forward svc/dapr-dashboard -n dapr-system 8080:8080
kubectl port-forward svc/redpanda-console -n redpanda 8081:8080
```

### Step 5: Verify Dashboard
```bash
# Open in browser
start http://localhost:8080

# Or check via curl
curl -s http://localhost:8080 | findstr /i "title"
# Should show: <title>Dapr Dashboard</title>
```

## If Problem Persists

### Option 1: Reinstall Dapr
```bash
# Complete uninstall
dapr uninstall -k --force

# Wait for cleanup
timeout /t 30

# Reinstall
dapr init -k --version 1.16.9

# Wait for installation
timeout /t 60

# Check status
kubectl get pods -n dapr-system
```

### Option 2: Check Logs
```bash
# Check Sentry logs (certificate authority)
kubectl logs -n dapr-system dapr-sentry-xxxxx --tail=50

# Check Operator logs
kubectl logs -n dapr-system dapr-operator-xxxxx --tail=50

# Check Sidecar Injector logs
kubectl logs -n dapr-system dapr-sidecar-injector-xxxxx --tail=50
```

### Option 3: Check Events
```bash
# View Dapr system events
kubectl get events -n dapr-system --sort-by='.lastTimestamp'
```

## Current Status

### Components Working ✅
- **statestore**: Redis state management
- **pubsub**: Redis pub/sub
- **kafka-pubsub**: Kafka event streaming
- **cron-binding**: Scheduled triggers

### Subscriptions Working ✅
- **task-events**: Audit service
- **task-updates**: Backend
- **reminders**: Notification service

### Backend Integration ✅
- **todo-backend**: Dapr sidecar injected (2/2 running)
- **Actor Support**: ReminderActor ready
- **API Logging**: Enabled

### Dashboard Status ⚠️
- **URL**: http://localhost:8080
- **Status**: Showing "Unhealthy" (needs fix)
- **Components Tab**: Working
- **Subscriptions Tab**: Working
- **Actors Tab**: Ready
- **Logs Tab**: Ready

## Access URLs

| Service | URL | Status |
|---------|-----|--------|
| Dapr Dashboard | http://localhost:8080 | ⚠️ Unhealthy |
| Redpanda Console | http://localhost:8081 | ✅ Running |
| Todo Frontend | http://localhost:3000 | ✅ Running |
| Backend API | http://localhost:8001 | ✅ Running |

## Monitoring Commands

```bash
# Check all Dapr pods
kubectl get pods -n dapr-system

# Check specific pod
kubectl describe pod -n dapr-system dapr-operator-xxxxx

# View logs
kubectl logs -n dapr-system dapr-sentry-xxxxx -f

# Check components
kubectl get components -n default

# Check subscriptions
kubectl get subscriptions -n default
```

## Success Criteria

Dashboard will show **"Healthy"** when:
- ✅ All pods show 1/1 Running
- ✅ No CrashLoopBackOff errors
- ✅ No Terminating pods
- ✅ Sentry distributing certificates successfully
- ✅ Operator, Placement, Scheduler all ready

## Notes

- **Restart may take 2-3 minutes** for all components to stabilize
- **Old pods need to fully terminate** before new ones become ready
- **TLS certificates take time** to propagate
- **Dashboard may show stale data** - refresh after pods are ready

## Next Steps

1. Run `fix-dapr-unhealthy.bat`
2. Wait 2-3 minutes
3. Refresh Dapr Dashboard (http://localhost:8080)
4. Verify "Healthy" status
5. Check all 4 tabs (Components, Subscriptions, Actors, Logs)

---

**Last Updated**: 2026-02-27
**Dapr Version**: 1.16.9
