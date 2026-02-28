# Dapr Kafka Integration Verification Guide

## Finance Todo AI Chatbot - Complete System Verification

This guide provides comprehensive steps to verify the Dapr Kafka integration across all services in the Finance Todo AI Chatbot architecture.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           Finance Todo AI Chatbot                            │
│                        Dapr Kafka Integration Architecture                   │
└─────────────────────────────────────────────────────────────────────────────┘

┌──────────────┐     ┌──────────────┐     ┌──────────────────────────────────┐
│   Frontend   │────▶│   Backend    │────▶│      Dapr Sidecar                │
│  (Next.js)   │     │  (FastAPI)   │     │   (kafka-pubsub component)       │
│   Port 3000  │     │   Port 8000  │     │      Port 3500 (HTTP)            │
└──────────────┘     └──────────────┘     └──────────────┬───────────────────┘
                                                         │
                    ┌────────────────────────────────────┼────────────────────────────────────┐
                    │                                    │                                    │
                    ▼                                    ▼                                    ▼
          ┌─────────────────┐                 ┌─────────────────┐                 ┌─────────────────┐
          │  Kafka/Redpanda │                 │  Kafka/Redpanda │                 │  Kafka/Redpanda │
          │   task-events   │                 │    reminders    │                 │  task-updates   │
          └────────┬────────┘                 └────────┬────────┘                 └────────┬────────┘
                   │                                   │                                   │
         ┌─────────┴─────────┐               ┌─────────┴─────────┐               ┌─────────┴─────────┐
         ▼                   ▼               ▼                   ▼               ▼                   ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│  Audit Service  │ │  Recurring Task │ │ Notification    │ │   Audit Service │ │  WebSocket      │
│  (Port 8004)    │ │    Service      │ │    Service      │ │  (Port 8004)    │ │   Service       │
│                 │ │  (Port 8003)    │ │  (Port 8002)    │ │                 │ │  (Port 8005)    │
│ /dapr/subscribe │ │ /dapr/subscribe │ │ /dapr/subscribe │ │ /dapr/subscribe │ │ /dapr/subscribe │
│ /task-events    │ │ /task-events    │ │ /reminders      │ │ /audit-events   │ │ /task-updates   │
└─────────────────┘ └─────────────────┘ └─────────────────┘ └─────────────────┘ └─────────────────┘
```

---

## Prerequisites

Before running verification steps, ensure you have:

1. **Dapr CLI** installed (v1.11.0 or later)
   ```bash
   dapr --version
   ```

2. **kubectl** configured for your cluster (Minikube or OKE)
   ```bash
   kubectl cluster-info
   ```

3. **Helm** installed (v3.0 or later)
   ```bash
   helm version
   ```

4. **Dapr initialized** in Kubernetes
   ```bash
   dapr init -k
   ```

---

## Step 1: Verify Dapr Installation

### Check Dapr Control Plane

```bash
dapr status -k
```

**Expected Output:**
```
  NAME                   NAMESPACE    HEALTHY  STATUS   VERSION  AGE  CREATED
  dapr-scheduler         default      True     Running  1.13.0   1m   2026-02-18 10:00.00
  dapr-placement-server  default      True     Running  1.13.0   1m   2026-02-18 10:00.00
  dapr-sidecar-injector  default      True     Running  1.13.0   1m   2026-02-18 10:00.00
  dapr-dashboard         default      True     Running  0.14.0   1m   2026-02-18 10:00.00
