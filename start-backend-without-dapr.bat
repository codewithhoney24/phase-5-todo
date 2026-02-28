@echo off
REM Start Backend without Dapr Sidecar
REM For local development without Kafka event publishing

echo ==========================================
echo Starting Backend without Dapr
echo ==========================================
echo.

cd /d "%~dp0backend"

if not exist "venv\Scripts\activate" (
    echo [ERROR] Virtual environment not found!
    echo Please create virtual environment first:
    echo   cd backend
    echo   python -m venv venv
    echo   venv\Scripts\activate
    echo   pip install -r requirements.txt
    pause
    exit /b 1
)

call venv\Scripts\activate

echo [INFO] Starting FastAPI backend on port 8001...
echo [INFO] Dapr sidecar will NOT be available
echo [INFO] Events will NOT be published to Kafka
echo.

python -m uvicorn main:app --reload --port 8001

pause
