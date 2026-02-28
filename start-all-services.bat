@echo off
REM =============================================================================
REM START ALL SERVICES - Finance Todo AI Chatbot
REM =============================================================================

echo.
echo ========================================
echo  Finance Todo AI Chatbot - Full Stack
echo ========================================
echo.

cd /d "%~dp0"

echo [1/4] Starting Redis...
docker start redis 2>nul || docker run -d --name redis --network dapr-net -p 6379:6379 --network dapr-net redis:6-alpine

echo [2/4] Starting Backend...
docker start backend 2>nul || docker run -d --name backend --network dapr-net -p 8001:8001 -v "%CD%\backend\finance_todo_dev.db:/app/finance_todo_dev.db" -e DATABASE_URL=sqlite:///app/finance_todo_dev.db financetodoaichatbot-backend:latest

echo [3/4] Starting Dapr Sidecar...
docker start dapr-sidecar 2>nul || docker run -d --name dapr-sidecar --network dapr-net -p 3500:3500 -p 50001:50001 -v "%CD%\dapr\components:/components" -v "%CD%\dapr\config:/config" daprio/daprd:1.16.9 ./daprd --app-id backend --app-port 8001 --dapr-http-port 3500 --dapr-grpc-port 50001 --resources-path /components --config /config/config-local.yaml --placement-host-address "" --scheduler-host-address ""

echo [4/4] Starting Frontend...
docker start frontend 2>nul || docker run -d --name frontend --network dapr-net -p 3000:3000 -e BACKEND_URL=http://backend:8001 finance-todo-frontend:latest

echo.
echo ========================================
echo  Waiting for services to start...
echo ========================================
echo.

timeout /t 15 /nobreak >nul

echo.
echo ========================================
echo  Service Status
echo ========================================
echo.

echo Testing Backend Health...
curl -s http://localhost:8001/health | findstr "healthy" >nul && echo [OK] Backend is healthy || echo [WAITING] Backend starting up...

echo.
echo Testing Dapr Sidecar...
curl -s http://localhost:3500/v1.0/healthz | findstr "OK" >nul && echo [OK] Dapr sidecar is healthy || echo [WAITING] Dapr starting up...

echo.
echo Testing Frontend...
curl -s -o nul http://localhost:3000 && echo [OK] Frontend is accessible || echo [WAITING] Frontend starting up...

echo.
echo ========================================
echo  Access URLs
echo ========================================
echo.
echo   Frontend:  http://localhost:3000
echo   Backend:   http://localhost:8001
echo   Dapr:      http://localhost:3500
echo.
echo ========================================
echo.
echo Press any key to stop all services...
pause >nul

echo.
echo Stopping all services...
docker stop frontend backend dapr-sidecar redis 2>nul
echo All services stopped.
