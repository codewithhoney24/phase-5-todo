@echo off
REM Cleanup old deployments and redeploy with fixed subscriptions

echo ==========================================
echo Cleanup and Redeploy
echo ==========================================
echo.

echo [INFO] Deleting old backend deployments...
kubectl delete deployment backend -n finance-todo --ignore-not-found
kubectl delete deployment backend-deployment -n finance-todo --ignore-not-found

echo.
echo [INFO] Deleting old backend services...
kubectl delete svc backend-service -n finance-todo --ignore-not-found

echo.
echo [INFO] Waiting for cleanup to complete...
timeout /t 5 /nobreak >nul

echo.
echo [INFO] Checking current pods...
kubectl get pods -n finance-todo

echo.
echo ==========================================
echo Redeploying with Fixed Subscriptions
echo ==========================================
echo.

echo [STEP 1/3] Applying Dapr Subscriptions (fixed - no scopes)...
kubectl apply -f k8s\dapr-subscriptions.yaml
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to apply subscriptions
    pause
    exit /b 1
)

echo.
echo [STEP 2/3] Applying Backend Deployment...
kubectl apply -f k8s\backend-deployment.yaml
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to apply backend deployment
    pause
    exit /b 1
)

echo.
echo [STEP 3/3] Applying Backend Service...
kubectl apply -f k8s\backend-service.yaml
if %ERRORLEVEL% NEQ 0 (
    echo [WARNING] Service file may not exist - creating default
    kubectl expose deployment backend-deployment --name=backend-service --port=8001 --target-port=8001 -n finance-todo
)

echo.
echo ==========================================
echo Waiting for pods to start...
echo ==========================================
echo.

timeout /t 10 /nobreak >nul

echo.
echo [INFO] Checking pod status...
kubectl get pods -n finance-todo -w

echo.
echo ==========================================
echo Deployment Complete!
echo ==========================================
echo.
echo Next steps:
echo 1. Check backend logs: kubectl logs -n finance-todo deployment/backend-deployment --tail=100
echo 2. Check Dapr sidecar logs: kubectl logs -n finance-todo deployment/backend-deployment -c daprd --tail=50
echo 3. Open Dapr Dashboard: http://localhost:8080
echo 4. Verify Components and Subscriptions tabs
echo.
pause
