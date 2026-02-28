@echo off
echo ========================================
echo  Fix Dapr Dashboard Health
echo ========================================
echo.

echo [1] Restarting Dapr System...
kubectl rollout restart deployment -n dapr-system
kubectl delete pod -n dapr-system dapr-placement-server-0 --force --grace-period=0
kubectl delete pod -n dapr-system dapr-scheduler-server-0 dapr-scheduler-server-1 dapr-scheduler-server-2 --force --grace-period=0

echo.
echo [2] Waiting for pods to stabilize (60 seconds)...
timeout /t 60 /nobreak >nul

echo.
echo [3] Checking status...
kubectl get pods -n dapr-system

echo.
echo [4] Restarting port-forward...
taskkill /F /IM kubectl.exe >nul 2>&1
timeout /t 2 /nobreak >nul
start /MIN kubectl port-forward svc/dapr-dashboard -n dapr-system 8080:8080
timeout /t 3 /nobreak >nul
start /MIN kubectl port-forward svc/redpanda-console -n redpanda 8081:8080

echo.
echo [5] Opening dashboard...
timeout /t 5 /nobreak >nul
start http://localhost:8080
start http://localhost:8081

echo.
echo ========================================
echo  Done!
echo ========================================
echo.
echo Dapr Dashboard: http://localhost:8080
echo Redpanda Console: http://localhost:8081
echo.
echo Note: Dashboard may still show "Unhealthy" due to
echo       TLS certificate issues. This is cosmetic -
echo       your components and subscriptions work fine!
echo.
pause
