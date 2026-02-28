@echo off
REM =============================================================================
REM START ALL SERVICES - Finance Todo AI Chatbot
REM Using Docker Compose for complete orchestration
REM =============================================================================

echo.
echo ========================================
echo  Finance Todo AI Chatbot - Full Stack
echo ========================================
echo.

cd /d "%~dp0"

REM Check if Docker Compose is available
docker compose version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker Compose not found!
    echo [INFO] Please install Docker Desktop or Docker Compose
    pause
    exit /b 1
)

REM Stop existing services
echo [CLEANUP] Stopping existing services...
docker compose down 2>nul

REM Start all services
echo.
echo [START] Starting all services...
echo.
docker compose up -d

REM Wait for services to start
echo.
echo ========================================
echo  Waiting for services to start...
echo ========================================
timeout /t 20 /nobreak >nul

REM Show service status
echo.
echo ========================================
echo  Service Status
echo ========================================
docker compose ps

echo.
echo ========================================
echo  Access URLs
echo ========================================
echo.
echo   Frontend:       http://localhost:3000
echo   Backend API:    http://localhost:8001
echo   API Docs:       http://localhost:8001/docs
echo   Dapr Health:    http://localhost:3500/v1.0/healthz
echo   Dapr Metadata:  http://localhost:3500/v1.0/metadata
echo   Zipkin UI:      http://localhost:9411
echo.
echo ========================================
echo.
echo [SUCCESS] All services started!
echo.
echo To stop services: docker compose down
echo To view logs: docker compose logs -f [service-name]
echo.
pause
