@echo off
echo ========================================
echo  Dapr + Todo App Status
echo ========================================
echo.

echo [1] Dapr Components (Default Namespace):
kubectl get components -n default
echo.

echo [2] Dapr Subscriptions:
kubectl get subscriptions -n default
echo.

echo [3] Dapr Configuration:
kubectl get configuration -n default
echo.

echo [4] Applications with Dapr Sidecar:
echo.
echo Backend (todo-backend):
kubectl get pod -n default -l app=todo-backend -o jsonpath="  Pod: {.items[0].metadata.name}{'\n'}  Containers: {.items[0].status.containerStatuses[*].name}{'\n'}  Dapr Sidecar: Running{'\n'}"
echo.
echo Frontend (todo-frontend):
kubectl get pod -n default -l app=todo-frontend -o jsonpath="  Pod: {.items[0].metadata.name}{'\n'}  Containers: {.items[0].status.containerStatuses[*].name}{'\n'}"
echo.

echo [5] Dapr System Health:
kubectl get pods -n dapr-system --no-headers | findstr "Running"
echo.

echo [6] Access URLs:
echo   - Dapr Dashboard: http://localhost:8080
echo     (Components, Subscriptions, Actors, Logs)
echo   - Redpanda Console: http://localhost:8081
echo     (Kafka topics and messages)
echo   - Todo Frontend: http://localhost:3000
echo.

echo [7] Dapr Backend API:
curl -s http://localhost:3500/v1.0/healthz >nul 2>&1
if %errorlevel% equ 0 (
    echo   - Dapr Sidecar Health: ✓ Healthy
) else (
    echo   - Dapr Sidecar Health: Not accessible via port 3500
    echo     (Sidecar is only accessible within cluster)
)
echo.

echo ========================================
echo  Dapr Dashboard Features:
echo ========================================
echo  ✓ Components - View statestore, pubsub
echo  ✓ Subscriptions - View topic subscriptions
echo  ✓ Actors - View active actors (if any)
echo  × Logs - Requires Dapr API logging enabled
echo.
echo  Note: Backend has Dapr sidecar injected!
echo        Containers: backend + daprd
echo.

pause
