# Dapr Actors Implementation Guide

## Overview

This guide explains the Dapr Actors implementation for the Finance Todo AI Chatbot's reminder system. Dapr Actors provide a simple programming model for implementing stateful, long-running computations in a distributed system.

## What are Dapr Actors?

Dapr Actors are a design pattern that simplifies building stateful, distributed applications. Key characteristics include:

- **Virtual Actors**: Automatically activated and deactivated based on usage
- **Single-threaded**: Each actor instance processes one request at a time
- **Stateful**: Built-in state management with configurable state stores
- **Location Transparent**: Actors can be called regardless of where they're running
- **Timer and Reminder Support**: Built-in support for scheduled operations

### Actor vs Traditional Objects

| Feature | Traditional Object | Dapr Actor |
|---------|-------------------|------------|
| Lifetime | Application lifetime | On-demand activation |
| State | In-memory | Persisted to state store |
| Concurrency | Manual synchronization | Single-threaded execution |
| Distribution | Same process | Distributed across cluster |
| Timers | Application-managed | Dapr-managed |

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Finance Todo AI Chatbot                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │   FastAPI    │    │  Dapr Actor  │    │  PostgreSQL  │       │
│  │   Backend    │◄──►│  Reminder    │◄──►│   State      │       │
│  │   (Port 8001)│    │    Actor     │    │   Store      │       │
│  └──────────────┘    └──────────────┘    └──────────────┘       │
│         │                    │                                   │
│         │                    │                                   │
│         ▼                    ▼                                   │
│  ┌──────────────┐    ┌──────────────┐                           │
│  │   REST API   │    │   Dapr       │                           │
│  │   Endpoints  │    │   Sidecar    │                           │
│  └──────────────┘    └──────────────┘                           │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Implementation Details

### File Structure

```
backend/
├── actors/
│   ├── __init__.py           # Actor module initialization
│   └── reminder_actor.py     # ReminderActor implementation
├── main.py                   # FastAPI app with actor registration
└── requirements.txt          # Dependencies including dapr-ext-fastapi

dapr/
└── components/
    └── actor-config.yaml     # Dapr actor configuration

k8s/
└── backend-deployment.yaml   # Kubernetes deployment with actor annotations
```

### ReminderActor Class

The `ReminderActor` manages task reminders with the following capabilities:

#### Actor Type
- **Name**: `ReminderActor`
- **State Store**: PostgreSQL (via `statestore` component)
- **Identification**: Each actor is uniquely identified by `task_id`

#### Methods

| Method | Description | Parameters |
|--------|-------------|------------|
| `set_reminder` | Create or update a reminder | `task_id`, `message`, `due_time`, `reminder_time` |
| `get_reminder` | Retrieve reminder data | `task_id` |
| `delete_reminder` | Delete a reminder | `task_id` |
| `fire_reminder` | Trigger reminder (called by timer) | `task_id` |
| `update_reminder_status` | Update reminder status | `task_id`, `status` |

#### State Schema

```json
{
  "task_id": "string",
  "message": "string",
  "due_time": "ISO 8601 datetime",
  "reminder_time": "ISO 8601 datetime",
  "created_at": "ISO 8601 datetime",
  "updated_at": "ISO 8601 datetime",
  "status": "pending|fired|dismissed|completed",
  "fired": boolean,
  "fired_at": "ISO 8601 datetime (optional)"
}
```

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/reminders` | Create a new reminder |
| GET | `/reminders/{task_id}` | Get a specific reminder |
| DELETE | `/reminders/{task_id}` | Delete a reminder |
| POST | `/reminders/{task_id}/fire` | Manually trigger reminder |
| GET | `/reminders` | List all reminders (debug) |

### Request/Response Examples

#### Create Reminder

**Request:**
```bash
curl -X POST http://localhost:8001/reminders \
  -H "Content-Type: application/json" \
  -d '{
    "task_id": "task-123",
    "message": "Pay electricity bill",
    "due_time": "2026-02-20T18:00:00Z",
    "reminder_time": "2026-02-20T17:00:00Z"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Reminder created successfully",
  "data": {
    "task_id": "task-123",
    "reminder": {
      "task_id": "task-123",
      "message": "Pay electricity bill",
      "due_time": "2026-02-20T18:00:00Z",
      "reminder_time": "2026-02-20T17:00:00Z",
      "created_at": "2026-02-18T10:00:00Z",
      "status": "pending",
      "fired": false
    }
  }
}
```

#### Get Reminder

**Request:**
```bash
curl http://localhost:8001/reminders/task-123
```

**Response:**
```json
{
  "success": true,
  "data": {
    "task_id": "task-123",
    "reminder": {
      "task_id": "task-123",
      "message": "Pay electricity bill",
      "due_time": "2026-02-20T18:00:00Z",
      "status": "pending",
      "fired": false
    }
  }
}
```

#### Delete Reminder

**Request:**
```bash
curl -X DELETE http://localhost:8001/reminders/task-123
```

**Response:**
```json
{
  "success": true,
  "message": "Reminder deleted successfully",
  "data": {
    "task_id": "task-123"
  }
}
```

## Configuration

### Actor Configuration (actor-config.yaml)

```yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: actor-config
spec:
  actor:
    actorIdleTimeout: "1h"      # Deactivate after 1 hour of inactivity
    actorScanInterval: "30s"    # Scan for idle actors every 30 seconds
    maxReentrancyDepth: 32      # Allow nested actor calls up to 32 levels
    reentrancy:
      enabled: true             # Enable reentrant calls
