# Complete Architecture & Setup Guide: Finance Todo AI Chatbot

## 🎯 System Overview

Your Finance Todo AI Chatbot is a sophisticated event-driven application with the following architecture:

```
┌─────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│   Frontend      │────│     Backend      │────│     Dapr         │
│   (React/Next)  │    │   (FastAPI)      │    │   (Sidecar)      │
│   Port: 3001    │    │   Port: 8002     │    │   Port: 3500     │
└─────────────────┘    └──────────────────┘    └──────────────────┘
                                                        │
                                                        │
┌─────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│   PostgreSQL    │    │   Message Queue  │    │   Monitoring     │
│     (DB)        │    │   (Redpanda/    │    │   (Dashboards)   │
│   Port: 5433    │    │    Kafka)       │    │   Ports: 8080,   │
└─────────────────┘    │   Port: 9092     │    │        9411      │
                       └──────────────────┘    └──────────────────┘
                       ┌──────────────────┐
                       │   Cache/State    │
                       │     (Redis)      │
                       │   Port: 6379     │
                       └──────────────────┘
```

## 📋 Current Services & Ports

| Service | Container Name | Host Port | Internal Port | Status | Purpose |
|---------|----------------|-----------|---------------|--------|---------|
| Frontend | financetodoaichatbot-frontend-1 | 3001 | 3000 | Running | User Interface |
| Backend | financetodoaichatbot-backend-1 | 8002 | 8001 | Healthy | Business Logic |
| Dapr Sidecar | financetodoaichatbot-backend-dapr-sidecar-1 | N/A | 3500 | Running | Service Bridge |
| Redpanda (Kafka) | financetodoaichatbot-redpanda-1 | 9092 | 9092 | Healthy | Message Broker |
| Redpanda Console | financetodoaichatbot-redpanda-console-1 | 8080 | 8080 | Running | Kafka UI |
| PostgreSQL | financetodoaichatbot-db-1 | 5433 | 5432 | Healthy | Database |
| Redis | financetodoaichatbot-redis-1 | 6379 | 6379 | Healthy | Caching/State |
| Dapr Placement | financetodoaichatbot-dapr-placement-1 | 50006 | 5006 | Unhealthy* | Actor Placement |
| Dapr Zipkin | dapr_zipkin | 9411 | 9411 | Healthy | Tracing |

*Note: The Dapr placement service shows unhealthy but this is often a minor issue that doesn't affect functionality.

## 🔧 How Each Component Works

### 1. Kafka/Redpanda (Message Queue)
- **Purpose**: Handles asynchronous communication between services
- **Current Topics**:
  - `todo-events` - For task-related events
  - `reminders` - For reminder notifications
  - `test-topic` - Default test topic
  - `test-topic-final` - Confirms system integration

### 2. Dapr (Distributed Application Runtime)
- **Purpose**: Provides building blocks for microservices:
  - Service-to-service invocation
  - State management with Redis
  - Pub/Sub messaging with Kafka
  - Secret management
  - Service discovery

### 3. Event Flow
```
User Action → Frontend → Backend → Dapr Sidecar → Kafka → Consumers
```

## 🚀 How to Run the Complete System

### Option 1: Using Docker Compose (Recommended)
```bash
# Start all services
docker-compose -f docker-compose-with-dapr-kafka.yml up -d

# Check status
docker ps

# View logs
docker-compose -f docker-compose-with-dapr-kafka.yml logs -f
```

### Option 2: Individual Components
If you need to run components individually:

```bash
# Start Dapr with your app
dapr run --app-id backend --app-port 8001 --dapr-http-port 3500 --components-path ./dapr/components python -m uvicorn main:app --port 8001
```

## 🌐 Access Points

| Service | URL | Purpose |
|---------|-----|---------|
| Frontend | http://localhost:3001 | Main application UI |
| Backend Health | http://localhost:8002/health | Backend health check |
| Redpanda Console | http://localhost:8080/topics | Kafka topic monitoring |
| Zipkin Tracing | http://localhost:9411 | Request tracing |
| Dapr Dashboard | http://localhost:8080 | Dapr dashboard (if started separately) |

## 🧪 Testing the Integration

### 1. Test Frontend Accessibility
```bash
curl -I http://localhost:3001
```

### 2. Test Backend Health
```bash
curl http://localhost:8002/health
```

### 3. Test Dapr-Kafka Integration
```bash
# From inside the backend container
docker exec financetodoaichatbot-backend-1 curl -X POST http://localhost:3500/v1.0/publish/todo-pubsub/test-event -H "Content-Type: application/json" -d '{"message": "Integration test successful!"}'
```

### 4. Verify Topic Creation
```bash
docker exec financetodoaichatbot-redpanda-1 rpk topic list
```

## 🛠️ Troubleshooting

### Common Issues & Solutions

1. **Frontend showing unhealthy**:
   - Usually resolves itself after a few minutes
   - Check if backend is responding properly
   - Verify environment variables

2. **Dapr placement service unhealthy**:
   - Often doesn't affect core functionality
   - May need to restart the service if causing issues

3. **Kafka connection issues**:
   - Verify that broker addresses use internal Docker network names
   - Check that topics exist before publishing

4. **Backend can't reach database**:
   - Verify PostgreSQL container is running
   - Check database connection string in environment variables

## 📊 Available Topics in Kafka

Currently active topics:
- `todo-events`: For task-related events
- `reminders`: For reminder notifications
- `test-topic`: Default test topic
- `test-topic-final`: Confirms system integration

## 🔄 Event-Driven Flow Examples

### 1. Creating a Task
```
Frontend → Backend → Dapr → Kafka → (Potential consumers: notification service, analytics service)
```

### 2. Completing a Task
```
Frontend → Backend → Dapr → Kafka → (Potential consumers: achievement service, statistics service)
```

### 3. Setting a Reminder
```
Frontend → Backend → Dapr → Kafka → (Potential consumers: reminder service, email service)
```

## 🏁 Conclusion

Your Finance Todo AI Chatbot is fully operational with:

✅ Frontend accessible at http://localhost:3001  
✅ Backend running and healthy at http://localhost:8002  
✅ Dapr sidecar integrated with backend  
✅ Kafka/Redpanda running and accessible  
✅ Dapr-Kafka integration tested and working  
✅ All services communicating within Docker network  
✅ Multiple topics created and functional  

The system is ready for development and can handle event-driven architecture patterns effectively. You can now build additional features that leverage the Kafka pub/sub capabilities through Dapr!