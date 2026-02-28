@echo off
REM ============================================
REM Test Script for Dapr Actors - Finance Todo AI Chatbot
REM ============================================

setlocal enabledelayedexpansion

REM Configuration
set BACKEND_URL=http://localhost:8001
set TEST_TASK_ID=test-task-123

echo.
echo ============================================
echo Testing Dapr Actors - Finance Todo AI Chatbot
echo ============================================
echo.

REM Test 1: Health Check
echo [Test 1] Checking backend health...
curl -s %BACKEND_URL%/health
echo.
echo.

REM Test 2: Create Reminder
echo [Test 2] Creating reminder...
curl -X POST %BACKEND_URL%/reminders -H "Content-Type: application/json" -d "{\"task_id\": \"%TEST_TASK_ID%\", \"message\": \"Test reminder\", \"due_time\": \"2026-02-20T10:00:00Z\"}"
echo.
echo.

REM Test 3: Get Reminder
echo [Test 3] Getting reminder...
curl %BACKEND_URL%/reminders/%TEST_TASK_ID%
echo.
echo.

REM Test 4: List All Reminders
echo [Test 4] Listing all reminders...
curl %BACKEND_URL%/reminders
echo.
echo.

REM Test 5: Delete Reminder
echo [Test 5] Deleting reminder...
curl -X DELETE %BACKEND_URL%/reminders/%TEST_TASK_ID%
echo.
echo.

REM Test 6: Verify Deletion (should return 404)
echo [Test 6] Verifying deletion (should return 404)...
curl %BACKEND_URL%/reminders/%TEST_TASK_ID%
echo.
echo.

echo ============================================
echo Tests completed!
echo ============================================

endlocal
