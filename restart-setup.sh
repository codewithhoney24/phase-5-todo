#!/bin/bash

# Script to restart the Docker Compose setup with the fixed configuration

echo "Stopping current containers..."
docker-compose -f docker-compose-with-dapr-kafka.yml down

echo "Building and starting containers with updated configuration..."
docker-compose -f docker-compose-with-dapr-kafka.yml up --build -d

echo "Waiting for services to be ready..."
sleep 30

echo "Checking service statuses..."
docker-compose -f docker-compose-with-dapr-kafka.yml ps

echo ""
echo "Services should now be accessible at:"
echo "Frontend: http://localhost:3001"
echo "Backend health: http://localhost:8001/health (internally) or check via frontend"
echo "Kafka UI: http://localhost:8080/topics"
echo ""
echo "The authentication issue should now be fixed as the frontend can properly communicate with the backend using the correct service name."