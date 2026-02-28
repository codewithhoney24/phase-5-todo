@echo off
REM Create Kafka Topics for Finance Todo AI Chatbot
REM This script creates all required Kafka topics using kafka-topics.sh

setlocal enabledelayedexpansion

set NAMESPACE=finance-todo

echo ==========================================
echo Creating Kafka Topics for Apache Kafka
echo ==========================================
echo.

REM Check kubectl availability
where kubectl >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] kubectl is not installed
    pause
    exit /b 1
)

REM Get Kafka pod
echo [INFO] Finding Kafka broker pod...
for /f "tokens=1" %%a in ('kubectl get pods -n %NAMESPACE% -l app=kafka -o jsonpath="{.items[0].metadata.name}" 2^>nul') do set KAFKA_POD=%%a

if "%KAFKA_POD%"=="" (
    echo [ERROR] Kafka pod not found
    echo Please check if Kafka is deployed
    kubectl get pods -n %NAMESPACE%
    pause
    exit /b 1
)

echo [INFO] Using Kafka pod: %KAFKA_POD%
echo.

REM Wait for Kafka to be ready
echo [INFO] Waiting for Kafka to be ready...
timeout /t 5 /nobreak >nul

REM Create topics using kafka-topics.sh
echo [INFO] Creating Kafka topics...
echo.

REM Topic 1: task-events (3 partitions)
echo [1/5] Creating topic: task-events (3 partitions)
kubectl exec -n %NAMESPACE% %KAFKA_POD% -- kafka-topics.sh --create --bootstrap-server localhost:9092 --topic task-events --partitions 3 --replication-factor 1
echo.

REM Topic 2: reminders (1 partition)
echo [2/5] Creating topic: reminders (1 partition)
kubectl exec -n %NAMESPACE% %KAFKA_POD% -- kafka-topics.sh --create --bootstrap-server localhost:9092 --topic reminders --partitions 1 --replication-factor 1
echo.

REM Topic 3: notification-events (3 partitions)
echo [3/5] Creating topic: notification-events (3 partitions)
kubectl exec -n %NAMESPACE% %KAFKA_POD% -- kafka-topics.sh --create --bootstrap-server localhost:9092 --topic notification-events --partitions 3 --replication-factor 1
echo.

REM Topic 4: audit-events (3 partitions)
echo [4/5] Creating topic: audit-events (3 partitions)
kubectl exec -n %NAMESPACE% %KAFKA_POD% -- kafka-topics.sh --create --bootstrap-server localhost:9092 --topic audit-events --partitions 3 --replication-factor 1
echo.

REM Topic 5: task-updates (1 partition)
echo [5/5] Creating topic: task-updates (1 partition)
kubectl exec -n %NAMESPACE% %KAFKA_POD% -- kafka-topics.sh --create --bootstrap-server localhost:9092 --topic task-updates --partitions 1 --replication-factor 1
echo.

echo ==========================================
echo Topics Created Successfully!
echo ==========================================
echo.
echo To verify topics:
echo   kubectl exec -n %NAMESPACE% %KAFKA_POD% -- kafka-topics.sh --list --bootstrap-server localhost:9092
echo.
echo To describe a topic:
echo   kubectl exec -n %NAMESPACE% %KAFKA_POD% -- kafka-topics.sh --describe --topic task-events --bootstrap-server localhost:9092
echo.
echo Access Kafdrop UI:
echo   kubectl port-forward -n %NAMESPACE% svc/kafdrop 9000:9000
echo   Then open: http://localhost:9000
echo.
pause