```

All components should show `True` for HEALTHY and `Running` for STATUS.

### Check Dapr Pods

```bash
kubectl get pods -n default -l app.kubernetes.io/name=dapr
```

**Expected Output:**
```
NAME                                    READY   STATUS    RESTARTS   AGE
dapr-dashboard-xxxxx-xxxxx              1/1     Running   0          5m
dapr-placement-server-0                 1/1     Running   0          5m
dapr-scheduler-server-0                 1/1     Running   0          5m
dapr-sidecar-injector-xxxxx-xxxxx       1/1     Running   0          5m
```

---

## Step 2: Deploy Kubernetes Secrets

### Apply Secrets

```bash
kubectl apply -f k8s/secrets/dapr-secrets.yaml
```

**Expected Output:**
```
secret/redpanda-secret created
secret/neondb-secret created
secret/redpanda-secret-local created
secret/neondb-secret-local created
```

### Verify Secrets

```bash
kubectl get secrets -n finance-todo
```

**Expected Output:**
```
NAME                    TYPE     DATA   AGE
neondb-secret           Opaque   1      10s
neondb-secret-local     Opaque   1      10s
redpanda-secret         Opaque   3      10s
redpanda-secret-local   Opaque   3      10s
```

---

## Step 3: Deploy Dapr Components

### Apply Dapr Components

```bash
kubectl apply -f dapr/components/kafka-pubsub.yaml
kubectl apply -f dapr/components/statestore.yaml
kubectl apply -f dapr/components/bindings.yaml
```

**Expected Output:**
```
component.dapr.io/kafka-pubsub created
component.dapr.io/statestore created
component.dapr.io/bindings created
```

### Verify Components

```bash
kubectl get components.dapr.io
```

**Expected Output:**
```
NAME           AGE
kafka-pubsub   10s
statestore     10s
bindings       10s
```

### Inspect Kafka PubSub Component

```bash
kubectl get component.dapr.io kafka-pubsub -o yaml
```

**Verify the component has:**
- `secretKeyRef` for brokers, saslUsername, saslPassword
- Correct consumerGroup value
- `disableTls: "false"` for production (or `"true"` for local)

---

## Step 4: Deploy Dapr Subscriptions

### Apply All Subscriptions

```bash
kubectl apply -f dapr/subscriptions/
```

**Expected Output:**
```
subscription.dapr.io/notification-service-reminders-subscription created
subscription.dapr.io/audit-service-task-events-subscription created
subscription.dapr.io/recurring-task-service-task-events-subscription created
subscription.dapr.io/websocket-service-task-updates-subscription created
subscription.dapr.io/audit-service-audit-events-subscription created
subscription.dapr.io/notification-service-notification-events-subscription created
```

### Verify Subscriptions

```bash
kubectl get subscriptions.dapr.io
```

**Expected Output:**
```
NAME                                              PUBSUBNAME      TOPIC               AGE
audit-service-audit-events-subscription           kafka-pubsub    audit-events        10s
audit-service-task-events-subscription            kafka-pubsub    task-events         10s
notification-service-notification-events-subscr   kafka-pubsub    notification-events 10s
notification-service-reminders-subscription       kafka-pubsub    reminders           10s
recurring-task-service-task-events-subscription   kafka-pubsub    task-events         10s
websocket-service-task-updates-subscription       kafka-pubsub    task-updates        10s
```

### Inspect a Subscription

```bash
kubectl get subscription.dapr.io notification-service-reminders-subscription -o yaml
```

**Verify:**
- `pubsubname: kafka-pubsub`
- `topic: reminders`
- `route: /dapr/subscribe/reminders`
- `scopes: [notification-service]`

---

## Step 5: Deploy Services with Helm

### Deploy All Services

```bash
# Deploy Dapr components chart
helm upgrade --install todo-dapr-components ./helm/todo-dapr-components \
  --namespace finance-todo \
  --create-namespace \
  --set kafka.brokers="redpanda:29092" \
  --set kafka.authType="none" \
  --set kafka.consumerGroup="todo-service" \
  --set kafka.disableTls="true"

# Deploy backend
helm upgrade --install todo-backend ./helm/todo-backend \
  --namespace finance-todo \
  --create-namespace

# Deploy notification service
helm upgrade --install todo-notification ./helm/todo-notification \
  --namespace finance-todo \
  --create-namespace

# Deploy audit service
helm upgrade --install todo-audit ./helm/todo-audit \
  --namespace finance-todo \
  --create-namespace

# Deploy recurring task service
helm upgrade --install todo-recurring-task ./helm/todo-recurring-task \
  --namespace finance-todo \
  --create-namespace

