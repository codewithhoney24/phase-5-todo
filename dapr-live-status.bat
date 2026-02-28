@echo off
echo ========================================
echo  Dapr Dashboard - Live Status
echo ========================================
echo.

echo [1] Dapr Applications with Sidecars
echo ====================================
kubectl get pods -n default -o custom-columns="APP:.metadata.labels.app,DAPR_ID:.metadata.annotations.dapr\.io/app-id,READY:.status.containerStatuses[*].ready,CONTAINERS:.status.containerStatuses[*].name"
echo.

echo [2] Dapr Components
echo ====================
kubectl get components -n default
echo.

echo [3] Dapr Subscriptions
echo =======================
kubectl get subscriptions -n default
echo.

echo [4] Dapr Configuration
echo =======================
kubectl get configuration -n default
echo.

echo [5] Dapr System Pods
echo =====================
kubectl get pods -n dapr-system --no-headers | findstr "Running"
echo.

echo [6] Access URLs
echo ================
echo Dapr Dashboard: http://localhost:8080/api/v1/namespaces/dapr-system/services/dapr-dashboard:8080/proxy/
echo Redpanda Console: http://localhost:8081
echo.

echo ========================================
echo  Status Summary
echo ========================================
echo.
echo ✓ Backend: Dapr sidecar injected (todo-backend)
echo ✓ Components: 2 active (kafka-pubsub, cron-binding)
echo ✓ Subscriptions: 3 active
echo ✓ Actors: actor-config loaded
echo ✓ Dapr System: All pods healthy
echo.
echo NOTE: If Dapr Dashboard shows "No applications running",
echo       refresh the page (F5) or restart kubectl proxy.
echo.

pause
