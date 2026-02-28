@echo off
REM Load Backend Docker Image into Minikube
REM This script saves the local Docker image and loads it into Minikube

echo ==========================================
echo Loading Backend Image to Minikube
echo ==========================================
echo.

echo [INFO] Checking if backend image exists locally...
docker images financetodoaichatbot-backend:latest --format "{{.Repository}}:{{.Tag}}" | findstr backend >nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Backend image not found locally!
    echo Please build the backend image first:
    echo   cd backend
    echo   docker build -t financetodoaichatbot-backend:latest .
    pause
    exit /b 1
)

echo [INFO] Backend image found locally
echo.

echo [STEP 1/3] Saving Docker image to tar file...
docker save -o "%TEMP%\backend-image.tar" financetodoaichatbot-backend:latest
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to save Docker image
    pause
    exit /b 1
)

echo [INFO] Image saved to %TEMP%\backend-image.tar
echo.

echo [STEP 2/3] Loading image into Minikube...
minikube image load "%TEMP%\backend-image.tar"
if %ERRORLEVEL% NEQ 0 (
    echo [WARNING] minikube image load failed, trying alternative method...
    echo.
    
    echo Trying alternative method...
    minikube ssh "cat > /tmp/backend-image.tar" < "%TEMP%\backend-image.tar"
    minikube ssh "docker load -i /tmp/backend-image.tar"
    minikube ssh "rm /tmp/backend-image.tar"
)

echo.
echo [STEP 3/3] Cleaning up temporary files...
del "%TEMP%\backend-image.tar"

echo.
echo [INFO] Restarting backend deployment...
kubectl rollout restart deployment/backend-deployment -n finance-todo

echo.
echo ==========================================
echo Image Loaded Successfully!
echo ==========================================
echo.
echo Next steps:
echo 1. Watch pods: kubectl get pods -n finance-todo -w
echo 2. Check backend logs: kubectl logs -n finance-todo deployment/backend-deployment --tail=100
echo 3. Check Dapr dashboard: http://localhost:8080
echo.
pause
