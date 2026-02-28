# Finance Todo AI Chatbot - Hackathon Phase 5
## Complete Service Configuration

This document provides a comprehensive overview of all services, ports, and configurations for the Phase 5 deployment.

## Service Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │────│   Backend       │────│   Dapr Sidecar  │
│   Port: 3000    │    │   Port: 8000    │    │   Ports:        │
│   (Next.js)     │    │   (FastAPI)     │    │   HTTP: 3500    │
└─────────────────┘    └─────────────────┘    │   gRPC: 50001   │
                                              └─────────────────┘
                                                       │
                                                       │
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Kafka/Redpanda │◄───│  Dapr Dashboard │    │   PostgreSQL    │
│   Port: 9092    │    │   Port: 8080    │    │   Port: 5432    │
│ (Event Streaming)│    │ (Monitoring)    │    │  (State Store)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Port Configuration

### Application Services
| Service | Port | Protocol | Purpose |
|---------|------|----------|---------|
| Frontend | 3000 | HTTP | Next.js frontend application |
| Backend API | 8000 | HTTP | FastAPI backend with MCP tools |
| Dapr Sidecar (HTTP) | 3500 | HTTP | Dapr runtime for service invocation, pub/sub, state management |
| Dapr Sidecar (gRPC) | 50001 | gRPC | Dapr gRPC communication |
| Dapr Dashboard | 8080 | HTTP | Dapr monitoring and management dashboard |
| Kafka Broker | 9092 | TCP | Kafka message broker |
| Kafka External | 29092 | TCP | Kafka external access |
| PostgreSQL | 5432 | TCP | State store for Dapr |

### Service Descriptions

#### 1. Frontend (Port 3000)
- **Technology**: Next.js application
- **Purpose**: User interface for the Finance Todo AI Chatbot
- **Features**: Task management, search, filter, sort, recurring tasks, due dates & reminders
- **Environment Variables**:
  - `NEXT_PUBLIC_BACKEND_URL=http://localhost:8000`
  - `NEXT_PUBLIC_DAPR_SIDECAR_URL=http://localhost:3500`

#### 2. Backend API (Port 8000)
- **Technology**: FastAPI application
- **Purpose**: Core business logic and API endpoints
- **Features**:
  - Task CRUD operations
  - Advanced features: Recurring Tasks, Due Dates & Reminders, Priorities, Tags, Search, Filter, Sort
  - Kafka event publishing via Dapr
  - State management via Dapr
- **Environment Variables**:
  - `DATABASE_URL=postgresql://user:password@postgres:5432/todo_db`
  - `KAFKA_BOOTSTRAP_SERVERS=localhost:9092`
  - `DAPR_HTTP_PORT=3500`
  - `DAPR_GRPC_PORT=50001`

#### 3. Dapr Sidecar (Ports 3500, 50001)
- **Technology**: Dapr (Distributed Application Runtime)
- **Purpose**: Provides building blocks for microservices
- **Building Blocks Used**:
  - Pub/Sub (Kafka abstraction)
  - State Management (PostgreSQL)
  - Service Invocation
  - Secret Management
  - Bindings (for scheduled tasks)
- **Configuration**: Defined in `dapr/components/` directory

#### 4. Dapr Dashboard (Port 8080)
- **Technology**: Dapr Dashboard
- **Purpose**: Monitor and manage Dapr applications
- **Features**:
  - View Dapr sidecar status
  - Monitor pub/sub activity
  - View state store content
  - Track service invocations

#### 5. Kafka/Redpanda (Ports 9092, 29092)
- **Technology**: Apache Kafka / Redpanda
- **Purpose**: Event streaming platform for the event-driven architecture
- **Topics Used**:
  - `task-events`: All task CRUD operations
  - `reminders`: Scheduled reminder triggers
  - `task-updates`: Real-time client sync
- **Integration**: Accessed via Dapr pub/sub component

#### 6. PostgreSQL (Port 5432)
- **Technology**: PostgreSQL database
- **Purpose**: State store for Dapr
- **Usage**: Stores conversation state, task cache, and other stateful data
- **Integration**: Accessed via Dapr state management component

## Dapr Components Configuration

### 1. Kafka Pub/Sub Component
- **Name**: `kafka-pubsub`
- **Type**: `pubsub.kafka`
- **Purpose**: Event streaming between services
- **Configuration File**: `dapr/components/kafka-pubsub.yaml`

### 2. PostgreSQL State Store Component
- **Name**: `statestore`
- **Type**: `state.postgresql`
- **Purpose**: State management for the application
- **Configuration File**: `dapr/components/statestore.yaml`

### 3. Dapr Configuration
- **Name**: `daprConfig`
- **Purpose**: Global Dapr configuration including tracing, metrics, and access control
- **Configuration File**: `dapr/config/config.yaml`

## Advanced Features Implementation

### 1. Event-Driven Architecture with Kafka
- **Reminder/Notification System**: When a task with a due date is created, publish a reminder event to the `reminders` topic. A separate notification service consumes and sends reminders at the right time.
- **Recurring Task Engine**: When a recurring task is marked complete, publish an event to the `task-events` topic. A separate service consumes it and auto-creates the next occurrence.
- **Activity/Audit Log**: Every task operation publishes to the `task-events` topic. An audit service consumes and maintains a complete history.
- **Real-time Sync Across Clients**: Changes from one client are broadcast to all connected clients via the `task-updates` topic.

### 2. Advanced Features
- **Recurring Tasks**: Automatically creates recurring tasks based on patterns
- **Due Dates & Reminders**: Schedules and sends reminders for upcoming tasks
- **Priorities**: Assigns priority levels to tasks for better organization
- **Tags**: Categorizes tasks with tags for easier filtering
- **Search**: Searches through all tasks with intelligent matching
- **Filter & Sort**: Filters and sorts tasks based on various criteria

## Deployment Options

### 1. Local Development
- Use Docker Compose to run all services locally
- Access services via localhost on their respective ports
- Dapr runs in self-hosted mode

### 2. Minikube (Local Kubernetes)
- Deploy all services to a local Kubernetes cluster
- Use Dapr in Kubernetes mode
- Access services via NodePort or LoadBalancer services

### 3. Cloud Deployment (AKS/GKE)
- Deploy to managed Kubernetes clusters
- Use managed Kafka services (Confluent Cloud, Redpanda Cloud)
- Implement CI/CD pipelines for automated deployments

## Docker Compose Services
The `docker-compose.yml` file defines the following services:
- `redpanda`: Kafka/Redpanda broker
- `redpanda-console`: Kafka UI
- `backend`: FastAPI backend service
- `frontend`: Next.js frontend service
- `postgres`: PostgreSQL database
- `dapr-sidecar-backend`: Dapr sidecar for backend
- `dapr-dashboard`: Dapr dashboard service

## Environment Variables
The application uses the following environment variables across services:

### Backend (.env)
```
DATABASE_URL=postgresql://user:password@postgres:5432/todo_db
KAFKA_BOOTSTRAP_SERVERS=redpanda:29092
DAPR_HTTP_PORT=3500
DAPR_GRPC_PORT=50001
```

### Frontend (.env.local)
```
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
NEXT_PUBLIC_DAPR_SIDECAR_URL=http://localhost:3500
```

This comprehensive setup fulfills all requirements for Hackathon Phase 5, implementing advanced cloud deployment with Dapr and Kafka integration, along with all specified advanced features.