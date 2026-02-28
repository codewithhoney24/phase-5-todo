@echo off
REM ============================================================================
REM Build and Deploy Dapr Actors for Finance Todo AI Chatbot
REM ============================================================================
REM This script builds the updated backend image with Dapr Actors support,
REM loads it to Minikube, and restarts the deployment.
REM ============================================================================

setlocal enabledelayedexpansion

echo.
echo ============================================================================
echo  Building and Deploying Dapr Actors
echo ============================================================================
echo.

REM Configuration
set IMAGE_NAME=financetodoaichatbot-backend
set IMAGE_TAG=latest
set NAMESPACE=finance-todo
set DEPLOYMENT_NAME=backend-deployment

REM Step 1: Navigate to project root
echo [1/7] Navigating to project directory...
cd /d "%~dp0"
echo       Current directory: %CD%
echo.

REM Step 2: Build the Docker image
echo [2/7] Building Docker image (%IMAGE_NAME%:%IMAGE_TAG%)...
docker build -f Dockerfile.backend -t %IMAGE_NAME%:%IMAGE_TAG% .
if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Docker build failed!
    exit /b 1
)
echo       Docker image built successfully.
echo.

REM Step 3: Load image to Minikube
echo [3/7] Loading image to Minikube...
minikube image load %IMAGE_NAME%:%IMAGE_TAG%
if %ERRORLEVEL% neq 0 (
    echo.
    echo [WARNING] Failed to load image to Minikube. Trying alternative method...
    minikube image load %IMAGE_NAME%:%IMAGE_TAG% --daemon-endpoint tcp://127.0.0.1:5000
    if %ERRORLEVEL% neq 0 (
        echo [WARNING] Alternative method also failed. Continuing anyway...
    )
)
echo       Image loaded to Minikube.
echo.

REM Step 4: Apply Dapr actor configuration
echo [4/7] Applying Dapr actor configuration...
kubectl apply -f dapr/components/actor-config.yaml -n %NAMESPACE%
if %ERRORLEVEL% neq 0 (
    echo.
    echo [WARNING] Failed to apply actor config. It may already exist.
)
echo       Dapr actor configuration applied.
echo.

REM Step 5: Update ConfigMap with actor config
echo [5/7] Updating Dapr components ConfigMap...
kubectl create configmap dapr-components-config ^
    --from-file=dapr/components/ ^
    --namespace=%NAMESPACE% ^
    --dry-run=client -o yaml ^
    | kubectl apply -f -
if %ERRORLEVEL% neq 0 (
    echo.
    echo [WARNING] Failed to update ConfigMap.
)
echo       ConfigMap updated.
echo.

REM Step 6: Restart the deployment to pick up new image
echo [6/7] Restarting deployment...
kubectl rollout restart deployment/%DEPLOYMENT_NAME% -n %NAMESPACE%
if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Failed to restart deployment!
    exit /b 1
)
echo       Deployment restart initiated.
echo.

REM Step 7: Wait for rollout to complete
echo [7/7] Waiting for rollout to complete...
kubectl rollout status deployment/%DEPLOYMENT_NAME% -n %NAMESPACE% --timeout=300s
if %ERRORLEVEL% neq 0 (
    echo.
    echo [WARNING] Rollout did not complete within timeout. Check deployment status.
)
echo.

REM Verify deployment
echo ============================================================================
echo  Deployment Verification
echo ============================================================================
echo.

echo Checking pod status...
kubectl get pods -n %NAMESPACE% -l app=backend
echo.

echo Checking Dapr sidecar status...
dapr status -k
echo.

echo Checking actor configuration...
kubectl get configuration actor-config -n %NAMESPACE% -o yaml 2>nul
if %ERRORLEVEL% neq 0 (
    echo [INFO] Actor config not found in namespace. Checking default...
    kubectl get configuration actor-config -o yaml 2>nul
)
echo.

echo ============================================================================
echo  Build and Deploy Complete!
echo ============================================================================
echo.
echo Next steps:
echo   1. Run 'test-actors.bat' to test the Dapr Actors
echo   2. Check Dapr dashboard: http://localhost:8080
echo   3. View backend logs: kubectl logs -n %NAMESPACE% -l app=backend -c daprd
echo.

endlocal
