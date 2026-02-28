@echo off
REM ========================================
REM Phase 5 Complete Deployment Script
REM Finance Todo AI Chatbot
REM ========================================

echo ========================================
echo Phase 5 Deployment - Starting...
echo ========================================
echo.

REM Step 1: Check Minikube status
echo [Step 1/10] Checking Minikube status...
minikube status
if %errorlevel% neq 0 (
    echo ERROR: Minikube is not running!
    echo Run: minikube start
    pause
    exit /b 1
)
echo Minikube is running!
echo.

REM Step 2: Build Backend Docker Image
echo [Step 2/10] Building Backend Docker Image...
docker build -t finance-todo-backend:latest -f backend/Dockerfile backend
if %errorlevel% neq 0 (
    echo ERROR: Backend build failed!
    pause
    exit /b 1
)
echo Backend image built successfully!
echo.

REM Step 3: Build Frontend Docker Image
echo [Step 3/10] Building Frontend Docker Image...
docker build -t finance-todo-frontend:latest -f frontend/Dockerfile frontend
if %errorlevel% neq 0 (
    echo ERROR: Frontend build failed!
    pause
    exit /b 1
)
echo Frontend image built successfully!
echo.

REM Step 4: Load images into Minikube
echo [Step 4/10] Loading images into Minikube...
minikube image load finance-todo-backend:latest
minikube image load finance-todo-frontend:latest
echo Images loaded into Minikube!
echo.

REM Step 5: Deploy Redpanda
echo [Step 5/10] Deploying Redpanda (Lightweight Kafka)...
kubectl apply -f k8s\redpanda-single-node.yaml
echo Waiting for Redpanda to start (60 seconds)...
timeout /t 60 /nobreak
kubectl get pods -n redpanda
echo.

REM Step 6: Create Kafka Topics
echo [Step 6/10] Creating Kafka Topics...
kubectl apply -f k8s\kafka-topics-job.yaml
echo Waiting for topics creation (30 seconds)...
timeout /t 30 /nobreak
kubectl get jobs -n redpanda
echo.

REM Step 7: Deploy Dapr Components
echo [Step 7/10] Deploying Dapr Components...
kubectl apply -f dapr\components\pubsub-kafka.yaml
kubectl apply -f dapr\components\statestore-neon.yaml
kubectl get components
echo Dapr Components deployed!
echo.

REM Step 8: Deploy Backend
echo [Step 8/10] Deploying Backend with Dapr Sidecar...
kubectl apply -f k8s\backend-deployment.yaml
echo Waiting for backend (30 seconds)...
timeout /t 30 /nobreak
kubectl get pods -l app=todo-backend
echo.

REM Step 9: Deploy Frontend
echo [Step 9/10] Deploying Frontend with Dapr Sidecar...
kubectl apply -f k8s\frontend-deployment.yaml
echo Waiting for frontend (30 seconds)...
timeout /t 30 /nobreak
kubectl get pods -l app=todo-frontend
echo.

REM Step 10: Deploy Notification Service
echo [Step 10/10] Deploying Notification Service...
kubectl apply -f k8s\notification-service.yaml
echo Waiting for notification service (30 seconds)...
timeout /t 30 /nobreak
kubectl get pods -l app=notification-service
echo.

REM Final Status
echo ========================================
echo Deployment Complete! Checking status...
echo ========================================
echo.
echo === PODS ===
kubectl get pods
echo.
echo === SERVICES ===
kubectl get svc
echo.
echo === DAPR APPS ===
dapr apps -k
echo.
echo ========================================
echo Access URLs:
echo   Frontend: http://localhost:30000
echo   Backend API Docs: http://localhost:8000/docs
echo   Dapr Dashboard: http://localhost:8080
echo ========================================
echo.
echo IMPORTANT: Run port-forward commands to access services:
echo   kubectl port-forward svc/todo-frontend 30000:3000
echo   kubectl port-forward svc/todo-backend 8000:8000
echo   kubectl port-forward svc/dapr-dashboard 8080:80 -n dapr-system
echo.
pause
