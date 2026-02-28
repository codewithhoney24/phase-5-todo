@echo off
REM Deploy Dapr Components and Subscriptions to Kubernetes
REM This script creates ConfigMap, applies components, and restarts backend

echo ==========================================
echo Dapr Components Deployment
echo ==========================================
echo.

echo [INFO] Checking Kubernetes connection...
kubectl cluster-info >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Cannot connect to Kubernetes cluster!
    pause
    exit /b 1
)

echo [INFO] Kubernetes cluster is accessible
echo.

echo [STEP 1/4] Creating/Updating Dapr Components ConfigMap...
kubectl apply -f k8s\dapr-components-configmap.yaml
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to create ConfigMap
    pause
    exit /b 1
)

echo.
echo [STEP 2/4] Applying Dapr Subscriptions...
kubectl apply -f k8s\dapr-subscriptions.yaml
if %ERRORLEVEL% NEQ 0 (
    echo [WARNING] Failed to apply subscriptions - Dapr may not be installed yet
)

echo.
echo [STEP 3/4] Applying Backend Deployment with Dapr configuration...
kubectl apply -f k8s\backend-deployment.yaml
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to apply backend deployment
    pause
    exit /b 1
)

echo.
echo [STEP 4/4] Restarting Backend Pod...
kubectl rollout restart deployment/backend -n finance-todo

echo.
echo ==========================================
echo Waiting for deployment to complete...
echo ==========================================
echo.

timeout /t 10 /nobreak >nul

echo.
echo [INFO] Checking pod status...
kubectl get pods -n finance-todo

echo.
echo ==========================================
echo Deployment Complete!
echo ==========================================
echo.
echo Next steps:
echo 1. Watch pods: kubectl get pods -n finance-todo -w
echo 2. Check backend logs: kubectl logs -n finance-todo deployment/backend --tail=100
echo 3. Check Dapr sidecar logs: kubectl logs -n finance-todo deployment/backend -c daprd --tail=50
echo 4. Open Dapr Dashboard: http://localhost:8080
echo 5. Verify Components tab shows kafka-pubsub
echo 6. Verify Subscriptions tab shows subscriptions
echo.
pause
