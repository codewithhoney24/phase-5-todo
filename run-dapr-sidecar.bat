@echo off
REM ============================================
REM Dapr Sidecar Startup Script for Windows
REM ============================================
REM This script starts the Dapr sidecar for the backend service
REM Backend must be running on port 8001
REM ============================================

cd /d "%~dp0"

echo.
echo ============================================
echo Starting Dapr Sidecar for Backend Service
echo ============================================
echo.
echo Configuration:
echo   - App ID: backend
echo   - App Port: 8001
echo   - Dapr HTTP Port: 3500
echo   - Placement Service: localhost:50005
echo   - Components Dir: .\dapr\components
echo   - Config File: .\dapr\config\config-local.yaml
echo.

REM Start Dapr sidecar with the backend application
REM The sidecar will run alongside the Python backend
dapr run ^
    --app-id backend ^
    --app-port 8001 ^
    --dapr-http-port 3500 ^
    --dapr-grpc-port 50001 ^
    --placement-host-address localhost:50005 ^
    --resources-dir .\dapr\components ^
    --config .\dapr\config\config-local.yaml ^
    -- python -m uvicorn backend.main:app --host 0.0.0.0 --port 8001

echo.
echo Dapr sidecar stopped.
pause
