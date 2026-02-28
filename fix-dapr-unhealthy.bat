@echo off
echo ========================================
echo  Dapr Health Fix - Complete Reset
echo ========================================
echo.
echo This will restart all Dapr components to fix the "Unhealthy" status
echo.

echo [STEP 1] Stopping port-forwards...
taskkill /F /IM kubectl.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [STEP 2] Restarting Dapr deployments...
kubectl rollout restart deployment -n dapr-system

echo [STEP 3] Deleting StatefulSet pods...
kubectl delete pod -n dapr-system dapr-placement-server-0 --force --grace-period=0 2>nul
kubectl delete pod -n dapr-system dapr-scheduler-server-0 dapr-scheduler-server-1 dapr-scheduler-server-2 --force --grace-period=0 2>nul

echo.
echo [STEP 4] Waiting for pods to restart (60 seconds)...
echo Please wait...
timeout /t 60 /nobreak >nul

echo.
echo [STEP 5] Checking Dapr pod status...
kubectl get pods -n dapr-system

echo.
echo [STEP 6] Waiting for pods to be ready (30 seconds)...
timeout /t 30 /nobreak >nul

echo.
echo [STEP 7] Final status check...
kubectl get pods -n dapr-system --no-headers | findstr "Running"

echo.
echo [STEP 8] Starting port-forwards...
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
echo Wait 2-3 minutes for all pods to be ready.
echo Then refresh the Dapr Dashboard to see "Healthy" status.
echo.
pause
