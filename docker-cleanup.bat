@echo off
REM Docker Cleanup Script
REM Removes unused Docker images, containers, volumes, and networks

echo ==========================================
echo Docker Cleanup - Finance Todo AI Chatbot
echo ==========================================
echo.

echo [INFO] Stopping all running containers...
docker stop $(docker ps -q) 2>nul

echo [INFO] Removing all containers...
docker rm $(docker ps -a -q) 2>nul

echo [INFO] Removing unused images...
docker image prune -a -f

echo [INFO] Removing unused volumes...
docker volume prune -f

echo [INFO] Removing unused networks...
docker network prune -f

echo.
echo ==========================================
echo Cleanup Complete!
echo ==========================================
echo.
echo Your Docker environment is now clean.
echo.
