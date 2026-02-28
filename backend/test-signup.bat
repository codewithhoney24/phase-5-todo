@echo off
REM Test Signup Endpoint
echo ==========================================
echo Testing Signup Endpoint
echo ==========================================
echo.

echo [INFO] Testing signup with curl...
echo.

REM Test signup
curl -X POST "http://localhost:8001/auth/signup" ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Test User\",\"email\":\"test@example.com\",\"password\":\"testpass123\"}"

echo.
echo.
echo ==========================================
echo Test Complete!
echo ==========================================
echo.
