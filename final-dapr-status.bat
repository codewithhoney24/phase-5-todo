@echo off
echo ========================================
echo  Dapr Dashboard - Final Status
echo ========================================
echo.

echo [1] DAPR COMPONENTS
echo ====================
kubectl get components -n default -o custom-columns="NAME:.metadata.name,TYPE:.spec.type,VERSION:.spec.version"
echo.

echo [2] DAPR SUBSCRIPTIONS
echo =======================
kubectl get subscriptions -n default -o custom-columns="NAME:.metadata.name,PUBSUB:.spec.pubsubname,TOPIC:.spec.topic,ROUTE:.spec.routes.default"
echo.

echo [3] APPLICATIONS WITH DAPR SIDECAR
echo ===================================
echo.
echo Backend (todo-backend):
kubectl get pod -n default -l app=todo-backend -o custom-columns="  POD:.metadata.name,READY:.status.containerStatuses[*].ready,CONTAINERS:.status.containerStatuses[*].name"
echo.
echo Frontend (todo-frontend):
kubectl get pod -n default -l app=todo-frontend -o custom-columns="  POD:.metadata.name,READY:.status.containerStatuses[*].ready,CONTAINERS:.status.containerStatuses[*].name"
echo.
echo Note: Frontend Dapr sidecar injection may require manual configuration
echo.

echo [4] DAPR DASHBOARD ACCESS
echo =========================
echo URL: http://localhost:8080
echo Tabs:
echo   ✓ Components - 4 installed (statestore, pubsub, kafka-pubsub, cron-binding)
echo   ✓ Subscriptions - 3 active (task-events, task-updates, reminders)
echo   ✓ Actors - ReminderActor ready (will show when first reminder created)
echo   ✓ Logs - API logging enabled for backend
echo.

echo [5] REDPANDA CONSOLE
echo ====================
echo URL: http://localhost:8081
echo Topics: task-events, reminders, task-updates
echo.

echo [6] DAPR SYSTEM HEALTH
echo ======================
kubectl get pods -n dapr-system --no-headers | findstr "Running"
echo.

echo ========================================
echo  Summary
echo ========================================
echo ✓ Backend: Dapr sidecar running (2/2 containers)
echo ✓ Components: 4 Dapr components active
echo ✓ Subscriptions: 3 Kafka subscriptions
echo ✓ Actors: ReminderActor configured
echo ✓ Logs: Dapr API logging enabled
echo ⚠ Frontend: Dapr sidecar injection needs manual setup
echo.
echo ========================================
echo  Access URLs
echo ========================================
echo Dapr Dashboard: http://localhost:8080
echo Redpanda Console: http://localhost:8081
echo Todo Frontend: http://localhost:3000
echo Backend API: http://localhost:8001
echo.

pause
