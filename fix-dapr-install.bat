@echo off
echo ========================================
echo  Dapr Complete Reinstall
echo ========================================
echo.
echo WARNING: This will remove and reinstall Dapr
echo.
pause

echo [STEP 1] Uninstalling Dapr...
dapr uninstall -k --force

echo.
echo [STEP 2] Waiting for cleanup (10 seconds)...
timeout /t 10 /nobreak >nul

echo [STEP 3] Installing Dapr 1.16.9...
dapr init -k --version 1.16.9

echo.
echo [STEP 4] Waiting for installation (60 seconds)...
timeout /t 60 /nobreak >nul

echo [STEP 5] Checking installation...
kubectl get pods -n dapr-system

echo.
echo [STEP 6] Waiting for all pods to be Ready...
timeout /t 30 /nobreak >nul

kubectl wait --for=condition=ready pod -l app=dapr-dashboard -n dapr-system --timeout=120s
kubectl wait --for=condition=ready pod -l app=dapr-operator -n dapr-system --timeout=120s
kubectl wait --for=condition=ready pod -l app=dapr-placement-server -n dapr-system --timeout=120s

echo.
echo [STEP 7] Starting port-forwards...
taskkill /F /IM kubectl.exe >nul 2>&1
timeout /t 2 /nobreak >nul

start /MIN kubectl port-forward svc/dapr-dashboard -n dapr-system 8080:8080
timeout /t 2 /nobreak >nul
start /MIN kubectl port-forward svc/redpanda-console -n redpanda 8081:8080
timeout /t 2 /nobreak >nul

echo.
echo ========================================
echo  Reinstall Complete!
echo ========================================
echo.
echo Access URLs:
echo   - Dapr Dashboard: http://localhost:8080
echo   - Redpanda Console: http://localhost:8081
echo.
echo Run: kubectl get pods -n dapr-system
echo to verify all pods are Running
echo.
pause
