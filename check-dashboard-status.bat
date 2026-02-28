@echo off
echo ========================================
echo  Dapr Dashboard is Ready!
echo ========================================
echo.

:: Check Dapr Dashboard
curl -s http://localhost:8080 >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Dapr Dashboard: http://localhost:8080
) else (
    echo [ERROR] Dapr Dashboard not accessible
    echo Run: fix-dapr-health.bat
)

:: Check Redpanda Console
curl -s http://localhost:8081 >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Redpanda Console: http://localhost:8081
) else (
    echo [ERROR] Redpanda Console not accessible
    echo Run: start-port-forwards.bat
)

echo.
echo ========================================
echo  Quick Commands:
echo ========================================
echo kubectl get pods -n dapr-system
echo kubectl get pods -n redpanda
echo.
pause
