@echo off
REM ============================================
REM Dapr Sidecar Only Startup Script for Windows
REM ============================================
REM This script starts ONLY the Dapr sidecar
REM Use when backend is already running on port 8001
REM ============================================

cd /d "%~dp0"

echo.
echo ============================================
echo Starting Dapr Sidecar (standalone mode)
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
echo NOTE: Ensure backend is already running on port 8001
echo.

REM Start Dapr sidecar only (no app command)
REM Using daprd directly for sidecar-only mode
daprd.exe ^
    --app-id backend ^
    --app-port 8001 ^
    --dapr-http-port 3500 ^
    --dapr-grpc-port 50001 ^
    --placement-host-address localhost:50005 ^
    --components-path .\dapr\components ^
    --config .\dapr\config\config-local.yaml ^
    --enable-api-logging

echo.
echo Dapr sidecar stopped.
pause
