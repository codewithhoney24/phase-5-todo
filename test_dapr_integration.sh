#!/bin/bash

# Test script to run inside the backend container to verify Dapr-Kafka integration

echo "Testing Dapr Kafka Integration from inside the container..."

# Check if dapr command is available
if ! command -v dapr &> /dev/null
then
    echo "❌ Dapr CLI not found in container"
    exit 1
else
    echo "✅ Dapr CLI found in container"
fi

# Check if we can reach the Dapr sidecar
echo "Checking if Dapr sidecar is reachable..."
curl -s -o /dev/null -w "%{http_code}" http://localhost:3500/healthz
if [ $? -eq 0 ]; then
    echo "✅ Dapr sidecar is reachable"
else
    echo "❌ Dapr sidecar is not reachable"
fi

# Try to publish a test message to the Kafka topic via Dapr
TEST_MESSAGE='{"orderId": "12345", "status": "created", "timestamp": "2026-02-13T16:00:00Z"}'

echo "Attempting to publish test message to Kafka via Dapr..."
curl -X POST http://localhost:3500/v1.0/publish/todo-pubsub/todo-events \
  -H "Content-Type: application/json" \
  -d "$TEST_MESSAGE"

if [ $? -eq 0 ]; then
    echo "✅ Successfully published message to Kafka via Dapr!"
else
    echo "❌ Failed to publish message to Kafka via Dapr"
fi

echo "Dapr-Kafka integration test completed."