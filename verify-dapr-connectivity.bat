@echo off
REM Verify Dapr Connectivity
REM Tests the connection between backend and Dapr sidecar

echo ==========================================
echo Verifying Dapr Connectivity
echo ==========================================
echo.

REM Configuration
set DAPR_HTTP_PORT=3500
set DAPR_GRPC_PORT=50001
set APP_ID=backend
set BACKEND_PORT=8001

echo [INFO] Checking Dapr CLI installation...
where dapr >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Dapr CLI is not installed!
    goto :end
)
echo [OK] Dapr CLI is installed
echo.

echo [INFO] Checking Dapr status...
dapr status
echo.

echo [INFO] Checking if Dapr HTTP port %DAPR_HTTP_PORT% is accessible...
curl -s http://127.0.0.1:%DAPR_HTTP_PORT%/v1.0/healthz >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [OK] Dapr sidecar is responding on HTTP port %DAPR_HTTP_PORT%
) else (
    echo [WARNING] Dapr sidecar is NOT responding on HTTP port %DAPR_HTTP_PORT%
    echo         The sidecar might not be running or using a different port
)
echo.

echo [INFO] Checking Dapr metadata endpoint...
curl -s http://127.0.0.1:%DAPR_HTTP_PORT%/v1.0/metadata 2>nul | findstr /C:"id" >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [OK] Dapr metadata endpoint is accessible
    echo.
    echo [INFO] Dapr Metadata:
    curl -s http://127.0.0.1:%DAPR_HTTP_PORT%/v1.0/metadata 2>nul
) else (
    echo [WARNING] Dapr metadata endpoint is NOT accessible
)
echo.

echo [INFO] Checking Dapr components...
curl -s http://127.0.0.1:%DAPR_HTTP_PORT%/v1.0/components 2>nul | findstr /C:"type" >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [OK] Dapr components endpoint is accessible
    echo.
    echo [INFO] Registered Components:
    curl -s http://127.0.0.1:%DAPR_HTTP_PORT%/v1.0/components 2>nul
) else (
    echo [WARNING] Dapr components endpoint is NOT accessible
)
echo.

echo [INFO] Checking backend health endpoint...
curl -s http://127.0.0.1:%BACKEND_PORT%/health 2>nul | findstr /C:"status" >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [OK] Backend health endpoint is responding
    echo.
    echo [INFO] Backend Health:
    curl -s http://127.0.0.1:%BACKEND_PORT%/health 2>nul
) else (
    echo [WARNING] Backend health endpoint is NOT responding
)
echo.

echo [INFO] Checking Docker containers...
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | findstr /C:"backend" /C:"dapr"
echo.

:end
echo ==========================================
echo Verification complete
echo ==========================================
echo.
echo Common issues and solutions:
echo.
echo 1. Dapr sidecar not running:
echo    - Run: dapr run --app-id backend --app-port 8001 --dapr-http-port 3500 -- python -m uvicorn main:app --port 8001
echo    - Or use: start-backend-docker-dapr.bat
echo.
echo 2. Port conflict:
echo    - Check if port 3500 is in use: netstat -ano | findstr :3500
echo    - Use a different port: --dapr-http-port 3501
echo.
echo 3. Components not loading:
echo    - Verify dapr/components folder exists and contains valid YAML files
echo    - Check component YAML syntax
echo.
echo 4. Backend cannot connect:
echo    - Ensure backend is configured to use http://127.0.0.1:3500 for Dapr API
echo    - Check DAPR_HTTP_PORT environment variable
echo.
pause
