@echo off
REM ============================================================================
REM Test Dapr Actors for Finance Todo AI Chatbot
REM ============================================================================
REM This script tests the Dapr Actors reminder functionality by:
REM   1. Creating a reminder
REM   2. Retrieving the reminder
REM   3. Firing the reminder (manual trigger)
REM   4. Deleting the reminder
REM   5. Verifying via Dapr dashboard
REM ============================================================================

setlocal enabledelayedexpansion

echo.
echo ============================================================================
echo  Testing Dapr Actors - Reminder System
echo ============================================================================
echo.

REM Configuration
set BACKEND_URL=http://localhost:8001
set TEST_TASK_ID=test-task-001
set TEST_MESSAGE=This is a test reminder for task %TEST_TASK_ID%

REM Get current timestamp for due_time (1 hour from now)
for /f "tokens=2 delims==" %%a in ('wmic OS Get localdatetime /value') do set "dt=%%a"
set "YYYY=!dt:~0,4!"
set "MM=!dt:~4,2!"
set "DD=!dt:~6,2!"
set "HH=!dt:~8,2!"
set "Min=!dt:~10,2!"
set "due_time=%YYYY%-%MM%-%DD%T!HH!:!Min!:00Z"

REM Calculate reminder_time (30 seconds from now for quick testing)
set /A "SS=!HH! * 3600 + !Min! * 60 + 30"
set /A "reminder_HH=!SS! / 3600"
set /A "reminder_Min=(!SS! %% 3600) / 60"
set /A "reminder_SS=!SS! %% 60"
set "reminder_time=%YYYY%-%MM%-%DDT!reminder_HH!:!reminder_Min!:!reminder_SS!Z"

echo Test Configuration:
echo   Backend URL: %BACKEND_URL%
echo   Test Task ID: %TEST_TASK_ID%
echo   Due Time: %due_time%
echo   Reminder Time: %reminder_time%
echo.

REM Wait for backend to be ready
echo [PRE] Checking if backend is ready...
curl -s %BACKEND_URL%/health >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [WARNING] Backend may not be ready. Waiting 5 seconds...
    timeout /t 5 /nobreak >nul
    curl -s %BACKEND_URL%/health >nul 2>&1
    if %ERRORLEVEL% neq 0 (
        echo [ERROR] Backend is not responding. Please ensure it's running.
        echo        Run: kubectl port-forward -n finance-todo svc/backend-service 8001:8001
        exit /b 1
    )
)
echo       Backend is ready.
echo.

REM Test 1: Create a reminder
echo ============================================================================
echo [TEST 1] Creating a reminder...
echo ============================================================================
echo.

curl -X POST "%BACKEND_URL%/reminders" ^
    -H "Content-Type: application/json" ^
    -d "{\"task_id\": \"%TEST_TASK_ID%\", \"message\": \"%TEST_MESSAGE%\", \"due_time\": \"%due_time%\", \"reminder_time\": \"%reminder_time%\"}"
echo.
echo.

if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to create reminder!
) else (
    echo       Reminder created successfully.
)
echo.

REM Wait a moment for state to persist
timeout /t 2 /nobreak >nul

REM Test 2: Get the reminder
echo ============================================================================
echo [TEST 2] Retrieving the reminder...
echo ============================================================================
echo.

curl -s "%BACKEND_URL%/reminders/%TEST_TASK_ID%"
echo.
echo.

if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to get reminder!
) else (
    echo       Reminder retrieved successfully.
)
echo.

REM Test 3: Manually fire the reminder (for testing)
echo ============================================================================
echo [TEST 3] Manually firing the reminder...
echo ============================================================================
echo.

curl -X POST "%BACKEND_URL%/reminders/%TEST_TASK_ID%/fire"
echo.
echo.

if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to fire reminder!
) else (
    echo       Reminder fired successfully.
)
echo.

REM Wait a moment
timeout /t 1 /nobreak >nul

REM Test 4: Get the reminder again to verify it was fired
echo ============================================================================
echo [TEST 4] Verifying reminder was fired...
echo ============================================================================
echo.

curl -s "%BACKEND_URL%/reminders/%TEST_TASK_ID%"
echo.
echo.

REM Test 5: Delete the reminder
echo ============================================================================
echo [TEST 5] Deleting the reminder...
echo ============================================================================
echo.

curl -X DELETE "%BACKEND_URL%/reminders/%TEST_TASK_ID%"
echo.
echo.

if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to delete reminder!
) else (
    echo       Reminder deleted successfully.
)
echo.

REM Test 6: Verify reminder is deleted (should return 404)
echo ============================================================================
echo [TEST 6] Verifying reminder was deleted...
echo ============================================================================
echo.

curl -s "%BACKEND_URL%/reminders/%TEST_TASK_ID%"
echo.
echo.

REM Check Dapr dashboard
echo ============================================================================
echo [VERIFY] Checking Dapr Dashboard...
echo ============================================================================
echo.

echo Opening Dapr dashboard in browser...
start http://localhost:8080
echo.
echo       Dashboard URL: http://localhost:8080
echo.
echo       In the dashboard, check:
echo         - Actors tab: Should show ReminderActor instances
echo         - Components tab: Should show statestore component
echo.

REM Check actor status via kubectl
echo ============================================================================
echo [VERIFY] Checking Actor Status via kubectl...
echo ============================================================================
echo.

echo Backend pod with Dapr sidecar:
kubectl get pods -n finance-todo -l app=backend -o wide
echo.

echo Dapr sidecar logs (last 20 lines):
kubectl logs -n finance-todo -l app=backend -c daprd --tail=20 2>nul || echo [INFO] Could not retrieve logs
echo.

REM Summary
echo ============================================================================
echo  Test Summary
echo ============================================================================
echo.
echo Tests completed:
echo   [1] Create reminder - POST /reminders
echo   [2] Get reminder    - GET  /reminders/{task_id}
echo   [3] Fire reminder   - POST /reminders/{task_id}/fire
echo   [4] Verify fired    - GET  /reminders/{task_id}
echo   [5] Delete reminder - DELETE /reminders/{task_id}
echo   [6] Verify deleted  - GET  /reminders/{task_id}
echo.
echo Additional verification:
echo   - Check Dapr dashboard at http://localhost:8080
echo   - Check backend logs: kubectl logs -n finance-todo -l app=backend -c backend
echo   - Check Dapr sidecar logs: kubectl logs -n finance-todo -l app=backend -c daprd
echo.
echo ============================================================================
echo  Testing Complete!
echo ============================================================================
echo.

endlocal
