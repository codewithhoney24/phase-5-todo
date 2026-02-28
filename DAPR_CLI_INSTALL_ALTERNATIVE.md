# 🔧 Dapr CLI Installation - Alternative Methods

## 🚨 Chocolatey Installation Failed

**Error:** Access denied to `C:\ProgramData\chocolatey\lib-bad`

**Reason:** Running without admin rights or Chocolatey lock file issue.

---

## ✅ Solution 1: Manual Installation (Recommended)

### Step 1: Download Dapr CLI

```powershell
# Create directory
mkdir C:\dapr
cd C:\dapr

# Download latest Dapr CLI for Windows
# Visit: https://github.com/dapr/cli/releases
# Download: dapr_windows_amd64.zip (latest version)
```

**Direct Download Link:**
```
https://github.com/dapr/cli/releases/download/v1.13.2/dapr_windows_amd64.zip
```

### Step 2: Extract and Add to PATH

```powershell
# Extract the zip file
# You'll get: dapr.exe

# Create bin directory
mkdir C:\dapr\bin
move dapr.exe C:\dapr\bin\

# Add to PATH (Current Session)
$env:Path += ";C:\dapr\bin"

# Add to PATH (Permanent)
[Environment]::SetEnvironmentVariable("Path", $env:Path + ";C:\dapr\bin", [EnvironmentVariableTarget]::User)
```

### Step 3: Verify Installation

```powershell
# Close and reopen PowerShell
dapr --version

# Expected output: 1.13.2 or higher
```

---

## ✅ Solution 2: Install Using PowerShell Script

### Run PowerShell as Administrator

```powershell
# Right-click PowerShell → Run as Administrator

# Download and run Dapr install script
powershell -Command "iwr -useb https://raw.githubusercontent.com/dapr/cli/master/install/install.ps1 | iex"

# Verify
dapr --version
```

---

## ✅ Solution 3: Fix Chocolatey and Retry

### Step 1: Run as Administrator

1. Right-click PowerShell or CMD
2. Select "Run as Administrator"
3. Then run:

```powershell
# Clear Chocolatey cache
choco cache clear

# Remove failed installation
choco uninstall dapr -y

# Reinstall
choco install dapr -y
```

### Step 2: Fix Chocolatey Lock File

```powershell
# Run as Administrator

# Stop all Chocolatey processes
Get-Process | Where-Object {$_.Name -like "*choco*"} | Stop-Process -Force

# Remove lock files
Remove-Item "C:\ProgramData\chocolatey\lib\4a1ce622c7f80e0793604dde583ae211ed3e0c4f" -Recurse -Force -ErrorAction SilentlyContinue

# Retry installation
choco install dapr -y
```

---

## ✅ Solution 4: Use Scoop Package Manager

### Install Scoop

```powershell
# Run in PowerShell
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
iwr -useb get.scoop.sh | iex
```

### Install Dapr

```powershell
scoop bucket add dapr https://github.com/dapr/scoop-dapr.git
scoop install dapr

# Verify
dapr --version
```

---

## 🎯 Quick Test After Installation

```powershell
# 1. Check version
dapr --version

# 2. Initialize Dapr
dapr init

# 3. Check status
dapr status

# 4. Run backend
cd D:\Finance Todo AI Chatbot\backend
venv\Scripts\activate
dapr run --app-id backend --app-port 8001 --dapr-http-port 3500 --resources-path ../dapr/components -- python -m uvicorn main:app --reload --port 8001
```

---

## 📝 Current Status

### ✅ Backend Running
- **Status:** Running successfully
- **Port:** 8001
- **Mode:** Without Dapr sidecar
- **Events:** Not publishing to Kafka (expected)

### ⏳ Dapr CLI
- **Status:** Not installed yet
- **Next Step:** Choose one installation method above

---

## 🚀 Recommended Path

### For Quick Testing (Now)
Backend is already running without Dapr. You can:
1. Test API endpoints
2. Create tasks
3. Use all features except Kafka event publishing

### For Full Event-Driven (Later)
1. Install Dapr CLI using **Solution 1** (Manual)
2. Initialize: `dapr init`
3. Restart backend with Dapr
4. Events will publish to Kafka
5. Verify in Kafdrop

---

## 📞 Quick Reference

| Task | Command |
|------|---------|
| Download Dapr | https://github.com/dapr/cli/releases |
| Install Path | `C:\dapr\bin\dapr.exe` |
| Add to PATH | `$env:Path += ";C:\dapr\bin"` |
| Verify | `dapr --version` |
| Initialize | `dapr init` |
| Run Backend | `.\start-backend-with-dapr.bat` |

---

**Status:** Backend running without Dapr ✅  
**Next:** Install Dapr CLI manually for full event-driven architecture!
