#!/bin/bash

# Create Kafka Topics for Finance Todo AI Chatbot
# This script creates all required Kafka topics using kafka-topics.sh

set -e

NAMESPACE="finance-todo"

echo "=========================================="
echo "Creating Kafka Topics for Apache Kafka"
echo "=========================================="
echo ""

# Check kubectl availability
if ! command -v kubectl &> /dev/null; then
    echo "[ERROR] kubectl is not installed"
    exit 1
fi

# Get Kafka pod
echo "[INFO] Finding Kafka broker pod..."
KAFKA_POD=$(kubectl get pods -n "$NAMESPACE" -l app=kafka -o jsonpath="{.items[0].metadata.name}" 2>/dev/null)

if [ -z "$KAFKA_POD" ]; then
    echo "[ERROR] Kafka pod not found"
    echo "Please check if Kafka is deployed"
    kubectl get pods -n "$NAMESPACE"
    exit 1
fi

echo "[INFO] Using Kafka pod: $KAFKA_POD"
echo ""

# Wait for Kafka to be ready
echo "[INFO] Waiting for Kafka to be ready..."
sleep 5

# Create topics using kafka-topics.sh
echo "[INFO] Creating Kafka topics..."
echo ""

# Topic 1: task-events (3 partitions)
echo "[1/5] Creating topic: task-events (3 partitions)"
kubectl exec -n "$NAMESPACE" "$KAFKA_POD" -- \
    kafka-topics.sh --create \
    --bootstrap-server localhost:9092 \
    --topic task-events \
    --partitions 3 \
    --replication-factor 1
echo ""

# Topic 2: reminders (1 partition)
echo "[2/5] Creating topic: reminders (1 partition)"
kubectl exec -n "$NAMESPACE" "$KAFKA_POD" -- \
    kafka-topics.sh --create \
    --bootstrap-server localhost:9092 \
    --topic reminders \
    --partitions 1 \
    --replication-factor 1
echo ""

# Topic 3: notification-events (3 partitions)
echo "[3/5] Creating topic: notification-events (3 partitions)"
kubectl exec -n "$NAMESPACE" "$KAFKA_POD" -- \
    kafka-topics.sh --create \
    --bootstrap-server localhost:9092 \
    --topic notification-events \
    --partitions 3 \
    --replication-factor 1
echo ""

# Topic 4: audit-events (3 partitions)
echo "[4/5] Creating topic: audit-events (3 partitions)"
kubectl exec -n "$NAMESPACE" "$KAFKA_POD" -- \
    kafka-topics.sh --create \
    --bootstrap-server localhost:9092 \
    --topic audit-events \
    --partitions 3 \
    --replication-factor 1
echo ""

# Topic 5: task-updates (1 partition)
echo "[5/5] Creating topic: task-updates (1 partition)"
kubectl exec -n "$NAMESPACE" "$KAFKA_POD" -- \
    kafka-topics.sh --create \
    --bootstrap-server localhost:9092 \
    --topic task-updates \
    --partitions 1 \
    --replication-factor 1
echo ""

echo "=========================================="
echo "Topics Created Successfully!"
echo "=========================================="
echo ""
echo "To verify topics:"
echo "  kubectl exec -n $NAMESPACE $KAFKA_POD -- kafka-topics.sh --list --bootstrap-server localhost:9092"
echo ""
echo "To describe a topic:"
echo "  kubectl exec -n $NAMESPACE $KAFKA_POD -- kafka-topics.sh --describe --topic task-events --bootstrap-server localhost:9092"
echo ""
echo "Access Kafdrop UI:"
echo "  kubectl port-forward -n $NAMESPACE svc/kafdrop 9000:9000"
echo "  Then open: http://localhost:9000"
echo ""
