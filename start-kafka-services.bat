@echo off
echo ========================================
echo Starting Kafka and Kafdrop Services
echo ========================================
echo.

echo Step 1: Pulling latest images...
docker-compose pull kafka kafdrop

echo.
echo Step 2: Starting Kafka and Kafdrop containers...
docker-compose up -d kafka kafdrop

echo.
echo Step 3: Waiting for services to start (30 seconds)...
timeout /t 30 /nobreak

echo.
echo Step 4: Checking container status...
docker ps --filter "name=kafka" --filter "name=kafdrop"

echo.
echo ========================================
echo Services Started!
echo ========================================
echo.
echo Access URLs:
echo - Kafdrop (Kafka UI): http://localhost:9000
echo - Dapr Sidecar API: http://localhost:3500
echo.
echo For Dapr Dashboard UI, run: dapr dashboard -p 8080
echo.
echo To view logs: docker-compose logs -f kafka kafdrop
echo To stop: docker-compose down kafka kafdrop
echo ========================================
pause
