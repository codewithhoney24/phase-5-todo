@echo off
echo ========================================
echo  Starting Kubernetes Port Forwards
echo ========================================
echo.

:: Kill any existing kubectl processes
taskkill /F /IM kubectl.exe >nul 2>&1
timeout /t 1 /nobreak >nul

:: Start Dapr Dashboard port-forward
echo [STARTING] Dapr Dashboard port-forward on port 8080...
start /MIN kubectl port-forward svc/dapr-dashboard -n dapr-system 8080:8080
timeout /t 2 /nobreak >nul

:: Start Redpanda Console port-forward
echo [STARTING] Redpanda Console port-forward on port 8081...
start /MIN kubectl port-forward svc/redpanda-console -n redpanda 8081:8080
timeout /t 2 /nobreak >nul

echo.
echo ========================================
echo  Port Forwards Started Successfully!
echo ========================================
echo.
echo Access URLs:
echo   - Dapr Dashboard: http://localhost:8080
echo   - Redpanda Console: http://localhost:8081
echo.
echo Press any key to exit...
pause >nul
