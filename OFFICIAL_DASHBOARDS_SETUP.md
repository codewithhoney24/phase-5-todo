# 🎯 Official Dapr & Redpanda Dashboards - Updated Setup

## ✅ Official Dashboard Links Added

Dashboard page mein **official Dapr Dashboard** aur **official Redpanda Console** ke direct links laga diye gaye hain.

---

## 📍 Location

**Dashboard Page**: http://localhost:8080/dashboard

Scroll down to **"Infrastructure Services"** section.

---

## 🟠 Dapr Dashboard (Official)

### Button Details
```
┌─────────────────────────────────────┐
│  🎯 DAPR DASHBOARD (OFFICIAL) ↗️   │
│     (Amber/Orange Button)          │
└─────────────────────────────────────┘
```

**URL**: http://localhost:8081
**Port**: 8081
**Tab**: New tab (_blank)

### Start Dapr Dashboard

**Step 1:** Open terminal/command prompt

**Step 2:** Run command:
```bash
dapr dashboard -p 8081
```

**Output:**
```
Dapr Dashboard running on http://localhost:8081
```

**Step 3:** Click button on dashboard page OR go to http://localhost:8081

### What You'll See

Official Dapr Dashboard shows:
- ✅ Dapr Control Plane status
- ✅ Dapr Sidecars running in cluster
- ✅ Dapr Components (Pub/Sub, State, Secrets)
- ✅ Dapr Subscriptions (Kafka topics)
- ✅ Dapr Applications list

---

## 🟣 Redpanda Console - Topics Page (Official)

### Button Details
```
┌─────────────────────────────────────┐
│  🎯 REDPANDA CONSOLE - TOPICS ↗️   │
│     (Purple/Blue Button)           │
└─────────────────────────────────────┘
```

**URL**: http://localhost:8080/topics
**Port**: 8080
**Path**: /topics
**Tab**: New tab (_blank)

### Start Redpanda Console

**Step 1:** Open terminal/command prompt

**Step 2:** Run command:
```bash
docker run -p 8080:8080 redpandadata/console
```

**Output:**
```
Starting Redpanda Console...
Console running on http://localhost:8080
```

**Step 3:** Click button on dashboard page OR go to http://localhost:8080/topics

### What You'll See

Official Redpanda Console shows:
- ✅ **Topics Page** (default view)
- ✅ Kafka Topics (task-events, reminders, task-updates)
- ✅ Messages in each topic (JSON view)
- ✅ Consumer groups
- ✅ Topic configurations
- ✅ Produce/consume messages manually
- ✅ Message inspection and debugging

---

## 🚀 Start Both Dashboards

### Windows (PowerShell)

**Terminal 1 - Dapr Dashboard:**
```powershell
dapr dashboard -p 8081
```

**Terminal 2 - Redpanda Console:**
```powershell
docker run -p 8080:8080 redpandadata/console
```

### Linux/macOS

**Terminal 1 - Dapr Dashboard (background):**
```bash
dapr dashboard -p 8081 &
```

**Terminal 2 - Redpanda Console:**
```bash
docker run -p 8080:8080 redpandadata/console
```

---

## 🔧 Troubleshooting

### "Can't reach this page" - Dapr Dashboard

**Problem**: Dapr Dashboard not running

**Solution:**
```bash
# Check if Dapr is installed
dapr --version

# Initialize Dapr if not done
dapr init

# Start Dapr Dashboard on port 8081
dapr dashboard -p 8081
```

### "Can't reach this page" - Redpanda Console

**Problem**: Redpanda Console container not running

**Solution:**
```bash
# Check if Docker is running
docker ps

# Pull latest Redpanda Console image
docker pull redpandadata/console

# Start Redpanda Console on port 8080
docker run -p 8080:8080 redpandadata/console
```

### Port Already in Use

**Problem**: Port 8080 or 8081 already occupied

**Solution:**
```bash
# Use different port for Dapr
dapr dashboard -p 8082

# Use different port for Redpanda
docker run -p 8081:8080 redpandadata/console
```

Then update the URLs in dashboard page.

---

## 📊 Dashboard Configuration

| Feature | Dapr Dashboard | Redpanda Console |
|---------|----------------|------------------|
| **URL** | http://localhost:8081 | http://localhost:8080/topics |
| **Port** | 8081 | 8080 |
| **Path** | / (root) | /topics |
| **Shows** | Dapr components, sidecars, subscriptions | Kafka topics, messages, consumers |
| **Start Command** | `dapr dashboard -p 8081` | `docker run -p 8080:8080 redpandadata/console` |
| **Button Color** | 🟠 Amber/Orange | 🟣 Purple/Blue |
| **Type** | Official Dapr UI | Official Redpanda UI |

---

## ✅ Quick Reference

### Access from Dashboard

1. **Open**: http://localhost:8080/dashboard
2. **Scroll**: Infrastructure Services section
3. **Click**:
   - 🟠 Amber button → Dapr Dashboard (http://localhost:8081)
   - 🟣 Purple button → Redpanda Console Topics (http://localhost:8080/topics)

### Direct Access

- **Dapr Dashboard**: http://localhost:8081
- **Redpanda Console Topics**: http://localhost:8080/topics

### Start Commands

```bash
# Terminal 1 - Dapr
dapr dashboard -p 8081

# Terminal 2 - Redpanda Console  
docker run -p 8080:8080 redpandadata/console
```

---

## 📚 Documentation

### Dapr
- **Official Docs**: https://docs.dapr.io/
- **Dapr Dashboard**: https://docs.dapr.io/operations/dashboard/
- **Dapr CLI**: https://docs.dapr.io/getting-started/install-dapr-cli/

### Redpanda
- **Redpanda Console Docs**: https://docs.redpanda.com/docs/console/
- **Redpanda Console GitHub**: https://github.com/redpandadata/console
- **Kafka Topics**: task-events, reminders, task-updates

---

## 🎯 Summary

| Dashboard | URL | Port | Start Command | Button |
|-----------|-----|------|---------------|--------|
| **Dapr** | http://localhost:8081 | 8081 | `dapr dashboard -p 8081` | 🟠 Amber |
| **Redpanda Topics** | http://localhost:8080/topics | 8080 | `docker run -p 8080:8080 redpandadata/console` | 🟣 Purple |

---

**Bas 2 commands run karo aur dashboard buttons click karo!**

**Official UIs khul jayengi!** 🎉
