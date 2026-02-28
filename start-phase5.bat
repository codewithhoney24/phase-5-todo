@echo off
REM =============================================================================
REM PHASE 5 STARTUP SCRIPT
REM Starts all services for Phase 5: Advanced Cloud Deployment
REM =============================================================================

echo.
echo ========================================
echo  Phase 5: Advanced Cloud Deployment
echo ========================================
echo.

cd /d "%~dp0"

REM Check if port 9092 is in use (Kafka/Redpanda)
netstat -ano | findstr ":9092.*LISTENING" >nul
if %errorlevel% equ 0 (
    echo [INFO] Kafka/Redpanda already running on port 9092
) else (
    echo [WARN] Kafka/Redpanda not running - event-driven features disabled
    echo [INFO] To enable: Run Redpanda or Kafka container first
)

REM Check if port 9000 is in use (Redpanda Console/Kafdrop)
netstat -ano | findstr ":9000.*LISTENING" >nul
if %errorlevel% equ 0 (
    echo [INFO] Kafka UI already running on port 9000
) else (
    echo [WARN] Kafka UI not running
    echo [INFO] To enable: Run Redpanda Console or Kafdrop container
)

REM Check if port 3500 is in use (Dapr)
netstat -ano | findstr ":3500.*LISTENING" >nul
if %errorlevel% equ 0 (
    echo [INFO] Dapr sidecar already running on port 3500
) else (
    echo [INFO] Starting Dapr sidecar...
    docker rm -f dapr-sidecar 2>nul
    docker run -d --name dapr-sidecar ^
      --network host ^
      -v "%CD%\dapr\components:/components" ^
      -v "%CD%\dapr\config:/config" ^
      daprio/daprd:1.16.9 ^
      ./daprd ^
      --app-id backend ^
      --dapr-http-port 3500 ^
      --resources-path /components ^
      --config /config/config-local.yaml ^
      --disable-app-health-check ^
      --placement-host-address "" ^
      --scheduler-host-address "" 2>&1 | findstr /C:"Error" >nul
    if %errorlevel% equ 0 (
        echo [WARN] Dapr sidecar failed to start (expected on Windows without WSL2)
        echo [INFO] Run manually: dapr run --app-id backend --app-port 8001 --dapr-http-port 3500
    ) else (
        echo [OK] Dapr sidecar started
    )
)

REM Check core services
echo.
echo ========================================
echo  Service Status
echo ========================================
docker ps --filter "name=frontend" --filter "name=backend" --filter "name=redis" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

echo.
echo ========================================
echo  Access URLs
echo ========================================
echo.
echo   Frontend:       http://localhost:3000
echo   Backend API:    http://localhost:8001
echo   API Docs:       http://localhost:8001/docs
echo   Dapr Sidecar:   http://localhost:3500
echo   Kafka UI:       http://localhost:9000
echo.
echo ========================================
echo.
echo [NOTE] If Kafka/Redpanda is not running:
echo   - Event-driven features will be disabled
echo   - Dashboard links will show connection errors
echo   - To enable: See PHASE5_SETUP.md for instructions
echo.
echo [NOTE] If Dapr sidecar is not running:
echo   - Pub/Sub events will not work
echo   - Dapr Jobs API unavailable
echo   - To enable: Check Docker logs with 'docker logs dapr-sidecar'
echo.

pause
