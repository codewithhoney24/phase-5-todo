@echo off
REM =============================================================================
REM START ALL SERVICES - Finance Todo AI Chatbot
REM =============================================================================

echo.
echo ========================================
echo  Starting All Services
echo ========================================
echo.

cd /d "%~dp0"

REM Clean up old containers
echo [CLEANUP] Removing old containers...
docker stop frontend backend dapr-sidecar redis kafdrop 2>nul
docker rm frontend backend dapr-sidecar redis kafdrop 2>nul

echo [1/5] Starting Redis...
docker run -d --name redis --network dapr-net -p 6379:6379 --restart unless-stopped redis:6-alpine

echo [2/5] Starting Backend...
docker run -d --name backend --network dapr-net -p 8001:8001 ^
  -e DATABASE_URL=sqlite:///finance_todo_dev.db ^
  -e DAPR_HOST=dapr-sidecar ^
  -e DAPR_HTTP_PORT=3500 ^
  --restart unless-stopped ^
  financetodoaichatbot-backend:latest

echo [3/5] Waiting for backend...
timeout /t 10 /nobreak >nul

echo [4/5] Starting Dapr Sidecar...
docker run -d --name dapr-sidecar --network dapr-net ^
  -v "%CD%\dapr\components:/components" ^
  -v "%CD%\dapr\config:/config" ^
  daprio/daprd:1.16.9 ^
  ./daprd --app-id backend --app-port 8001 --dapr-http-port 3500 --dapr-grpc-port 50001 ^
  --resources-path /components --config /config/config-local.yaml ^
  --placement-host-address "" --scheduler-host-address ""

echo [5/5] Starting Frontend...
docker run -d --name frontend -p 3000:3000 ^
  -e BACKEND_URL=http://host.docker.internal:8001 ^
  -e NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:8001 ^
  --add-host host.docker.internal:host-gateway ^
  --restart unless-stopped ^
  finance-todo-frontend:latest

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
docker ps --filter "name=frontend" --filter "name=backend" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

echo.
echo ========================================
echo  Access URLs
echo ========================================
echo.
echo   Frontend:  http://localhost:3000
echo   Backend:   http://localhost:8001
echo   API Docs:  http://localhost:8001/docs
echo.
echo ========================================
echo.
echo Press any key to stop all services...
pause >nul

echo.
echo Stopping all services...
docker stop frontend backend dapr-sidecar redis 2>nul
echo All services stopped.
