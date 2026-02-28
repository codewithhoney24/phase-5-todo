# Troubleshooting Dapr Actors - Finance Todo AI Chatbot

This guide helps you diagnose and fix common issues with Dapr Actors implementation.

## Table of Contents

1. [Quick Start](#quick-start)
2. [Running Without Dapr](#running-without-dapr)
3. [Common Errors and Solutions](#common-errors-and-solutions)
4. [Checking Dapr Status](#checking-dapr-status)
5. [Restarting Everything](#restarting-everything)
6. [Debug Checklist](#debug-checklist)

---

## Quick Start

### Option 1: Run Backend WITH Dapr (Full Features)

```bash
# Start backend with Dapr sidecar
dapr run --app-id backend --app-port 8001 -- python -m uvicorn main:app --host 0.0.0.0 --port 8001
```

### Option 2: Run Backend WITHOUT Dapr (Basic Features)

```bash
# Start backend without Dapr
cd backend
python -m uvicorn main:app --host 0.0.0.0 --port 8001
```

The backend is designed to work **with or without Dapr**. When Dapr is not available:
- Basic CRUD operations work normally
- Actor endpoints return 503 with helpful error messages
- Health endpoint shows `dapr_actor_available: false`

---

## Running Without Dapr

For local development, you may want to run the backend without Dapr:

### Set Environment Variable

```bash
# Windows (PowerShell)
$env:DAPR_ENABLED="false"

# Windows (CMD)
set DAPR_ENABLED=false

# Linux/Mac
export DAPR_ENABLED=false
```

### Start Backend

```bash
cd backend
python -m uvicorn main:app --host 0.0.0.0 --port 8001
```

### Verify It's Working

```bash
curl http://localhost:8001/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2026-02-18T...",
  "dapr_actor_available": false
}
```

---

## Common Errors and Solutions

### Error 1: "Dapr Actor service is not available" (503)

**Symptom:** Actor endpoints return 503 status code.

**Cause:** Dapr sidecar is not running or not connected.

**Solution:**
```bash
# Start Dapr sidecar with your backend
dapr run --app-id backend --app-port 8001 -- python -m uvicorn main:app --host 0.0.0.0 --port 8001
```

### Error 2: Import Error - `cannot import name 'TimerData'`

**Symptom:** Backend fails to start with import error.

**Cause:** `TimerData` is not available in dapr 1.12.0.

**Solution:** This has been fixed in `reminder_actor.py`. The file no longer imports `TimerData`. If you still see this error:

1. Delete Python cache:
   ```bash
   rmdir /s /q backend\actors\__pycache__
   rmdir /s /q backend\__pycache__
   ```

2. Restart the backend.

### Error 3: "Connection refused" to Dapr sidecar

**Symptom:** Backend logs show connection errors to `http://127.0.0.1:3500`.

**Cause:** Dapr sidecar is not running or running on a different port.

**Solution:**
```bash
# Check Dapr status
dapr status -k

# Check if Dapr is listening
netstat -an | findstr 3500

# Restart Dapr
dapr uninstall
dapr init
```

### Error 4: Actor registration fails

**Symptom:** Logs show "Failed to register ReminderActor".

**Cause:** Dapr sidecar started after backend, or Dapr placement service not running.

**Solution:**
1. Stop the backend
2. Ensure Dapr is running: `dapr status -k`
3. Restart backend with Dapr: `dapr run --app-id backend ...`

### Error 5: PostgreSQL state store not configured

**Symptom:** Actor state operations fail.

**Cause:** Dapr state store component not deployed.

**Solution:**
```bash
# Deploy Dapr components
kubectl apply -f dapr-components/

# Or for local development, use default in-memory state store
# No additional configuration needed
```

---

## Checking Dapr Status

### Check Dapr CLI Installation

```bash
dapr --version
```

Expected output:
```
CLI version: 1.xx.x
Runtime version: 1.xx.x
```

### Check Dapr on Kubernetes

```bash
dapr status -k
```

Expected output:
```
  NAME                   NAMESPACE    HEALTHY  STATUS   REPLICAS  VERSION      AGE  CREATED
  dapr-dashboard         dapr-system  True     Running  1         0.xx.x       ...  ...
  dapr-operator          dapr-system  True     Running  1         1.12.0       ...  ...
  dapr-placement-server  dapr-system  True     Running  1         1.12.0       ...  ...
  dapr-sidecar-injector  dapr-system  True     Running  1         1.12.0       ...  ...
  dapr-sentry            dapr-system  True     Running  1         1.12.0       ...  ...
```

### Check Dapr on Local Machine

```bash
dapr list
```

Expected output:
```
  APP ID     CLI PID   DAPR PID  APP PORT  APP ID              AGE  CREATED
  backend    12345     67890     8001      backend             ...  ...
```

### Check Backend Health

```bash
curl http://localhost:8001/health
```

### Check Dapr Config Endpoint

```bash
curl http://localhost:8001/dapr/config
```

---

## Restarting Everything

### Full Restart (Windows)

```bash
# 1. Stop all running processes
taskkill /F /IM python.exe
taskkill /F /IM daprd.exe

# 2. Clean Python cache
rmdir /s /q backend\__pycache__
rmdir /s /q backend\actors\__pycache__
rmdir /s /q backend\api\__pycache__
rmdir /s /q backend\services\__pycache__

# 3. Restart Dapr (if using Kubernetes)
dapr status -k
# If not healthy:
dapr uninstall -k
dapr init -k

# 4. Start backend with Dapr
dapr run --app-id backend --app-port 8001 -- python -m uvicorn main:app --host 0.0.0.0 --port 8001
```

### Full Restart (Linux/Mac)

```bash
# 1. Stop all running processes
pkill -f "uvicorn"
pkill -f "daprd"

# 2. Clean Python cache
find backend -type d -name "__pycache__" -exec rm -rf {} +

# 3. Restart Dapr
dapr status -k
# If not healthy:
dapr uninstall -k
dapr init -k

# 4. Start backend with Dapr
dapr run --app-id backend --app-port 8001 -- python -m uvicorn main:app --host 0.0.0.0 --port 8001
```

---

## Debug Checklist

Use this checklist to systematically debug Dapr Actors issues:

- [ ] **Dapr CLI Installed**
  ```bash
  dapr --version
  ```

- [ ] **Dapr Running**
  ```bash
  dapr list
  # or for Kubernetes:
  dapr status -k
  ```

- [ ] **Backend Starts Successfully**
  - Check for import errors
  - Check for connection errors
  - Look for "✅ ReminderActor registered with Dapr" in logs

- [ ] **Health Endpoint Works**
  ```bash
  curl http://localhost:8001/health
  ```

- [ ] **Dapr Actor Available**
  - Health response shows `"dapr_actor_available": true`

- [ ] **Can Create Reminder**
  ```bash
  curl -X POST http://localhost:8001/reminders \
    -H "Content-Type: application/json" \
    -d "{\"task_id\": \"test-1\", \"message\": \"Test\", \"due_time\": \"2026-02-20T10:00:00Z\"}"
  ```

- [ ] **Can Get Reminder**
  ```bash
  curl http://localhost:8001/reminders/test-1
  ```

- [ ] **Can Delete Reminder**
  ```bash
  curl -X DELETE http://localhost:8001/reminders/test-1
  ```

- [ ] **Run Test Script**
  ```bash
  test-local-actors.bat
  ```

---

## Additional Resources

- [Dapr Actors Documentation](https://docs.dapr.io/developing-applications/building-blocks/actors/)
- [Dapr Python SDK](https://docs.dapr.io/developing-applications/sdks/python/)
- [Dapr CLI Reference](https://docs.dapr.io/reference/cli/)

## Getting Help

If you're still having issues:

1. Check backend logs for detailed error messages
2. Check Dapr logs: `dapr logs --app-id backend`
3. Review this troubleshooting guide
4. Check the Dapr documentation
5. Search for similar issues in the Dapr GitHub repository
