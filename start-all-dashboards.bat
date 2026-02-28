@echo off
REM ==========================================
REM Start All Dashboards - Finance Todo AI Chatbot
REM ==========================================
REM This script starts port-forwarding for:
REM   1. Dapr Dashboard (Port 8080)
REM   2. Redpanda Console (Port 8081)
REM ==========================================

echo ==========================================
echo Starting All Dashboard Port-Forwards...
echo ==========================================
echo.

REM Check kubectl availability
where kubectl >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] kubectl is not installed or not in PATH
    echo Please install kubectl first from:
    echo https://kubernetes.io/docs/tasks/tools/install-kubectl-windows/
    pause
    exit /b 1
)

REM Check Kubernetes cluster connection
echo [INFO] Checking Kubernetes cluster connection...
kubectl cluster-info >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Cannot connect to Kubernetes cluster
    echo Please check:
    echo   1. Minikube/cluster is running
    echo   2. kubeconfig is properly configured
    echo.
    echo Run: minikube start
    pause
    exit /b 1
)
echo [INFO] Kubernetes cluster is accessible
echo.

REM Kill any existing port-forward processes
echo [INFO] Cleaning up existing port-forwards...
taskkill /F /FI "WINDOWTITLE eq *port-forward*" 2>nul
taskkill /F /FI "WINDOWTITLE eq kubectl port-forward*" 2>nul
timeout /t 2 /nobreak >nul
echo.

REM Get Dapr dashboard namespace
echo [INFO] Detecting Dapr dashboard namespace...
for /f "tokens=1" %%a in ('kubectl get svc -A -o jsonpath="{.items[?(@.metadata.name=='dapr-dashboard')].metadata.namespace}" 2^>nul') do set DAPR_NS=%%a
if "%DAPR_NS%"=="" set DAPR_NS=dapr-system
echo [INFO] Dapr dashboard namespace: %DAPR_NS%
echo.

REM Get Redpanda console namespace
echo [INFO] Detecting Redpanda console namespace...
for /f "tokens=1" %%a in ('kubectl get svc -A -o jsonpath="{.items[?(@.metadata.name=='redpanda-console')].metadata.namespace}" 2^>nul') do set RP_NS=%%a
if "%RP_NS%"=="" set RP_NS=finance-todo
echo [INFO] Redpanda console namespace: %RP_NS%
echo.

REM Start Dapr Dashboard port-forward
echo [INFO] Starting Dapr Dashboard on http://localhost:8080
start "Dapr Dashboard - Port Forward (KEEP OPEN)" cmd.exe /c "kubectl port-forward svc/dapr-dashboard -n %DAPR_NS% 8080:8080"
timeout /t 3 /nobreak >nul

REM Start Redpanda Console port-forward
echo [INFO] Starting Redpanda Console on http://localhost:8081
start "Redpanda Console - Port Forward (KEEP OPEN)" cmd.exe /c "kubectl port-forward -n %RP_NS% svc/redpanda-console 8081:8080"
timeout /t 3 /nobreak >nul

echo.
echo ==========================================
echo SUCCESS: All Dashboards Started!
echo ==========================================
echo.
echo Dashboard URLs:
echo   [1] Dapr Dashboard:      http://localhost:8080
echo   [2] Redpanda Console:    http://localhost:8081
echo.
echo IMPORTANT INSTRUCTIONS:
echo   - Keep BOTH terminal windows OPEN
echo   - Closing them will stop dashboard access
echo   - To restart: Run this script again
echo.
echo Opening dashboards in browser...
echo ==========================================
echo.

REM Wait for port-forwards to stabilize
timeout /t 2 /nobreak >nul

REM Open dashboards in default browser
start http://localhost:8080
timeout /t 1 /nobreak >nul
start http://localhost:8081

echo [INFO] Dashboards opened in browser!
echo.
echo [INFO] If a dashboard doesn't load immediately:
echo   - Wait 5 seconds
echo   - Refresh the page (F5)
echo.
echo [INFO] From your application:
echo   - Go to: http://localhost:3000/dashboard
echo   - Click "Open Dapr Dashboard"
echo   - Click "Open Redpanda Console"
echo.
pause
