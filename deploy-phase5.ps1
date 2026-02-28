# Phase 5 Deployment Script for Windows
# Run this script step by step

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Phase 5 Deployment - Finance Todo AI" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Deploy Redpanda (Lightweight Kafka)
Write-Host "[Step 1/8] Deploying Redpanda (Lightweight Kafka)..." -ForegroundColor Yellow
kubectl apply -f k8s\redpanda-single-node.yaml
Write-Host "Waiting for Redpanda to be ready (60 seconds)..." -ForegroundColor Gray
Start-Sleep -Seconds 60
kubectl get pods -n redpanda
Write-Host ""

# Step 2: Create Kafka Topics
Write-Host "[Step 2/8] Creating Kafka Topics (task-events, reminders, task-updates)..." -ForegroundColor Yellow
kubectl apply -f k8s\kafka-topics-job.yaml
Write-Host "Waiting for topics creation (30 seconds)..." -ForegroundColor Gray
Start-Sleep -Seconds 30
kubectl get jobs -n redpanda
Write-Host ""

# Step 3: Deploy Dapr Components
Write-Host "[Step 3/8] Deploying Dapr Components..." -ForegroundColor Yellow
kubectl apply -f dapr\components\pubsub-kafka.yaml
kubectl apply -f dapr\components\statestore-neon.yaml
Write-Host "Dapr Components deployed!" -ForegroundColor Green
kubectl get components
Write-Host ""

# Step 4: Deploy Backend with Dapr Sidecar
Write-Host "[Step 4/8] Deploying Backend (todo-backend) with Dapr Sidecar..." -ForegroundColor Yellow
kubectl apply -f k8s\backend-deployment.yaml
Write-Host "Waiting for backend to be ready (30 seconds)..." -ForegroundColor Gray
Start-Sleep -Seconds 30
kubectl get pods -l app=todo-backend
Write-Host ""

# Step 5: Deploy Frontend with Dapr Sidecar
Write-Host "[Step 5/8] Deploying Frontend (todo-frontend) with Dapr Sidecar..." -ForegroundColor Yellow
kubectl apply -f k8s\frontend-deployment.yaml
Write-Host "Waiting for frontend to be ready (30 seconds)..." -ForegroundColor Gray
Start-Sleep -Seconds 30
kubectl get pods -l app=todo-frontend
Write-Host ""

# Step 6: Deploy Notification Service
Write-Host "[Step 6/8] Deploying Notification Service..." -ForegroundColor Yellow
kubectl apply -f k8s\notification-service.yaml
Write-Host "Waiting for notification service to be ready (30 seconds)..." -ForegroundColor Gray
Start-Sleep -Seconds 30
kubectl get pods -l app=notification-service
Write-Host ""

# Step 7: Check All Deployments
Write-Host "[Step 7/8] Checking All Deployments..." -ForegroundColor Yellow
Write-Host ""
Write-Host "=== PODS ===" -ForegroundColor Cyan
kubectl get pods
Write-Host ""
Write-Host "=== SERVICES ===" -ForegroundColor Cyan
kubectl get svc
Write-Host ""
Write-Host "=== DAPR COMPONENTS ===" -ForegroundColor Cyan
kubectl get components
Write-Host ""
Write-Host "=== DAPR APPS ===" -ForegroundColor Cyan
dapr apps -k
Write-Host ""

# Step 8: Port Forwarding
Write-Host "[Step 8/8] Setting up Port Forwarding..." -ForegroundColor Yellow
Write-Host ""
Write-Host "Starting port forwarding in background..." -ForegroundColor Gray
Write-Host "  - Frontend: http://localhost:3000" -ForegroundColor Green
Write-Host "  - Backend:  http://localhost:8000" -ForegroundColor Green
Write-Host "  - Dapr Dashboard: http://localhost:8080" -ForegroundColor Green
Write-Host ""

# Start port forwarding in separate windows
Start-Process powershell -ArgumentList "-NoExit", "-Command", "kubectl port-forward svc/todo-frontend 30000:3000 -n default"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "kubectl port-forward svc/todo-backend 8000:8000 -n default"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "kubectl port-forward svc/dapr-dashboard 8080:80 -n dapr-system"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Deployment Complete! ✅" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Access URLs:" -ForegroundColor Yellow
Write-Host "  Frontend: http://localhost:30000" -ForegroundColor Cyan
Write-Host "  Backend API: http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host "  Dapr Dashboard: http://localhost:8080" -ForegroundColor Cyan
Write-Host ""
Write-Host "Useful Commands:" -ForegroundColor Yellow
Write-Host "  kubectl get pods" -ForegroundColor Gray
Write-Host "  kubectl logs <pod-name>" -ForegroundColor Gray
Write-Host "  dapr logs --app-id todo-backend -k" -ForegroundColor Gray
Write-Host ""