# Deploy websocket service
helm upgrade --install todo-websocket ./helm/todo-websocket \
  --namespace finance-todo \
  --create-namespace
```

### Verify Deployments

```bash
kubectl get deployments -n finance-todo
```

**Expected Output:**
```
NAME                    READY   UP-TO-DATE   AVAILABLE   AGE
todo-backend            2/2     2            2           2m
todo-notification       1/1     1            1           2m
todo-audit              1/1     1            1           2m
todo-recurring-task     1/1     1            1           2m
todo-websocket          1/1     1            1           2m
```

---

## Step 6: Verify Dapr Sidecar Injection

### Check Pods for Dapr Sidecars

```bash
kubectl get pods -n finance-todo -o wide
```

**Expected Output:**
```
NAME                                     READY   STATUS    RESTARTS   AGE
todo-backend-xxxxx-xxxxx                 2/2     Running   0          2m
todo-notification-xxxxx-xxxxx            2/2     Running   0          2m
todo-audit-xxxxx-xxxxx                   2/2     Running   0          2m
todo-recurring-task-xxxxx-xxxxx          2/2     Running   0          2m
todo-websocket-xxxxx-xxxxx               2/2     Running   0          2m
```

**Note:** `READY` should show `2/2` indicating both the application container and Dapr sidecar are running.

### Inspect Pod Annotations

```bash
kubectl get pod -n finance-todo -l app.kubernetes.io/name=todo-backend -o jsonpath='{.items[0].metadata.annotations}'
```

**Expected Output:**
```json
{
  "dapr.io/enabled": "true",
  "dapr.io/app-id": "todo-backend",
  "dapr.io/app-port": "8000",
  "dapr.io/config": "dapr-config",
  "dapr.io/enable-api-logging": "true"
}
```

### Check Dapr Sidecar Logs

```bash
kubectl logs -n finance-todo -l app.kubernetes.io/name=todo-backend -c daprd | head -50
```

**Expected Output:**
```
time="2026-02-18T10:05:00Z" level=info msg="Starting Dapr Runtime -- version 1.13.0"
time="2026-02-18T10:05:00Z" level=info msg="log level set to: info"
time="2026-02-18T10:05:00Z" level=info msg="components operator instances: 1"
time="2026-02-18T10:05:00Z" level=info msg="loading components"
time="2026-02-18T10:05:01Z" level=info msg="component loaded. name: kafka-pubsub, type: pubsub.kafka/v1"
time="2026-02-18T10:05:01Z" level=info msg="pubsub.kafka: connecting to redpanda:29092"
time="2026-02-18T10:05:02Z" level=info msg="successfully connected to kafka"
```

---

## Step 7: Verify Dapr Dashboard

### Port Forward Dapr Dashboard

```bash
kubectl port-forward svc/dapr-dashboard -n default 8080:80
```

### Access Dashboard

Open browser to: `http://localhost:8080`

**Verify in Dashboard:**

1. **Components Tab:**
   - `kafka-pubsub` (pubsub.kafka) - Should show as configured
   - `statestore` (state.postgresql) - Should show as configured
   - `kubernetes-secrets` (secretstores.kubernetes) - Should show as configured

2. **Subscriptions Tab:**
   - All 6 subscriptions should be listed
   - Each should show correct topic and route

3. **Applications Tab:**
   - `todo-backend` - App Port: 8000, Status: Running
   - `notification-service` - App Port: 8002, Status: Running
   - `audit-service` - App Port: 8004, Status: Running
   - `recurring-task-service` - App Port: 8003, Status: Running
   - `websocket-service` - App Port: 8005, Status: Running

---

## Step 8: Test End-to-End Flow

### Create a Test Task

```bash
curl -X POST http://localhost:8000/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Dapr Integration",
    "description": "Verify Kafka pub/sub is working",
    "priority": "high",
    "due_date": "2026-02-20T10:00:00Z",
    "user_id": "test-user"
  }'
```

