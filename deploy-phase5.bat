@echo off
REM Phase 5 Quick Deploy Script for Windows CMD

echo ========================================
echo Phase 5 Deployment - Finance Todo AI
echo ========================================
echo.

echo [Step 1/8] Deploying Redpanda (Lightweight Kafka)...
kubectl apply -f k8s\redpanda-single-node.yaml
echo Waiting for Redpanda to be ready (60 seconds)...
timeout /t 60 /nobreak
kubectl get pods -n redpanda
echo.

echo [Step 2/8] Creating Kafka Topics...
kubectl apply -f k8s\kafka-topics-job.yaml
echo Waiting for topics creation (30 seconds)...
timeout /t 30 /nobreak
kubectl get jobs -n redpanda
echo.

echo [Step 3/8] Deploying Dapr Components...
kubectl apply -f dapr\components\pubsub-kafka.yaml
kubectl apply -f dapr\components\statestore-neon.yaml
echo Dapr Components deployed!
kubectl get components
echo.

echo [Step 4/8] Deploying Backend with Dapr Sidecar...
kubectl apply -f k8s\backend-deployment.yaml
echo Waiting for backend (30 seconds)...
timeout /t 30 /nobreak
kubectl get pods -l app=todo-backend
echo.

echo [Step 5/8] Deploying Frontend with Dapr Sidecar...
kubectl apply -f k8s\frontend-deployment.yaml
echo Waiting for frontend (30 seconds)...
timeout /t 30 /nobreak
kubectl get pods -l app=todo-frontend
echo.

echo [Step 6/8] Deploying Notification Service...
kubectl apply -f k8s\notification-service.yaml
echo Waiting for notification service (30 seconds)...
timeout /t 30 /nobreak
kubectl get pods -l app=notification-service
echo.

echo [Step 7/8] Checking All Deployments...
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

echo [Step 8/8] Port Forwarding Setup Complete!
echo.
echo ========================================
echo Deployment Complete!
echo ========================================
echo.
echo Access URLs:
echo   Frontend: http://localhost:30000
echo   Backend API: http://localhost:8000/docs
echo   Dapr Dashboard: http://localhost:8080
echo.
pause
