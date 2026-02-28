# Dapr Sidecar Setup for Backend Docker Container

This guide explains how to run the backend Docker container with a Dapr sidecar to enable Dapr building blocks (pub/sub, state store, bindings, etc.).

## Problem

The backend Docker container was running without a Dapr sidecar, causing the error:
```
Cannot connect to Dapr sidecar at http://127.0.0.1:3500: All connection attempts failed
```

## Solution

There are two ways to run the backend with Dapr sidecar:

### Option 1: Using `dapr run` with Docker (Recommended for Development)

This method uses the Dapr CLI to automatically inject the sidecar.

#### Step 1: Stop the existing backend container

```batch
stop-backend-container.bat
```

Or manually:
```batch
docker stop backend
docker rm backend
```

#### Step 2: Start backend with Dapr sidecar

```batch
start-backend-docker-dapr.bat
```

Or manually:
```batch
dapr run ^
  --app-id backend ^
  --app-port 8001 ^
  --dapr-http-port 3500 ^
  --dapr-grpc-port 50001 ^
  --resources-path "./dapr/components" ^
  --config "./dapr/config/config.yaml" ^
  -- docker run --rm -i ^
    -e DATABASE_URL=postgresql://user:password@host.docker.internal:5432/todo_db ^
    -e KAFKA_BOOTSTRAP_SERVERS=host.docker.internal:9092 ^
    --add-host host.docker.internal:host-gateway ^
    financetodoaichatbot-backend:latest
```

### Option 2: Using Docker Compose with Sidecar Pattern

This method runs the Dapr sidecar as a separate container sharing the network namespace.

#### Step 1: Stop existing containers

```batch
docker-compose down
```

#### Step 2: Start with Dapr sidecar

```batch
docker-compose -f docker-compose-dapr.yml up -d
```

## Verification

After starting the backend with Dapr, verify the connection:

### Using the verification script

```batch
verify-dapr-connectivity.bat
```

### Manual verification commands

1. **Check Dapr status:**
   ```batch
   dapr status
   ```

2. **Check Dapr health endpoint:**
   ```batch
   curl http://127.0.0.1:3500/v1.0/healthz
   ```

3. **Check Dapr metadata:**
   ```batch
   curl http://127.0.0.1:3500/v1.0/metadata
   ```

4. **Check registered components:**
   ```batch
   curl http://127.0.0.1:3500/v1.0/components
   ```

5. **Check backend health:**
   ```batch
   curl http://127.0.0.1:8001/health
   ```

## Expected Output

When Dapr is properly connected, you should see:

```
✅ Dapr sidecar is responding on HTTP port 3500
✅ Dapr metadata endpoint is accessible
✅ Dapr components endpoint is accessible
✅ Backend health endpoint is responding
```

## Configuration Files

### Dapr Components Location
```
dapr/
├── components/
│   ├── kafka-pubsub.yaml       # Kafka pub/sub (Kubernetes)
│   ├── kafka-pubsub-local.yaml # Kafka pub/sub (Local Docker)
│   ├── statestore.yaml         # PostgreSQL state store
│   ├── bindings.yaml           # Kafka bindings (Kubernetes)
│   ├── bindings-local.yaml     # Kafka bindings (Local Docker)
│   ├── secrets.yaml            # Local file secrets
│   └── actor-config.yaml       # Dapr actor configuration
├── config/
│   └── config.yaml             # Dapr runtime configuration
└── subscriptions/
    └── *.yaml                  # Event subscriptions
```

### Key Configuration Values

| Setting | Value | Description |
|---------|-------|-------------|
| App ID | `backend` | Unique identifier for the backend service |
| App Port | `8001` | Port the backend application listens on |
| Dapr HTTP Port | `3500` | Port for Dapr HTTP API |
| Dapr gRPC Port | `50001` | Port for Dapr gRPC API |

## Troubleshooting

### Issue: Dapr CLI not installed

**Solution:** Install Dapr CLI using one of these methods:

1. **Using Chocolatey:**
   ```batch
   choco install dapr
   ```

2. **Using PowerShell:**
   ```powershell
   iwr -useb https://raw.githubusercontent.com/dapr/cli/master/install/install.ps1 | iex
   ```

3. **Manual download:** https://github.com/dapr/cli/releases

### Issue: Port 3500 already in use

**Solution:** Use a different port:
```batch
dapr run --dapr-http-port 3501 ...
```

Then update your backend code to use port 3501.

### Issue: Components not loading

**Solution:**
1. Verify the `dapr/components` folder exists
2. Check YAML syntax in component files
3. Ensure component files have valid `apiVersion`, `kind`, `metadata`, and `spec` sections

### Issue: Backend cannot connect to Dapr

**Solution:**
1. Ensure backend is configured to use `http://127.0.0.1:3500` for Dapr API
2. Check `DAPR_HTTP_PORT` environment variable is set to `3500`
3. Verify the Dapr sidecar is running: `dapr status`

### Issue: Docker network connectivity

**Solution:** When running in Docker, use `host.docker.internal` to access host services:
```yaml
- name: brokers
  value: "host.docker.internal:9092"
```

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Docker Host                          │
│                                                         │
│  ┌─────────────────┐    ┌─────────────────────────┐    │
│  │   Backend       │    │   Dapr Sidecar          │    │
│  │   Container     │◄──►│   Container             │    │
│  │   Port: 8001    │    │   HTTP: 3500            │    │
│  │                 │    │   gRPC: 50001           │    │
│  └─────────────────┘    └─────────────────────────┘    │
│         │                        │                      │
│         │                        │                      │
│         ▼                        ▼                      │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Dapr Components                     │   │
│  │  - kafka-pubsub (Kafka for pub/sub)             │   │
│  │  - statestore (PostgreSQL for state)            │   │
│  │  - kafka-bindings (Kafka for bindings)          │   │
│  │  - local-secret-store (File-based secrets)      │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

## Quick Reference Commands

```batch
# Stop backend container
docker stop backend && docker rm backend

# Start with Dapr sidecar
start-backend-docker-dapr.bat

# Verify Dapr connectivity
verify-dapr-connectivity.bat

# Check Dapr status
dapr status

# View Dapr logs
dapr logs --app-id backend

# Stop all Docker containers
docker-compose down

# Start with Dapr using docker-compose
docker-compose -f docker-compose-dapr.yml up -d
```

## Next Steps

1. ✅ Run `stop-backend-container.bat` to stop the current backend
2. ✅ Run `start-backend-docker-dapr.bat` to start with Dapr sidecar
3. ✅ Run `verify-dapr-connectivity.bat` to verify the connection
4. ✅ Test Dapr building blocks in your backend code:
   - Publish events: `POST http://127.0.0.1:3500/v1.0/publish/kafka-pubsub/<topic>`
   - Get state: `GET http://127.0.0.1:3500/v1.0/state/statestore/<key>`
   - Save state: `POST http://127.0.0.1:3500/v1.0/state/statestore`
