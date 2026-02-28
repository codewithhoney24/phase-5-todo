@echo off
echo ========================================
echo  Dapr Cluster Health Fix
echo ========================================
echo.

echo [STEP 1] Stopping all port-forwards...
taskkill /F /IM kubectl.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [STEP 2] Checking Dapr installation...
kubectl get pods -n dapr-system >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Dapr is not installed in the cluster
    goto :install_dapr
)

echo [STEP 3] Restarting Dapr components...
kubectl rollout restart deployment -n dapr-system
kubectl delete pod -n dapr-system dapr-placement-server-0 --force --grace-period=0 2>nul
kubectl delete pod -n dapr-system dapr-scheduler-server-0 dapr-scheduler-server-1 dapr-scheduler-server-2 --force --grace-period=0 2>nul

echo.
echo [STEP 4] Waiting for pods to stabilize (30 seconds)...
timeout /t 30 /nobreak >nul

echo [STEP 5] Checking pod status...
kubectl get pods -n dapr-system

echo.
echo [STEP 6] Starting port-forwards...
start /MIN kubectl port-forward svc/dapr-dashboard -n dapr-system 8080:8080
timeout /t 2 /nobreak >nul
start /MIN kubectl port-forward svc/redpanda-console -n redpanda 8081:8080
timeout /t 2 /nobreak >nul

echo.
echo ========================================
echo  Fix Complete!
echo ========================================
echo.
echo Access URLs:
echo   - Dapr Dashboard: http://localhost:8080
echo   - Redpanda Console: http://localhost:8081
echo.
echo If Dapr Dashboard still shows Unhealthy,
echo run: fix-dapr-install.bat
echo.
pause