**Expected Output:**
```json
{
  "task": {
    "id": 4,
    "title": "Test Dapr Integration",
    "description": "Verify Kafka pub/sub is working",
    "completed": false,
    "due_date": "2026-02-20T10:00:00Z",
    "priority": "high",
    "tags": [],
    "recurring": false,
    "recurrence_pattern": null,
    "user_id": "test-user"
  }
}
```

### Check Backend Logs for Event Publishing

```bash
kubectl logs -n finance-todo -l app.kubernetes.io/name=todo-backend --tail=50
```

**Expected Output:**
```
📝 Creating task: Test Dapr Integration
✅ Task created with ID: 4
✅ Published event to topic 'task-events' via Dapr pub/sub
✅ Published event to topic 'audit-events' via Dapr pub/sub
✅ Scheduled reminder for task 4
```

### Check Notification Service Logs

```bash
kubectl logs -n finance-todo -l app.kubernetes.io/name=todo-notification --tail=50
```

**Expected Output:**
```
📨 Received reminder: Task 4 - Test Dapr Integration due at 2026-02-20T10:00:00Z
Stored notification for user test-user: ⏰ Reminder: Test Dapr Integration is due soon!
```

### Check Audit Service Logs

```bash
kubectl logs -n finance-todo -l app.kubernetes.io/name=todo-audit --tail=50
```

**Expected Output:**
```
📨 Received task event: created for task 4 by user test-user
   Task created: Test Dapr Integration
Audit log stored for user test-user: created on task 4
```

### Check Recurring Task Service Logs

```bash
kubectl logs -n finance-todo -l app.kubernetes.io/name=todo-recurring-task --tail=50
```

**Expected Output:**
```
📨 Received task event: created for task 4 by user test-user
```

---

## Step 9: Verify Kafka Topics

### Check Kafka Topics via Dapr

```bash
# List topics (requires kafkacat or similar tool)
kubectl run kafka-client --rm -it --image=bitnami/kafka:latest -- bash

# Inside the pod:
kafka-topics.sh --bootstrap-server redpanda:29092 --list
```

**Expected Output:**
```
task-events
reminders
notification-events
audit-events
task-updates
```

### Check Consumer Groups

```bash
kafka-consumer-groups.sh --bootstrap-server redpanda:29092 --list
```

**Expected Output:**
```
todo-service
notification-service
audit-service
recurring-task-service
websocket-service
```

---

## Step 10: Test Complete Flow

### Complete a Task

```bash
curl -X POST http://localhost:8000/tasks/4/complete
```

**Expected Output:**
```json
{
  "task": {
    "id": 4,
    "title": "Test Dapr Integration",
    "description": "Verify Kafka pub/sub is working",
    "completed": true,
    ...
  }
}
```

### Verify All Services Received the Event

```bash
# Check all service logs
kubectl logs -n finance-todo -l app.kubernetes.io/name=todo-backend --tail=20 | grep "completed"
kubectl logs -n finance-todo -l app.kubernetes.io/name=todo-audit --tail=20 | grep "completed"
kubectl logs -n finance-todo -l app.kubernetes.io/name=todo-notification --tail=20 | grep "completed"
```

---

## Troubleshooting

### Dapr Sidecar Not Injecting

**Problem:** Pods show `1/1` instead of `2/2`

**Solution:**
```bash
# Check if Dapr injector is running
kubectl get pods -n default -l app.kubernetes.io/name=dapr-sidecar-injector

# Check injector logs
kubectl logs -n default -l app.kubernetes.io/name=dapr-sidecar-injector --tail=50

# Restart deployment to trigger re-injection
kubectl rollout restart deployment/todo-backend -n finance-todo
```

### Events Not Being Published

**Problem:** Backend logs show "Dapr producer not available"

**Solution:**
```bash
# Check Dapr sidecar connectivity
kubectl exec -n finance-todo todo-backend-xxxxx-xxxxx -c daprd -- curl http://localhost:3500/v1.0/healthz

# Check Dapr component configuration
kubectl get component.dapr.io kafka-pubsub -o yaml

# Verify secrets exist
kubectl get secret redpanda-secret -n finance-todo
```

