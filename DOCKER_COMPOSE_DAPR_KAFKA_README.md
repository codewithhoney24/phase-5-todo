# Docker Compose Setup for Finance Todo AI Chatbot with Dapr and Kafka

This document explains how to use the Docker Compose setup that includes Dapr services and Kafka (Redpanda) for the Finance Todo AI Chatbot.

## Services Included

### Core Application Services
- **db**: PostgreSQL database for storing application data
- **backend**: The main backend service for the application
- **frontend**: The Next.js frontend application

### Dapr Services
- **dapr-placement**: Dapr placement service for actor placement and coordination
- **backend-dapr-sidecar**: Dapr sidecar for the backend service (in the main compose file)

### Message Queue Services
- **redpanda**: Kafka-compatible message broker for event streaming
- **redpanda-console**: Web UI for managing and monitoring Redpanda/Kafka topics

### State Management
- **redis**: Redis instance for state management and caching

## Docker Compose Files

### 1. Main Compose File (`docker-compose.yml`)
- Production-ready setup with resource limits
- Includes all services with proper networking and health checks
- Uses labels for Dapr integration

### 2. Local Development (`docker-compose-local.yml`)
- Simplified setup for local development
- Uses container names for easier identification
- Suitable for development workflow

### 3. Dapr + Kafka Setup (`docker-compose-with-dapr-kafka.yml`)
- Focuses specifically on Dapr and Kafka integration
- Includes all necessary Dapr components
- Good for testing Dapr functionality

### 4. Production Setup (`docker-compose.prod.yml`)
- Production-grade configuration with resource constraints
- Uses pre-built images instead of building from source
- Includes deployment configurations for orchestration

## Environment Variables

Create a `.env` file in the project root with the following variables:

```bash
# Database
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
DATABASE_URL=postgresql://postgres:postgres@db:5432/financetodo

# Application
OPENAI_API_KEY=your_openai_api_key_here
AUTH_SECRET=your_auth_secret_here
FRONTEND_URL=http://localhost:3000

# Kafka/Redpanda
REDPANDA_BROKERS=redpanda:29092
```

## Running the Services

### Starting All Services
```bash
# Using the main compose file
docker-compose up -d

# Using the local development file
docker-compose -f docker-compose-local.yml up -d

# Using the Dapr + Kafka setup
docker-compose -f docker-compose-with-dapr-kafka.yml up -d
```

### Stopping All Services
```bash
docker-compose down
# or for specific compose file
docker-compose -f docker-compose-local.yml down
```

### Viewing Logs
```bash
# View logs for all services
docker-compose logs -f

# View logs for specific service
docker-compose logs -f backend
```

## Dapr Integration

The backend service is integrated with Dapr for:
- State management using Redis
- Pub/Sub messaging using Kafka (Redpanda)
- Service invocation
- Actor pattern implementation

Dapr sidecar communicates with the backend service on port 3500 (HTTP) and 50001 (gRPC).

## Kafka/Redpanda Integration

Redpanda serves as a Kafka-compatible message broker for:
- Event streaming
- Asynchronous processing
- Microservice communication

The Redpanda Console is available at http://localhost:8080 for monitoring topics and messages.

## Health Checks

All services include health checks:
- Database: Uses `pg_isready` to verify PostgreSQL connectivity
- Backend: Checks the `/health` endpoint
- Frontend: Checks the root URL
- Redis: Pings the Redis server
- Redpanda: Runs `rpk cluster info` command

## Networking

All services run on a shared network called `app-network` for proper inter-service communication.

## Volumes

Persistent volumes are used for:
- PostgreSQL data storage
- Redis data persistence
- Redpanda data storage

## Troubleshooting

### Common Issues

1. **Port conflicts**: Make sure ports 3000, 8001, 5432, 6379, 9092, 9644, 50006 are available

2. **Dapr sidecar not connecting**: Check that the backend service is running before the Dapr sidecar

3. **Database connection issues**: Verify that the database is healthy before starting dependent services

4. **Environment variables not loaded**: Make sure to create the `.env` file with required variables

### Useful Commands

```bash
# Check service status
docker-compose ps

# Execute commands inside containers
docker-compose exec backend bash

# Build services without starting them
docker-compose build

# View resource usage
docker stats
```