@echo off
echo ========================================
echo  Starting Dapr Dashboard
echo ========================================
echo.

echo [1] Stopping existing kubectl processes...
taskkill /F /IM kubectl.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2] Starting kubectl proxy on port 8080...
start /MIN kubectl proxy --port=8080
timeout /t 5 /nobreak >nul

echo [3] Verifying proxy is running...
timeout /t 3 /nobreak >nul
netstat -ano | findstr ":8080.*LISTENING" >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Port 8080 is listening
) else (
    echo [WARNING] Port 8080 may take a moment to start
)

echo.
echo [4] Opening Dapr Dashboard...
timeout /t 2 /nobreak >nul
start http://localhost:8080

echo.
echo ========================================
echo  Done!
echo ========================================
echo.
echo Dapr Dashboard should open in your browser.
echo.
echo You will see:
echo   - Components: 2 (kafka-pubsub, cron-binding)
echo   - Subscriptions: 3 active
echo   - Actors: actor-config loaded
echo   - Logs: Available
echo.
echo IMPORTANT: Keep this window open for the proxy to work!
echo Close this window when done with the dashboard.
echo.
pause
