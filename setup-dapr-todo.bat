@echo off
echo ========================================
echo  Dapr + Todo Backend Setup
echo ========================================
echo.

echo [STEP 1] Checking Redis installation...
kubectl get svc redis-master -n default >nul 2>&1
if %errorlevel% neq 0 (
    echo Redis not found. Installing Redis...
    helm repo add bitnami https://charts.bitnami.com/bitnami
    helm install redis bitnami/redis --set architecture=standalone --set auth.enabled=false -n default
    timeout /t 10 /nobreak >nul
) else (
    echo [OK] Redis is already installed
)

echo.
echo [STEP 2] Creating Redis secret (if not exists)...
kubectl create secret generic redis-secret --from-literal=password="" -n default --dry-run=client -o yaml ^| kubectl apply -f -

echo.
echo [STEP 3] Applying Dapr components...
kubectl apply -f dapr\components\statestore.yaml
kubectl apply -f dapr\components\pubsub.yaml
kubectl apply -f dapr\components\actor-config.yaml
kubectl apply -f dapr\components\bindings-local.yaml
kubectl apply -f dapr\components\secrets.yaml

echo.
echo [STEP 4] Checking backend deployment...
kubectl get deployment todo-backend -n default >nul 2>&1
if %errorlevel% equ 0 (
    echo [INFO] Backend exists. Restarting with Dapr sidecar...
    kubectl annotate deployment todo-backend dapr.io/enabled=true --overwrite -n default
    kubectl annotate deployment todo-backend dapr.io/app-id=todo-backend --overwrite -n default
    kubectl annotate deployment todo-backend dapr.io/app-port=8000 --overwrite -n default
    kubectl rollout restart deployment todo-backend -n default
) else (
    echo [INFO] Backend not found. Deploying with Dapr sidecar...
    kubectl apply -f kubernetes\todo-backend-deployment.yaml
)

echo.
echo [STEP 5] Checking frontend deployment...
kubectl get deployment todo-frontend -n default >nul 2>&1
if %errorlevel% equ 0 (
    echo [INFO] Frontend exists. Restarting...
    kubectl rollout restart deployment todo-frontend -n default
) else (
    echo [INFO] Frontend not found. Deploying...
    kubectl apply -f kubernetes\todo-frontend-deployment.yaml
)

echo.
echo [STEP 6] Waiting for pods to be ready (30 seconds)...
timeout /t 30 /nobreak >nul

echo.
echo [STEP 7] Checking pod status...
kubectl get pods -n default

echo.
echo [STEP 8] Checking Dapr sidecar injection...
kubectl get pods -n default -o jsonpath="{range .items[*]}{.metadata.name}{'\t'}{.metadata.annotations.dapr\.io/inject}{'\n'}{end}"

echo.
echo ========================================
echo  Setup Complete!
echo ========================================
echo.
echo Access URLs:
echo   - Dapr Dashboard: http://localhost:8080
echo   - Redpanda Console: http://localhost:8081
echo   - Todo Frontend: http://localhost:3000
echo.
echo Dapr Components:
echo   - statestore (Redis)
echo   - pubsub (Redis)
echo   - actor-config
echo   - bindings-local
echo.
pause
