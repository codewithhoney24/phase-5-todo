@echo off
echo ========================================
echo Docker Desktop Restart Script
echo ========================================
echo.

echo Stopping Docker Desktop...
taskkill /F /IM "Docker Desktop.exe" 2>nul
timeout /t 5 /nobreak

echo Starting Docker Desktop...
start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"

echo.
echo Waiting for Docker to start (60 seconds)...
timeout /t 60 /nobreak

echo.
echo Checking Docker status...
docker ps

if %errorlevel% equ 0 (
    echo.
    echo Docker is running!
    echo.
    echo Now building frontend...
    cd /d "%~dp0"
    docker-compose up -d --build frontend
) else (
    echo.
    echo Docker is not responding. Please restart manually from system tray.
)

echo.
pause
