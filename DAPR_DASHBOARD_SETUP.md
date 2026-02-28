# 🎯 Dapr Dashboard UI - Setup Guide

## ✅ Dashboard Link Added

Dashboard page mein **Official Dapr Dashboard UI** ka link add kar diya gaya hai.

---

## 📍 Location

**Dashboard Page**: http://localhost:8080/dashboard

Scroll down to **"Infrastructure Services"** section.

---

## 🟠 Dapr Dashboard Button

```
┌─────────────────────────────────────┐
│  📦 OPEN DAPR DASHBOARD UI     ↗️  │
│     (Amber/Orange Button)          │
└─────────────────────────────────────┘
```

**Details:**
- **URL**: http://localhost:8080
- **Opens**: Official Dapr Dashboard UI
- **Tab**: New tab (_blank)
- **Color**: 🟠 Amber/Orange gradient

---

## 🚀 How to Start Dapr Dashboard

### Step 1: Install Dapr CLI (if not installed)

```bash
# Windows (PowerShell)
powershell -Command "Invoke-RestMethod -Uri https://raw.githubusercontent.com/dapr/cli/master/install/install.ps1 -OutFile install.ps1; .\install.ps1"

# macOS/Linux
curl -fsSL https://raw.githubusercontent.com/dapr/cli/master/install/install.sh | bash
```

### Step 2: Initialize Dapr

```bash
dapr init
```

### Step 3: Start Dapr Dashboard

```bash
dapr dashboard -p 8080
```

**Output:**
```
Dapr Dashboard running on http://localhost:8080
```

### Step 4: Open Dashboard

Click the button on dashboard page OR go to:
```
http://localhost:8080
```

---

## 📊 What You'll See in Dapr Dashboard

### Official Dapr Dashboard Shows:

1. **Dapr Control Plane**
   - Dapr sidecars running in cluster
   - Dapr system components status

2. **Dapr Components**
   - Pub/Sub components (Kafka)
   - State stores (PostgreSQL)
   - Secret stores (Kubernetes)
   - Bindings (Cron, HTTP)

3. **Dapr Subscriptions**
   - Pub/Sub topic subscriptions
   - Event routing rules

4. **Dapr Applications**
   - App IDs
   - App ports
   - Health status

---

## 🔧 Dapr Sidecar URL

**Dapr Sidecar API**: http://localhost:3500

### Available Endpoints:

```
GET  /v1.0/healthz          # Health check
GET  /v1.0/metadata         # App metadata
GET  /v1.0/components       # Dapr components
GET  /v1.0/subscription     # Pub/Sub subscriptions
POST /v1.0/state/statestore # Save state
GET  /v1.0/state/statestore/{key} # Get state
POST /v1.0/publish/{pubsub}/{topic} # Publish event
```

---

## ⚠️ Troubleshooting

### "Can't reach this page" / Connection Refused

**Problem**: Dapr Dashboard not running

**Solution**:
```bash
# Start Dapr Dashboard
dapr dashboard -p 8080

# Keep it running in background
start dapr dashboard -p 8080  # Windows
```

### Dapr Not Initialized

**Problem**: `dapr init` not run

**Solution**:
```bash
dapr init
```

### Port 8080 Already in Use

**Problem**: Another service using port 8080

**Solution**: Use different port
```bash
dapr dashboard -p 8081
```

Then update button URL to: http://localhost:8081

---

## 🎯 Quick Commands

### Check Dapr Status
```bash
dapr status
```

### List Running Dapr Apps
```bash
dapr list
```

### Start App with Dapr Sidecar
```bash
dapr run --app-id finance-todo --app-port 8000 -- uvicorn main:app
```

### View Dapr Logs
```bash
dapr logs --app-id finance-todo
```

---

## 📚 Documentation

- **Official Docs**: https://docs.dapr.io/
- **Dapr Dashboard**: https://docs.dapr.io/operations/dashboard/
- **Dapr CLI**: https://docs.dapr.io/getting-started/install-dapr-cli/

---

## ✅ Summary

| Item | Value |
|------|-------|
| **Dashboard URL** | http://localhost:8080 |
| **Sidecar URL** | http://localhost:3500 |
| **Command** | `dapr dashboard -p 8080` |
| **Button Location** | Dashboard → Infrastructure → Dapr Card |

---

**Bas 2 steps:**

1. Run: `dapr dashboard -p 8080`
2. Click button on dashboard page

**Ho gaya!** 🎉
