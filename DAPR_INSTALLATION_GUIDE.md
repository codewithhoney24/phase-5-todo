# 🔧 Dapr CLI Installation & Backend Setup Guide

## 🚨 Current Issues

### Issue 1: Dapr CLI Not Found
```
The term 'dapr' is not recognized as the name of a cmdlet
```

**Solution:** Install Dapr CLI

### Issue 2: Port 8001 Already in Use
```
Only one usage of each socket address is normally permitted
```

**Solution:** Kill existing process (Already done ✅)

---

## ✅ Solution 1: Install Dapr CLI (Windows)

### Option A: Using Chocolatey (Recommended)

```powershell
# 1. Install Chocolatey (if not already installed)
# Run PowerShell as Administrator
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

# 2. Install Dapr CLI
choco install dapr

# 3. Verify installation
dapr --version
```

### Option B: Using PowerShell Script

```powershell
# Run PowerShell as Administrator
powershell -Command "iwr -useb https://raw.githubusercontent.com/dapr/cli/master/install/install.ps1 | iex"

# Verify installation
dapr --version
```

### Option C: Manual Installation

1. Download Dapr CLI from GitHub:
   https://github.com/dapr/cli/releases

2. Extract to `C:\dapr\bin`

3. Add to PATH:
   ```powershell
   $env:Path += ";C:\dapr\bin"
   ```

4. Verify:
   ```powershell
   dapr --version
   ```

---

## ✅ Solution 2: Run Backend Without Dapr (Local Development)

Agar Dapr install nahi karna chahte, toh backend without Dapr bhi chal sakta hai:

```powershell
cd backend
venv\Scripts\activate

# Just run without Dapr
python -m uvicorn main:app --reload --port 8001
```

**Note:** Events Kafka ko publish nahi honge, lekin backend baaki sab kaam karega.

---

## ✅ Solution 3: Run Backend With Dapr (After Installation)

After installing Dapr CLI:

### Step 1: Initialize Dapr

```powershell
# Initialize Dapr locally
dapr init

# Verify Dapr is running
dapr status
```

### Step 2: Run Backend with Dapr

```powershell
cd backend
venv\Scripts\activate

# Run with Dapr sidecar
dapr run `
  --app-id backend `
  --app-port 8001 `
  --dapr-http-port 3500 `
  --dapr-grpc-port 50001 `
  --resources-path ../dapr/components `
  -- python -m uvicorn main:app --reload --port 8001
```

**Expected Output:**
```
Starting Dapr Runtime -- version 1.13.2
App ID: backend
Starting App, port: 8001
✅ Dapr Kafka producer initialized
```

---

## 🎯 Quick Start Scripts

### start-backend-without-dapr.bat
```batch
@echo off
echo Starting Backend without Dapr...
cd /d "%~dp0backend"
call venv\Scripts\activate
python -m uvicorn main:app --reload --port 8001
pause
```

### start-backend-with-dapr.bat
```batch
@echo off
echo Starting Backend with Dapr...
cd /d "%~dp0backend"
call venv\Scripts\activate
dapr run --app-id backend --app-port 8001 --dapr-http-port 3500 --dapr-grpc-port 50001 --resources-path ../dapr/components -- python -m uvicorn main:app --reload --port 8001
pause
```

---

## 📝 Verification Steps

### 1. Check Dapr Installation
```powershell
dapr --version
# Expected: 1.13.x or higher
```

### 2. Check Dapr Status
```powershell
dapr status
# Expected: All components running
```

### 3. Test Backend
```powershell
# Without Dapr
python -m uvicorn main:app --reload --port 8001

# With Dapr
dapr run --app-id backend --app-port 8001 --dapr-http-port 3500 -- python -m uvicorn main:app --reload --port 8001
```

### 4. Test API
```bash
# Health check
curl http://localhost:8001/health

# Create task
curl -X POST "http://localhost:8001/tasks" ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Test Task\",\"user_id\":\"user123\"}"
```

---

## 🛠️ Troubleshooting

### Issue: "Port 8001 already in use"
**Fix:**
```powershell
# Find process using port 8001
netstat -ano | findstr :8001

# Kill the process
taskkill /F /PID <PID_NUMBER>
```

### Issue: "Dapr CLI not found"
**Fix:**
- Reinstall Dapr CLI
- Add to PATH manually
- Restart PowerShell/Terminal

### Issue: "Cannot connect to Dapr sidecar"
**Fix:**
```powershell
# Stop Dapr
dapr stop --app-id backend

# Restart Dapr
dapr run --app-id backend --app-port 8001 --dapr-http-port 3500
```

### Issue: "Components not loaded"
**Fix:**
```powershell
# Check components path
dir ..\dapr\components

# Verify YAML files are valid
kubectl apply --dry-run=client -f ../dapr/components/
```

---

## 📊 Architecture Reminder

```
Backend (8001) + Dapr Sidecar (3500)
    ↓
Dapr Pub/Sub (kafka-pubsub)
    ↓
Kafka Broker (9092)
    ↓
Kafdrop UI (9000) - Monitor messages
```

---

## ✅ Next Steps

1. **Install Dapr CLI** (Choose one method above)
2. **Initialize Dapr:** `dapr init`
3. **Run backend with Dapr**
4. **Test event publishing**
5. **Verify in Kafdrop:** http://localhost:9000

---

**Status:** Choose your installation method and proceed!  
**Date:** February 18, 2026
