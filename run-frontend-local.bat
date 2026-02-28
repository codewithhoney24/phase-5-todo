@echo off
echo ========================================
echo Frontend - Run Without Docker Build
echo ========================================
echo.

cd /d "%~dp0frontend"

echo Step 1: Installing dependencies...
call npm install --omit=dev

echo.
echo Step 2: Building Next.js...
call npm run build

echo.
echo Step 3: Starting frontend server...
call npm start

echo.
echo Frontend running at: http://localhost:3000
echo.
pause
