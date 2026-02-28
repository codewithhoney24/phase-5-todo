@echo off
echo ========================================
echo Building Frontend Docker Image
echo ========================================
echo.

cd /d "%~dp0frontend"

echo Step 1: Cleaning up old build artifacts...
if exist .next rmdir /s /q .next
if exist node_modules rmdir /s /q node_modules
if exist out rmdir /s /q out
echo Done!
echo.

echo Step 2: Building Docker image...
docker build -t financetodoaichatbot-frontend:latest .

echo.
echo Step 3: Checking build result...
docker images | findstr frontend

echo.
echo ========================================
echo Build Complete!
echo ========================================
echo.
echo To run the frontend container:
echo   docker run -d -p 3000:3000 --name frontend financetodoaichatbot-frontend:latest
echo.
echo To stop and remove:
echo   docker stop frontend ^&^& docker rm frontend
echo ========================================
pause
