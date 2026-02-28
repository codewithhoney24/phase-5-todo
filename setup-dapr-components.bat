@echo off
echo ========================================
echo  Dapr Components Setup for Kubernetes
echo ========================================
echo.

echo [STEP 1] Creating Dapr components in Kubernetes...

:: Apply statestore
echo Applying statestore.yaml...
kubectl apply -f dapr\components\statestore.yaml

:: Apply pubsub
echo Applying pubsub.yaml...
kubectl apply -f dapr\components\pubsub.yaml

:: Apply actor configuration
echo Applying actor-config.yaml...
kubectl apply -f dapr\components\actor-config.yaml

:: Apply bindings
echo Applying bindings-local.yaml...
kubectl apply -f dapr\components\bindings-local.yaml

:: Apply secrets
echo Applying secrets.yaml...
kubectl apply -f dapr\components\secrets.yaml

echo.
echo [STEP 2] Waiting for components to be created (5 seconds)...
timeout /t 5 /nobreak >nul

echo.
echo [STEP 3] Listing Dapr components...
kubectl get components -n default

echo.
echo [STEP 4] Checking Dapr sidecar injection...
kubectl get pods -n default -l app=todo-backend -o jsonpath="{.items[*].metadata.annotations.dapr\.io/inject}" 2>nul

echo.
echo ========================================
echo  Setup Complete!
echo ========================================
echo.
echo Components installed:
echo   - statestore (Redis)
echo   - pubsub (Redis)
echo   - actor-config
echo   - bindings-local
echo   - secrets
echo.
echo To view components in Dapr Dashboard:
echo   1. Open http://localhost:8080
echo   2. Navigate to Components tab
echo.
pause
