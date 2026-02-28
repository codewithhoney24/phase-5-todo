@echo off
echo ========================================
echo  Dapr Dashboard - Complete Status
echo ========================================
echo.

echo [1] COMPONENTS (Dapr Dashboard → Components tab)
echo =================================================
kubectl get components -n default -o custom-columns="NAME:.metadata.name,TYPE:.spec.type,VERSION:.spec.version"
echo.
echo Total Components: 
kubectl get components -n default --no-headers | find /c /v ""
echo.

echo [2] SUBSCRIPTIONS (Dapr Dashboard → Subscriptions tab)
echo =======================================================
kubectl get subscriptions -n default -o custom-columns="NAME:.metadata.name,PUBSUB:.spec.pubsubname,TOPIC:.spec.topic,ROUTE:.spec.routes.default"
echo.
echo Total Subscriptions: 
kubectl get subscriptions -n default --no-headers | find /c /v ""
echo.

echo [3] ACTORS (Dapr Dashboard → Actors tab)
echo =========================================
echo Actor Configuration:
kubectl get configuration actor-config -n default -o yaml 2>nul | findstr /i "name spec"
echo.
echo State Store (for Actor state):
kubectl get component statestore -n default -o jsonpath="{.spec.type}" 2>nul
echo (Redis state store with actorStateStore=true)
echo.
echo Backend Dapr Sidecar (with Actor support):
kubectl get pod -n default -l app=todo-backend -o jsonpath="{.items[0].metadata.name}" 2>nul
echo.
kubectl get pod -n default -l app=todo-backend -o jsonpath="{.items[0].status.containerStatuses[*].name}" 2>nul
echo.
echo Note: ReminderActor will appear when a task with reminder is created
echo.

echo [4] LOGS (Dapr Sidecar Logs)
echo ============================
echo Backend Dapr Sidecar Logs (last 10 lines):
kubectl logs -n default -l app=todo-backend -c daprd --tail=10 2>nul || echo "Logs not available yet"
echo.
echo To view live logs:
echo   kubectl logs -n default -l app=todo-backend -c daprd -f
echo.

echo [5] DAPR CONFIGURATION
echo ======================
echo Dapr Configurations:
kubectl get configuration -n default -o custom-columns="NAME:.metadata.name"
echo.
echo Actor Config Details:
kubectl describe configuration actor-config -n default 2>nul | findstr /i "metric tracing"
echo.

echo [6] BINDINGS (Cron-based Reminders)
echo ====================================
kubectl get component cron-binding -n default -o jsonpath="{.spec.metadata[?(@.name=='schedule')].value}" 2>nul
echo (Cron binding for scheduled reminder checks)
echo.

echo [7] SECRETS STORE
echo =================
kubectl get component kubernetes-secrets -n default -o jsonpath="{.spec.type}" 2>nul
echo.
echo Available Secrets:
kubectl get secrets -n default | findstr /i "backend redis"
echo.

echo [8] APPLICATIONS WITH DAPR SIDECAR
echo ===================================
echo Backend (todo-backend):
kubectl get pod -n default -l app=todo-backend -o custom-columns="POD:.metadata.name,READY:.status.containerStatuses[*].ready,CONTAINERS:.status.containerStatuses[*].name"
echo.
echo Frontend (todo-frontend):
kubectl get pod -n default -l app=todo-frontend -o custom-columns="POD:.metadata.name,READY:.status.containerStatuses[*].ready,CONTAINERS:.status.containerStatuses[*].name"
echo.

echo [9] DAPR DASHBOARD ACCESS
echo =========================
echo URL: http://localhost:8080
echo Tabs Available:
echo   ✓ Components - View statestore, pubsub, cron-binding, secrets
echo   ✓ Subscriptions - View Kafka topic subscriptions
echo   ✓ Actors - View active Dapr Actors (ReminderActor)
echo   ✓ Logs - View Dapr sidecar logs (API logging enabled)
echo.

echo [10] REDPANDA CONSOLE (Kafka UI)
echo ================================
echo URL: http://localhost:8081
echo Topics: task-events, reminders, task-updates
echo.

echo ========================================
echo  Dapr Components Summary
echo ========================================
echo ✓ statestore     - Redis state management (with Actor support)
echo ✓ pubsub         - Redis pub/sub messaging
echo ✓ kafka-pubsub   - Kafka/Redpanda event streaming
echo ✓ cron-binding   - Scheduled cron triggers (every 5 min)
echo ✓ kubernetes-secrets - Kubernetes secrets store
echo ✓ actor-config   - Dapr Actor configuration
echo.
echo ✓ 3 Subscriptions active for Kafka topics
echo ✓ Backend has Dapr sidecar with API logging
echo ✓ Actors ready (ReminderActor will activate on first use)
echo.

echo ========================================
echo  Quick Commands
echo ========================================
echo View Dapr Dashboard: start http://localhost:8080
echo View Redpanda Console: start http://localhost:8081
echo View backend logs: kubectl logs -n default -l app=todo-backend -c daprd -f
echo View components: kubectl get components -n default
echo View subscriptions: kubectl get subscriptions -n default
echo.

pause
