@echo off
REM Apply Kubernetes Configuration Fixes
REM This script applies all the configuration fixes for the Finance Todo AI Chatbot

echo ==========================================
echo Applying Kubernetes Configuration Fixes
echo ==========================================
echo.

echo [INFO] Checking Kubernetes connection...
kubectl cluster-info >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Cannot connect to Kubernetes cluster!
    echo Please check your kubeconfig and cluster status
    pause
    exit /b 1
)

echo [INFO] Kubernetes cluster is accessible
echo.

echo [STEP 1/4] Applying backend deployment...
kubectl apply -f k8s\backend-deployment.yaml
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to apply backend deployment
    pause
    exit /b 1
)

echo.
echo [STEP 2/4] Applying frontend deployment...
kubectl apply -f k8s\frontend.yaml
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to apply frontend deployment
    pause
    exit /b 1
)

echo.
echo [STEP 3/4] Restarting backend pod...
kubectl rollout restart deployment/backend -n finance-todo

echo.
echo [STEP 4/4] Restarting frontend pod...
kubectl rollout restart deployment/frontend -n finance-todo

echo.
echo ==========================================
echo Waiting for pods to restart...
echo ==========================================
echo.

timeout /t 10 /nobreak >nul

echo.
echo [INFO] Checking pod status...
kubectl get pods -n finance-todo

echo.
echo ==========================================
echo Configuration Applied Successfully!
echo ==========================================
echo.
echo Next steps:
echo 1. Watch pods: kubectl get pods -n finance-todo -w
echo 2. Check backend logs: kubectl logs -n finance-todo deployment/backend --tail=50
echo 3. Check frontend logs: kubectl logs -n finance-todo deployment/frontend --tail=50
echo 4. Test signup from frontend
echo.
pause
