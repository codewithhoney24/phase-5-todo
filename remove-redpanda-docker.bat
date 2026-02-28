@echo off
REM Remove Redpanda Docker Images and Containers
echo ==========================================
echo Removing Redpanda Images and Containers
echo ==========================================
echo.

echo [INFO] Stopping Redpanda containers...
docker stop redpanda redpanda-console 2>nul

echo [INFO] Removing Redpanda containers...
docker rm redpanda redpanda-console 2>nul

echo [INFO] Removing Redpanda images...
docker rmi docker.redpanda.com/redpandadata/redpanda:v23.2.15 2>nul
docker rmi docker.redpanda.com/redpandadata/console:v2.2.2 2>nul

echo [INFO] Removing orphaned images...
docker images -q docker.redpanda.com/* | ForEach-Object { docker rmi $_ -f } 2>nul

echo.
echo ==========================================
echo Redpanda Removal Complete!
echo ==========================================
echo.
echo Current Docker images:
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"
echo.
