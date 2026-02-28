@echo off
REM Port Forward Script for Finance Todo AI Chatbot Dashboards
REM This script sets up port forwarding for Dapr and Redpanda/Kafka dashboards

SET NAMESPACE=%~1
IF "%NAMESPACE%"=="" SET NAMESPACE=finance-todo

SET DAPR_NAMESPACE=%~2
IF "%DAPR_NAMESPACE%"=="" SET DAPR_NAMESPACE=default

echo ==========================================
echo Finance Todo AI Chatbot - Port Forward Setup
echo ==========================================
echo.

REM Clean up existing port-forward processes
echo Cleaning up existing port-forward processes...
taskkill /F /FI "WINDOWTITLE eq kubectl port-forward*" 2>nul
timeout /t 2 /nobreak >nul

echo.
echo Starting port forwarding for dashboards...
echo.

REM Start Dapr Dashboard port forward (Port 8080)
echo [INFO] Starting Dapr Dashboard on http://localhost:8080
start "Dapr Dashboard Port-Forward" cmd.exe /c "kubectl port-forward svc/dapr-dashboard -n %DAPR_NAMESPACE% 8080:80"
timeout /t 2 /nobreak >nul

REM Start Redpanda Console port forward (Port 8081 - to avoid conflict with Dapr)
echo [INFO] Starting Redpanda Console on http://localhost:8081
start "Redpanda Console Port-Forward" cmd.exe /c "kubectl port-forward -n %NAMESPACE% svc/redpanda-console 8081:8080"
timeout /t 2 /nobreak >nul

echo.
echo ==========================================
echo SUCCESS: Port forwarding setup complete!
echo ==========================================
echo.
echo Dashboard Access URLs:
echo   - Dapr Dashboard:      http://localhost:8080
echo   - Redpanda Console:    http://localhost:8081
echo.
echo Note: Keep these terminal windows open to maintain the port forwarding.
echo To stop: Close the 'Port-Forward' terminal windows or press Ctrl+C
echo.
echo ==========================================

REM Wait for services to be ready
echo.
echo Waiting for services to be ready...
timeout /t 5 /nobreak >nul

echo.
echo Opening dashboards in browser...
start http://localhost:8080
timeout /t 1 /nobreak >nul
start http://localhost:8081

echo.
echo SUCCESS: Dashboards opened in browser!
echo.
