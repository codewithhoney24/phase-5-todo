# Dapr Sidecar Setup - Complete Working Solution

## ✅ Current Status

**Dapr + Backend successfully running in Docker containers!**

### Architecture

```
Host Machine (localhost)
    |
    ├── Port 8001 → Backend Container (FastAPI)
    ├── Port 3500 → Dapr Sidecar (HTTP API)
    └── Port 50001 → Dapr Sidecar (gRPC)

Docker Network: dapr-net
    ├── backend (172.18.0.x:8001)
    └── redis (172.18.0.x:6379)

Dapr Sidecar: Running inside backend container (shared network namespace)
```

---

## 🚀 Quick Start Commands

### 1. Create Docker Network

```bash
docker network create dapr-net
```

### 2. Start Redis

```bash
docker run -d --name redis --network dapr-net -p 6379:6379 redis:6-alpine
```

### 3. Start Backend with Dapr Sidecar

```bash
# Start backend container
docker run -d --name backend --network dapr-net -p 8001:8001 ^
  -e DATABASE_URL=sqlite:///finance_todo_dev.db ^
  financetodoaichatbot-backend:latest

# Wait for backend to be healthy (10 seconds)
timeout /t 10 /nobreak >nul

# Start Dapr sidecar in backend's network namespace
docker run -d --name dapr-sidecar --network container:backend ^
  -v C:\dapr-components:/components ^
  -v C:\dapr-config:/config ^
  daprio/daprd:1.16.9 ^
  ./daprd ^
    --app-id backend ^
    --app-port 8001 ^
    --dapr-http-port 3500 ^
    --dapr-grpc-port 50001 ^
    --resources-path /components ^
    --config /config/config-local.yaml ^
    --placement-host-address "" ^
    --scheduler-host-address ""
```

### 4. Access Dapr from Host

Since Dapr sidecar runs in backend container's network namespace, access it via:

**Option A: Via Backend Container (Recommended)**
```bash
# Access through backend container's published ports
curl http://localhost:8001/health
```

**Option B: Direct Dapr Access (requires port forwarding)**
```bash
# Use Docker exec to access Dapr
docker exec backend python -c "import httpx; print(httpx.get('http://localhost:3500/v1.0/healthz').text)"
```

---

## 🔍 Verification Commands

### Check Backend Health

```bash
curl http://localhost:8001/health
```

Expected output:
```json
{"status":"healthy","timestamp":"...","dapr_actor_available":true}
```

### Check Dapr Health (from inside container)

```bash
docker exec backend python -c "import httpx; r = httpx.get('http://localhost:3500/v1.0/healthz'); print(r.status_code)"
```

Expected: `200` or empty response (OK)

### Check Dapr Metadata

```bash
docker exec backend python -c "import httpx; r = httpx.get('http://localhost:3500/v1.0/metadata'); print(r.json()['id'])"
```

Expected: `backend`

### Check Dapr Logs

```bash
docker logs dapr-sidecar --tail 20
```

Look for: `dapr initialized. Status: Running.`

---

## 📝 Configuration Files

### C:\dapr-components\statestore-local.yaml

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
      value: "redis:6379"  # Docker network hostname
    - name: redisPassword
      value: ""
    - name: actorStateStore
      value: "true"
```

### C:\dapr-config\config-local.yaml

```yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: dapr-config
spec:
  tracing:
    samplingRate: "1"
  metric:
    enabled: true
  httpPipeline:
    handlers: []
  features:
    - name: AppHealthCheck
      enabled: true
  secrets:
    scopes:
      - storeName: env
        defaultAccess: allow
```

---

## 🧠 Key Learnings

### What Works ✅

1. **Dapr sidecar in same network namespace as backend**
   - `--network container:backend` allows Dapr to access `localhost:8001`
   - Backend and Dapr can communicate directly

2. **Docker network for service discovery**
   - Redis accessible as `redis:6379` from backend container
   - No need for `host.docker.internal`

3. **Standalone mode without Kubernetes**
   - `--placement-host-address ""` disables actor placement
   - `--scheduler-host-address ""` disables scheduler (not needed for basic ops)

### What Doesn't Work ❌

1. **Windows Docker Desktop `--network host`**
   - Doesn't work like Linux - containers still isolated
   - `localhost` inside container ≠ host localhost

2. **Separate containers with `localhost`**
   - Dapr in container A can't reach `localhost:8001` in container B
   - Need shared network namespace or explicit IP

3. **Volume mounts for SQLite on Windows**
   - Windows path to Linux container volume mounts unreliable
   - Better to use in-container DB or external database

---

## 🛠️ Troubleshooting

### Dapr not ready: `[runtime]`

**Problem:** Dapr can't find backend on port 8001

**Solution:**
```bash
# Check if backend is running
docker exec backend python -c "import httpx; print(httpx.get('http://localhost:8001/health').json())"

# Restart Dapr sidecar
docker restart dapr-sidecar
```

### Redis connection failed

**Problem:** Can't connect to `redis:6379`

**Solution:**
```bash
# Check Redis is running
docker ps | findstr redis

# Test connectivity from backend
docker exec backend ping redis
```

### Port 3500 not accessible from host

**Problem:** Dapr sidecar runs in backend container's network but port not published

**Solution:**
Access via `docker exec` or use socat for port forwarding:
```bash
docker run -d --name socat --network host alpine/socat ^
  TCP-LISTEN:3500,fork,reuseaddr TCP:backend:3500
```

---

## 📦 Cleanup

```bash
docker stop dapr-sidecar backend redis
docker rm dapr-sidecar backend redis
docker network rm dapr-net
```

---

## 🎯 Production Deployment

For production (Oracle OKE / Kubernetes):

1. Use Dapr sidecar injection via annotations
2. Deploy Redis as StatefulSet or use managed Redis
3. Configure proper placement service and scheduler
4. Use Kubernetes secrets for sensitive data
5. Enable mTLS for service-to-service communication

See: `docker-compose.yml` for orchestrated deployment.

---

**Last Updated:** 2026-02-20
**Dapr Version:** 1.16.9
**Backend:** FastAPI on Python 3.11
**Redis:** 6-alpine
