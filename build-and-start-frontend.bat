@echo off
echo ========================================
echo Frontend Build and Start Script
echo ========================================
echo.

cd /d "%~dp0"

echo Step 1: Stopping existing containers...
docker-compose down frontend 2>nul
echo Done!

echo.
echo Step 2: Building and starting frontend...
docker-compose up -d --build frontend

echo.
echo Step 3: Waiting for build to complete (this may take 5-10 minutes)...
timeout /t 300 /nobreak

echo.
echo Step 4: Checking container status...
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

echo.
echo Step 5: Viewing frontend logs...
docker-compose logs --tail=50 frontend

echo.
echo ========================================
echo Complete!
echo ========================================
echo.
echo Frontend should be running at: http://localhost:3000
echo.
pause
