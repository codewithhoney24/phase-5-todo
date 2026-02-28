# Phase 5 Quickstart Guide

## Overview
This guide provides a quick introduction to getting started with Phase 5 of the Finance Todo AI Chatbot project, which implements advanced features with event-driven architecture using Kafka and Dapr on Oracle Kubernetes Engine.

## Prerequisites

### Local Development
- Docker Desktop with Kubernetes enabled
- Minikube
- kubectl
- Helm 3
- Dapr CLI
- Python 3.11+
- Node.js 18+

### Oracle Cloud Infrastructure (Production)
- Oracle Cloud account
- OCI CLI installed and configured
- OKE cluster access

## Getting Started Locally

### 1. Clone the Repository
```bash
git clone <repository-url>
cd Finance-Todo-AI-Chatbot
```

### 2. Install Dapr Locally
```bash
# Initialize Dapr in local Kubernetes
dapr init -k

# Verify Dapr is running
dapr status -k
```

### 3. Set Up Local Kafka (using Strimzi)
```bash
# Create kafka namespace
kubectl create namespace kafka

# Install Strimzi operator
kubectl apply -f https://strimzi.io/install/latest?namespace=kafka

# Deploy Kafka cluster
kubectl apply -f ./kafka/cluster/kafka-cluster.yaml

# Deploy Kafka topics
kubectl apply -f ./kafka/topics/task-topics.yaml
```

### 4. Deploy Dapr Components
```bash
# Apply Dapr component configurations
kubectl apply -f ./dapr/components/
kubectl apply -f ./dapr/configs/
```

### 5. Run Local Development
```bash
# For backend development
cd backend
pip install -r requirements.txt
uvicorn main:app --reload

# For frontend development
cd frontend
npm install
npm run dev
```

## Architecture Overview

### Services
The system consists of 6 main services:

1. **frontend-service** - Next.js UI
2. **chat-api** - FastAPI + MCP Tools (main backend)
3. **notification-service** - Handles reminder notifications
4. **recurring-task-service** - Manages recurring tasks
5. **audit-service** - Maintains audit logs
6. **websocket-service** - Real-time synchronization

### Event Flow
1. User interacts with frontend
2. Frontend communicates with chat-api via Dapr service invocation
3. Chat-api processes requests and publishes events to Kafka via Dapr pub/sub:
   - `task-events` - All task operations
   - `reminders` - Due date reminders
   - `task-updates` - Real-time sync events
4. Other services consume events and perform actions:
   - Notification service sends reminders
   - Recurring task service creates new tasks
   - Audit service logs operations
   - WebSocket service syncs clients

## Key Technologies

### Dapr Components
- **pubsub.kafka** - For event streaming
- **state.postgresql** - For state management
- **secretstores.kubernetes** - For secrets management
- **bindings.kafka** - For scheduled operations

### Kafka Topics
- `task-events` - All task CRUD operations
- `reminders` - Scheduled reminder triggers
- `task-updates` - Real-time client sync

## Development Workflow

### 1. Adding New Features
1. Update the data model in `docs/data-model.md`
2. Add new API endpoints in the appropriate service
3. If needed, define new Kafka events in `docs/kafka-topics.md`
4. Update Dapr component configurations if needed
5. Create/update tests
6. Update documentation

### 2. Testing Event Flows
1. Publish test events to Kafka topics
2. Verify consumers process events correctly
3. Check logs for any errors
4. Validate state changes in the database

### 3. Local Deployment
```bash
# Deploy all services to local Minikube
helm install todo-frontend ./helm/todo-frontend -f ./helm/todo-frontend/values-local.yaml
helm install todo-backend ./helm/todo-backend -f ./helm/todo-backend/values-local.yaml
helm install todo-notification ./helm/todo-notification -f ./helm/todo-notification/values-local.yaml
helm install todo-recurring-task ./helm/todo-recurring-task -f ./helm/todo-recurring-task/values-local.yaml
helm install todo-audit ./helm/todo-audit -f ./helm/todo-audit/values-local.yaml
helm install todo-websocket ./helm/todo-websocket -f ./helm/todo-websocket/values-local.yaml
```

## Production Deployment

### 1. Prepare OCI and OKE
```bash
# Create OKE cluster (using OCI CLI)
oci ce cluster create --name finance-todo-cluster ...

# Get cluster credentials
oci ce cluster create-kubeconfig --cluster-id <cluster-id>
```

### 2. Set Up Production Dependencies
- Set up Redpanda Cloud account
- Configure Neon DB
- Create Kubernetes secrets for production

### 3. Deploy to Production
```bash
# Deploy using production values
helm install todo-frontend ./helm/todo-frontend -f ./helm/todo-frontend/values-production.yaml --namespace todo-app --create-namespace
helm install todo-backend ./helm/todo-backend -f ./helm/todo-backend/values-production.yaml --namespace todo-app
# ... deploy other services
```

## Troubleshooting

### Common Issues
1. **Dapr sidecar not starting**: Check if Dapr is initialized in Kubernetes
2. **Kafka connection errors**: Verify Kafka cluster is running and accessible
3. **Secret access errors**: Ensure Dapr secrets component is configured correctly
4. **Event processing delays**: Check Kafka consumer lag and service health

### Useful Commands
```bash
# Check Dapr status
dapr status -k

# View Dapr logs
kubectl logs -n dapr-system -l app.kubernetes.io/name=dapr

# Check Kafka topics
kubectl -n kafka run kafka-consumer --image=strimzi/kafka:latest-kafka-3.6.0 --rm -it -- bin/kafka-console-consumer.sh --bootstrap-server taskflow-kafka-kafka-bootstrap:9092 --topic task-events --from-beginning

# Check service logs
kubectl logs -n todo-app -l app=todo-backend
```

## Next Steps

1. Implement the advanced features (recurring tasks, due dates, reminders)
2. Develop the event-driven services (notification, recurring-task, audit, websocket)
3. Test the complete event-driven architecture
4. Deploy to Minikube for local testing
5. Deploy to OKE for production