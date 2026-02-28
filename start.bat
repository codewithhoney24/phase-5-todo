@echo off
REM =============================================================================
REM START ALL SERVICES - Finance Todo AI Chatbot
REM NON-INTERACTIVE VERSION
REM =============================================================================

echo.
echo ========================================
echo  Starting All Services
echo ========================================
echo.

cd /d "%~dp0"

REM Check if port 3000 is in use
netstat -ano | findstr ":3000.*LISTENING" >nul
if %errorlevel% equ 0 (
    echo [WARNING] Port 3000 is already in use!
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000.*LISTENING"') do (
        echo [INFO] Killing process %%a on port 3000
        taskkill /F /PID %%a >nul 2>&1
    )
    timeout /t 2 /nobreak >nul
)

REM Clean up old containers
echo [CLEANUP] Removing old containers...
docker stop frontend backend dapr-sidecar redis 2>nul
docker rm frontend backend dapr-sidecar redis 2>nul

echo [1/5] Starting Redis...
docker run -d --name redis -p 6379:6379 --restart unless-stopped redis:6-alpine
if %errorlevel% neq 0 ( echo [ERROR] Failed to start Redis & exit /b 1 )

echo [2/5] Starting Backend...
docker run -d --name backend -p 8001:8001 ^
  -e DATABASE_URL=sqlite:///finance_todo_dev.db ^
  -e DAPR_HOST=dapr-sidecar ^
  -e DAPR_HTTP_PORT=3500 ^
  --restart unless-stopped ^
  financetodoaichatbot-backend:latest
if %errorlevel% neq 0 ( echo [ERROR] Failed to start Backend & exit /b 1 )

echo [3/5] Waiting for backend health check...
timeout /t 10 /nobreak >nul
docker inspect backend --format="{{.State.Health.Status}}" | findstr "healthy" >nul
if %errorlevel% neq 0 (
    echo [WARNING] Backend not yet healthy, continuing anyway...
)

echo [4/5] Starting Dapr Sidecar...
docker run -d --name dapr-sidecar ^
  -v "%CD%\dapr\components:/components" ^
  -v "%CD%\dapr\config:/config" ^
  daprio/daprd:1.16.9 ^
  ./daprd --app-id backend --app-port 8001 --dapr-http-port 3500 --dapr-grpc-port 50001 ^
  --resources-path /components --config /config/config-local.yaml ^
  --placement-host-address "" --scheduler-host-address ""
if %errorlevel% neq 0 ( echo [ERROR] Failed to start Dapr Sidecar & exit /b 1 )

echo [5/5] Starting Frontend...
docker run -d --name frontend -p 3000:3000 ^
  -e BACKEND_URL=http://host.docker.internal:8001 ^
  -e NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:8001 ^
  --add-host host.docker.internal:host-gateway ^
  --restart unless-stopped ^
  finance-todo-frontend:latest
if %errorlevel% neq 0 ( echo [ERROR] Failed to start Frontend & exit /b 1 )

echo.
echo ========================================
echo  Waiting for services to stabilize...
echo ========================================
timeout /t 15 /nobreak >nul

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
echo   Frontend:  http://localhost:3000
echo   Backend:   http://localhost:8001
echo   API Docs:  http://localhost:8001/docs
echo.
echo ========================================
echo.
echo [SUCCESS] All services started!
echo.
echo To stop services: docker stop frontend backend dapr-sidecar redis
echo.
