@echo off
REM Stop Backend Container
REM Stops and removes the existing backend container

echo ==========================================
echo Stopping Backend Container
echo ==========================================
echo.

REM Stop the backend container if running
docker stop backend 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [INFO] Backend container stopped
) else (
    echo [INFO] Backend container was not running
)

REM Remove the backend container
docker rm backend 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [INFO] Backend container removed
) else (
    echo [INFO] Backend container did not exist
)

echo.
echo ==========================================
echo Backend container cleanup complete
echo ==========================================
echo.
