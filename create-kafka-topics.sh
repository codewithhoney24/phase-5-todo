#!/bin/bash

# Create Kafka Topics for Finance Todo AI Chatbot
# This script creates all required Kafka topics manually

echo "=========================================="
echo "Creating Kafka Topics..."
echo "=========================================="
echo ""

# Check kubectl availability
if ! command -v kubectl &> /dev/null; then
    echo "[ERROR] kubectl is not installed"
    exit 1
fi

# Get Redpanda pod
echo "[INFO] Finding Redpanda broker pod..."
REDPANDA_POD=$(kubectl get pods -n finance-todo -l app=redpanda -o jsonpath="{.items[0].metadata.name}" 2>/dev/null)

if [ -z "$REDPANDA_POD" ]; then
    echo "[ERROR] Redpanda pod not found"
    echo "Please check if Redpanda is deployed"
    exit 1
fi

echo "[INFO] Using Redpanda pod: $REDPANDA_POD"
echo ""

# Create topics
echo "[INFO] Creating Kafka topics..."
echo ""

# Topic 1: task-events
echo "[1/5] Creating topic: task-events"
kubectl exec -n finance-todo "$REDPANDA_POD" -- rpk topic create task-events --partitions 3 --replicas 1
echo ""

# Topic 2: reminders
echo "[2/5] Creating topic: reminders"
kubectl exec -n finance-todo "$REDPANDA_POD" -- rpk topic create reminders --partitions 3 --replicas 1
echo ""

# Topic 3: notification-events
echo "[3/5] Creating topic: notification-events"
kubectl exec -n finance-todo "$REDPANDA_POD" -- rpk topic create notification-events --partitions 3 --replicas 1
echo ""

# Topic 4: audit-events
echo "[4/5] Creating topic: audit-events"
kubectl exec -n finance-todo "$REDPANDA_POD" -- rpk topic create audit-events --partitions 3 --replicas 1
echo ""

# Topic 5: task-updates
echo "[5/5] Creating topic: task-updates"
kubectl exec -n finance-todo "$REDPANDA_POD" -- rpk topic create task-updates --partitions 3 --replicas 1
echo ""

echo "=========================================="
echo "Topics Created Successfully!"
echo "=========================================="
echo ""
echo "To verify topics:"
echo "  kubectl exec -n finance-todo $REDPANDA_POD -- rpk topic list"
echo ""
echo "Or access Redpanda Console:"
echo "  http://localhost:8081"
echo ""
