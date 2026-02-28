@echo off
REM ============================================
REM Start Dapr and Kafka Dashboards
REM ============================================
REM This script sets up port-forwarding for:
REM - Dapr Dashboard (port 8080)
REM - Kafdrop/Kafka UI (port 9000)
REM ============================================

echo.
echo ============================================
echo Starting Dashboard Port-Forwarding
echo ============================================
echo.

REM Check if kubectl is available
where kubectl >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] kubectl not found. Please install kubectl first.
    pause
    exit /b 1
)

echo [1/3] Starting Dapr Dashboard port-forward...
echo       Dapr Dashboard: http://localhost:8080
start "Dapr Dashboard" cmd /k "kubectl port-forward -n dapr-system svc/dapr-dashboard 8080:8080"

timeout /t 3 /nobreak >nul

echo [2/3] Starting Kafdrop port-forward...
echo       Kafdrop UI: http://localhost:9000
start "Kafdrop Dashboard" cmd /k "kubectl port-forward -n finance-todo svc/kafdrop 9000:9000"

timeout /t 3 /nobreak >nul

echo.
echo ============================================
echo Dashboards are starting...
echo ============================================
echo.
echo Dapr Dashboard:   http://localhost:8080
echo Kafdrop UI:       http://localhost:9000
echo.
echo Keep this window open for port-forwarding to work!
echo Close these terminals to stop port-forwarding.
echo.
echo Opening dashboards in your browser...
echo.

timeout /t 5 /nobreak >nul

REM Open dashboards in default browser
start http://localhost:8080
start http://localhost:9000

echo Done! Check your browser.
echo.
pause