### Subscriptions Not Working

**Problem:** Services not receiving events

**Solution:**
```bash
# Verify subscription exists
kubectl get subscription.dapr.io -n finance-todo

# Check subscription configuration
kubectl get subscription.dapr.io notification-service-reminders-subscription -o yaml

# Verify app-id matches subscription scope
kubectl get pod -n finance-todo -l app.kubernetes.io/name=todo-notification -o jsonpath='{.items[0].metadata.annotations.dapr\.io/app-id}'
```

### Kafka Connection Issues

**Problem:** Dapr logs show "failed to connect to kafka"

**Solution:**
```bash
# Check Redpanda/Kafka is running
kubectl get pods -n finance-todo -l app=redpanda

# Test Kafka connectivity from within cluster
kubectl run test --rm -it --image=bitnami/kafka:latest -- bash
# Inside pod:
kafka-console-producer.sh --bootstrap-server redpanda:29092 --topic test-topic
```

---

## Quick Reference Commands

```bash
# Dapr status
dapr status -k

# List all Dapr resources
kubectl get components.dapr.io
kubectl get subscriptions.dapr.io
kubectl get configurations.dapr.io

# Check pod sidecars
kubectl get pods -n finance-todo -o custom-columns=NAME:.metadata.name,READY:.status.containerStatuses[*].ready

# View Dapr sidecar logs
kubectl logs -n finance-todo <pod-name> -c daprd

# View application logs
kubectl logs -n finance-todo <pod-name> -c <app-container-name>

# Port forward for testing
kubectl port-forward svc/todo-backend -n finance-todo 8000:8000
kubectl port-forward svc/dapr-dashboard -n default 8080:80

# Clean up
helm uninstall todo-backend -n finance-todo
helm uninstall todo-notification -n finance-todo
helm uninstall todo-audit -n finance-todo
helm uninstall todo-recurring-task -n finance-todo
helm uninstall todo-websocket -n finance-todo
helm uninstall todo-dapr-components -n finance-todo
```

---

## Expected Dapr Dashboard View

```
┌─────────────────────────────────────────────────────────────────┐
│                      Dapr Dashboard                              │
├─────────────────────────────────────────────────────────────────┤
│  Applications                                                    │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ App ID                  App Port  Status  Protocol       │   │
│  ├──────────────────────────────────────────────────────────┤   │
│  │ todo-backend              8000     ✓       HTTP           │   │
│  │ notification-service      8002     ✓       HTTP           │   │
│  │ audit-service             8004     ✓       HTTP           │   │
│  │ recurring-task-service    8003     ✓       HTTP           │   │
│  │ websocket-service         8005     ✓       HTTP           │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  Components                                                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ Name              Type                  Version          │   │
│  ├──────────────────────────────────────────────────────────┤   │
│  │ kafka-pubsub      pubsub.kafka          v1               │   │
│  │ statestore        state.postgresql      v1               │   │
│  │ kubernetes-secrets secretstores.kubernetes v1            │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  Subscriptions                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ Topic               Route                    Pubsub      │   │
│  ├──────────────────────────────────────────────────────────┤   │
│  │ task-events         /dapr/subscribe/task-events kafka    │   │
│  │ reminders           /dapr/subscribe/reminders   kafka    │   │
│  │ notification-events /dapr/subscribe/notif-events kafka   │   │
│  │ audit-events        /dapr/subscribe/audit-events kafka   │   │
│  │ task-updates        /dapr/subscribe/task-updates kafka   │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Summary

This verification guide covers:

1. ✅ Dapr installation verification
2. ✅ Kubernetes secrets deployment
3. ✅ Dapr components deployment
4. ✅ Dapr subscriptions deployment
5. ✅ Service deployment with Helm
6. ✅ Dapr sidecar injection verification
7. ✅ Dapr dashboard verification
8. ✅ End-to-end flow testing
9. ✅ Kafka topics verification
10. ✅ Complete flow testing

If all steps pass, your Dapr Kafka integration is working correctly!
