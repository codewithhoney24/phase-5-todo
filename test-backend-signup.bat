@echo off
REM Direct Backend Signup Test
echo ==========================================
echo Testing Backend Signup Directly
echo ==========================================
echo.

echo [INFO] Testing POST /auth/register...
echo.

curl -X POST "http://localhost:8001/auth/register" ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Test User\",\"email\":\"test@example.com\",\"password\":\"testpass123\"}"

echo.
echo.
echo If you see user data above, signup is working!
echo If you see an error, check the backend logs.
echo ==========================================
echo.
pause
