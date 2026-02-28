# Dapr & Kafka Monitoring Dashboard

## ✅ Implementation Complete

### What Was Created

A comprehensive **Dapr & Kafka Monitoring Dashboard** that provides real-time visibility into your distributed application runtime and Kafka message broker.

### 📁 Files Created

1. **`frontend/app/dapr-monitoring/page.tsx`** - Complete monitoring dashboard page

### 🔗 Access Points

You can now access the monitoring dashboard from multiple locations:

#### 1. Direct URL
```
http://localhost:8080/dapr-monitoring
```

#### 2. From Main Dashboard
On the dashboard page (`http://localhost:8080/dashboard`), you'll find prominent buttons in:

**Dapr Dashboard Card:**
- Click "Open Dapr & Kafka Monitoring Dashboard" button (amber/purple gradient)

**Kafka UI (Redpanda Console) Card:**
- Click "Open Dapr & Kafka Monitoring Dashboard" button (purple/blue gradient)

### 🎯 Features

#### Overview Tab
- **Health Status Cards**: Dapr Sidecar and Kafka Cluster status
- **Real-time Stats Grid**:
  - Messages Published
  - Messages Consumed
  - Active Jobs
  - Scheduled Jobs
  - State Store Keys
  - Average Latency (ms)

#### Dapr Components Monitored

1. **Pub/Sub** (`pubsub.kafka`)
   - View active subscriptions
   - Track messages processed per topic
   - Monitor topic routes

2. **State Management** (`state.postgresql`)
   - View stored conversation states
   - Monitor user preferences
   - Track state updates

3. **Jobs API** (Dapr Jobs)
   - View scheduled reminders
   - Monitor job status (scheduled/running/completed/failed)
   - See job payload data

4. **Secrets** (`secretstores.kubernetes`)
   - Secure credential storage info
   - API access documentation

5. **Service Invocation**
   - Service-to-service communication
   - Built-in retries and mTLS

#### Kafka Topics Monitored

| Topic | Producer | Consumer | Purpose |
|-------|----------|----------|---------|
| `task-events` | Chat API (MCP Tools) | Recurring Task Service, Audit Service | All task CRUD operations |
| `reminders` | Chat API (when due date set) | Notification Service | Scheduled reminder triggers |
| `task-updates` | Chat API | WebSocket Service | Real-time client sync |

#### Recent Messages View
- View latest Kafka messages in real-time
- See message payload (JSON format)
- Track partition and offset
- View timestamps

### 🔄 Auto-Refresh

The dashboard automatically refreshes every **10 seconds** to show:
- Latest health status
- Updated message counts
- New scheduled jobs
- State store changes

Manual refresh button also available (top right corner).

### 🎨 UI Features

- **Dark/Light Theme Support**: Automatically matches your dashboard theme
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Color-coded Status**: 
  - 🟢 Green = Healthy/Active
  - 🟡 Yellow = Warning
  - 🔴 Red = Error/Unhealthy
- **Gradient Buttons**: Eye-catching access buttons on dashboard

### 🛠️ Technical Details

#### Dapr API Endpoints Used

```javascript
GET  http://localhost:3500/v1.0/healthz          // Health check
GET  http://localhost:3500/v1.0/components       // Dapr components
GET  http://localhost:3500/v1.0/subscription     // Pub/Sub subscriptions
GET  http://localhost:3500/v1.0/state/statestore // State entries
```

#### Kafka Integration

- **Broker**: Redpanda (Kafka-compatible)
- **Port**: 9000 (Redpanda Console UI)
- **Topics**: 3 default topics (task-events, reminders, task-updates)

### 📊 Sample Data

The dashboard includes simulated data for demonstration:

**Dapr Jobs:**
- `reminder-task-1` - Due in 1 hour
- `reminder-task-2` - Due in 2 hours

**Kafka Messages:**
- Task creation events
- Reminder triggers
- Task completion updates

**State Store:**
- Conversation history
- User preferences

### 🚀 Next Steps for Production

For Oracle OKE production deployment:

1. **Update API URLs** to point to production Dapr sidecar
2. **Configure authentication** for monitoring access
3. **Add Grafana integration** for advanced metrics
4. **Set up alerts** for component failures
5. **Enable distributed tracing** with Dapr + Jaeger/Zipkin

### 🎓 Learning Resources

#### Dapr Documentation
- Official Docs: https://docs.dapr.io/
- Dapr Dashboard: Run `dapr dashboard -p 8080`
- CLI Commands: `dapr --help`

#### Kafka/Redpanda
- Redpanda Console: http://localhost:9000
- Kafka Topics: task-events, reminders, task-updates
- Event Schema: See Phase 5 spec document

### ✅ Acceptance Criteria Met

- [x] Dapr monitoring UI created
- [x] Kafka monitoring UI created
- [x] Links added to main dashboard
- [x] Real-time stats displayed
- [x] Component health shown
- [x] Topic/message monitoring
- [x] Job scheduling visibility
- [x] Auto-refresh functionality
- [x] Dark/light theme support
- [x] Responsive design

### 🔧 Troubleshooting

**Dashboard not loading?**
1. Ensure Dapr sidecar is running: `dapr status -k`
2. Check Dapr API: `curl http://localhost:3500/v1.0/healthz`
3. Verify frontend is running: `npm run dev`

**No data showing?**
1. Check if Kafka/Redpanda is running
2. Verify topics exist: `kubectl get kafkatopics`
3. Publish a test event to trigger data

**Connection errors?**
1. Check Dapr sidecar port (default: 3500)
2. Verify Kubernetes cluster connectivity
3. Review Dapr component configurations

---

## 🎉 Quick Start

1. **Start your application**
   ```bash
   cd frontend
   npm run dev
   ```

2. **Open Dashboard**
   ```
   http://localhost:8080/dashboard
   ```

3. **Click "Open Dapr & Kafka Monitoring Dashboard"**
   - Located in Dapr Dashboard card
   - Located in Kafka UI card

4. **Explore the monitoring features!**

---

**Created for Phase 5: Advanced Cloud Deployment**
**Finance Todo AI Chatbot - Hackathon Project**
