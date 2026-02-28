@echo off
REM =============================================================================
REM START BACKEND WITH DAPR SIDECAR
REM =============================================================================

echo [INFO] Starting Dapr Placement Service...
start "Dapr Placement" "C:\Users\SYED COMPUTERS\.dapr\bin\placement.exe" --port 50005 --inmem-store-enabled --log-level info

echo [INFO] Waiting for placement service to start...
timeout /t 5 /nobreak >nul

echo [INFO] Starting Dapr Scheduler Service...
start "Dapr Scheduler" "C:\Users\SYED COMPUTERS\.dapr\bin\scheduler.exe" --port 50006 --etcd-embed --etcd-data-dir "C:\Users\SYED COMPUTERS\.dapr\scheduler-data" --log-level info

echo [INFO] Waiting for scheduler service to start...
timeout /t 10 /nobreak >nul

echo [INFO] Starting Dapr Sidecar...
cd /d "D:\Finance Todo AI Chatbot"
start "Dapr Sidecar" "C:\Users\SYED COMPUTERS\.dapr\bin\daprd.exe" ^
    --app-id backend ^
    --app-port 8001 ^
    --dapr-http-port 3500 ^
    --dapr-grpc-port 50001 ^
    --components-path "./dapr/components" ^
    --config "./dapr/config/config-local.yaml" ^
    --placement-host-address "localhost:50005" ^
    --scheduler-host-address "localhost:50006" ^
    --log-level info

echo [INFO] Waiting for Dapr sidecar to initialize...
timeout /t 10 /nobreak >nul

echo [INFO] Starting Backend Application...
cd /d "D:\Finance Todo AI Chatbot\backend"
start "Backend" python -m uvicorn main:app --host 0.0.0.0 --port 8001

echo [INFO] All services started!
echo [INFO] Backend: http://localhost:8001
echo [INFO] Dapr Sidecar: http://localhost:3500
echo.
echo [INFO] Press any key to stop all services...
pause >nul

echo [INFO] Stopping all services...
taskkill /FI "WINDOWTITLE eq Dapr Placement" /T /F 2>nul
taskkill /FI "WINDOWTITLE eq Dapr Scheduler" /T /F 2>nul
taskkill /FI "WINDOWTITLE eq Dapr Sidecar" /T /F 2>nul
taskkill /FI "WINDOWTITLE eq Backend" /T /F 2>nul

echo [INFO] All services stopped.