```

### Kubernetes Deployment Annotations

```yaml
annotations:
  dapr.io/enabled: "true"
  dapr.io/app-id: "backend"
  dapr.io/app-port: "8001"
  dapr.io/config: "actor-config"  # Reference to actor configuration
```

## Deployment

### Step 1: Install Dependencies

```bash
cd backend
pip install -r requirements.txt
```

The `requirements.txt` includes:
```
dapr==1.13.0
dapr-ext-fastapi==1.13.0
```

### Step 2: Build and Deploy

Run the build script:
```bash
build-and-deploy-actors.bat
```

This script:
1. Builds the Docker image
2. Loads it to Minikube
3. Applies the actor configuration
4. Restarts the deployment
5. Waits for rollout completion

### Step 3: Verify Deployment

```bash
# Check pod status
kubectl get pods -n finance-todo -l app=backend

# Check Dapr status
dapr status -k

# Check actor configuration
kubectl get configuration actor-config -n finance-todo
```

## Testing

### Run Test Script

```bash
test-actors.bat
```

### Manual Testing

```bash
# 1. Create a reminder
curl -X POST http://localhost:8001/reminders \
  -H "Content-Type: application/json" \
  -d '{"task_id": "test-001", "message": "Test reminder", "due_time": "2026-02-20T18:00:00Z"}'

# 2. Get the reminder
curl http://localhost:8001/reminders/test-001

# 3. Fire the reminder (manual trigger)
curl -X POST http://localhost:8001/reminders/test-001/fire

# 4. Delete the reminder
curl -X DELETE http://localhost:8001/reminders/test-001
```

### Verify in Dapr Dashboard

1. Open Dapr Dashboard: http://localhost:8080
2. Navigate to **Actors** tab
3. Look for `ReminderActor` instances
4. Check **Components** tab for `statestore`

## Use Cases

### 1. Task Reminders
- Schedule reminders for upcoming tasks
- Send notifications before due dates
- Track reminder delivery status

### 2. Recurring Tasks
- Manage recurring task schedules
- Generate next occurrence automatically
- Handle pattern changes (daily, weekly, monthly)

### 3. Scheduled Notifications
- Email reminders
- Push notifications
- SMS alerts

### 4. Time-based Workflows
- Escalation workflows
- Approval timeouts
- SLA monitoring

## Best Practices

### State Management
- Keep actor state small and JSON-serializable
- Use state store transactions for consistency
- Implement proper error handling for state operations

### Actor Lifecycle
- Design actors to be idempotent
- Handle activation/deactivation gracefully
- Use timers for periodic operations

### Error Handling
- Log all actor operations
- Return meaningful error responses
- Implement retry logic for transient failures

### Performance
- Avoid long-running operations in actor methods
- Use background tasks for heavy operations
- Monitor actor activation patterns

## Troubleshooting

### Common Issues

#### Actor Not Registered
```
Error: Actor type 'ReminderActor' is not registered
```
**Solution**: Ensure `dapr_actor.register_actor(ReminderActor)` is called in startup.

#### State Store Not Configured
```
Error: state store 'statestore' not found
```
**Solution**: Verify the `statestore` component is deployed and `actorStateStore: "true"` is set.

#### Actor Not Activating
```
Error: actor not activated
```
**Solution**: Check Dapr sidecar logs and ensure actor configuration is applied.

### Debug Commands

```bash
# View backend logs
kubectl logs -n finance-todo -l app=backend -c backend

# View Dapr sidecar logs
kubectl logs -n finance-todo -l app=backend -c daprd

# Check actor runtime
dapr status -k

# Verify components
kubectl get components -n finance-todo
```

## Monitoring

### Metrics to Watch
- Actor activation count
- Actor deactivation count
- State store operations
- Timer/reminder firings

### Logging
All actor operations are logged with the following format:
```
✅ ReminderActor initialized for task_id: {task_id}
✅ Reminder saved for task {task_id}: {message}
🔔 Reminder FIRED for task {task_id}: {message}
```

## Future Enhancements

1. **Reminder Aggregation**: Group reminders by user for batch notifications
2. **Priority Queues**: Implement priority-based reminder processing
3. **Multi-channel Notifications**: Support email, SMS, push notifications
4. **Reminder Templates**: Pre-defined reminder templates for common tasks
5. **Analytics**: Track reminder effectiveness and user engagement

## References

- [Dapr Actors Documentation](https://docs.dapr.io/developing-applications/building-blocks/actors/)
- [Dapr Python SDK](https://docs.dapr.io/developing-applications/sdks/python/)
- [Dapr Actor API](https://docs.dapr.io/reference/api/actors_api/)
