@echo off
REM Start Backend with Dapr Sidecar (Docker)
REM Runs the backend Docker container with Dapr sidecar injection

echo ==========================================
echo Starting Backend with Dapr Sidecar (Docker)
echo ==========================================
echo.

REM Check if Dapr is installed
where dapr >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Dapr CLI is not installed!
    echo.
    echo Please install Dapr CLI first:
    echo   1. Using Chocolatey: choco install dapr
    echo   2. Using PowerShell: iwr -useb https://raw.githubusercontent.com/dapr/cli/master/install/install.ps1 | iex
    echo   3. Manual download: https://github.com/dapr/cli/releases
    echo.
    pause
    exit /b 1
)

REM Check if Docker is running
docker info >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Docker is not running!
    echo Please start Docker Desktop and try again.
    echo.
    pause
    exit /b 1
)

REM Check if Dapr is initialized
dapr status >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [WARNING] Dapr is not initialized!
    echo Initializing Dapr...
    dapr init
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to initialize Dapr!
        pause
        exit /b 1
    )
)

cd /d "%~dp0"

REM Configuration
set APP_ID=backend
set APP_PORT=8001
set DAPR_HTTP_PORT=3500
set DAPR_GRPC_PORT=50001
set RESOURCES_PATH=%CD%\dapr\components
set CONFIG_PATH=%CD%\dapr\config
set IMAGE_NAME=financetodoaichatbot-backend:latest

echo [INFO] Configuration:
echo   App ID: %APP_ID%
echo   App Port: %APP_PORT%
echo   Dapr HTTP Port: %DAPR_HTTP_PORT%
echo   Dapr gRPC Port: %DAPR_GRPC_PORT%
echo   Resources Path: %RESOURCES_PATH%
echo   Config Path: %CONFIG_PATH%
echo   Image: %IMAGE_NAME%
echo.

REM Check if image exists
docker images %IMAGE_NAME% --format "{{.Repository}}:{{.Tag}}" | findstr /C:"%IMAGE_NAME%" >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [WARNING] Docker image %IMAGE_NAME% not found!
    echo Building the image...
    docker build -t %IMAGE_NAME% -f Dockerfile.backend .
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to build Docker image!
        pause
        exit /b 1
    )
)

echo.
echo [INFO] Starting Dapr sidecar with backend container...
echo.

REM Run Dapr with Docker container
REM The --dapr-path flag mounts the Dapr components directory into the sidecar container
dapr run ^
  --app-id %APP_ID% ^
  --app-port %APP_PORT% ^
  --dapr-http-port %DAPR_HTTP_PORT% ^
  --dapr-grpc-port %DAPR_GRPC_PORT% ^
  --resources-path "%RESOURCES_PATH%" ^
  --config "%CONFIG_PATH%\config.yaml" ^
  -- docker run --rm -i ^
    -e DATABASE_URL=postgresql://user:password@host.docker.internal:5432/todo_db ^
    -e KAFKA_BOOTSTRAP_SERVERS=host.docker.internal:9092 ^
    --add-host host.docker.internal=host-gateway ^
    %IMAGE_NAME%

echo.
echo ==========================================
echo Backend with Dapr sidecar stopped
echo ==========================================
pause
