@echo off
echo ========================================
echo  Opening Dapr Dashboard
echo ========================================
echo.
echo Starting Minikube service tunnel...
echo.

start /B minikube service dapr-dashboard -n dapr-system

echo.
echo Dashboard should open in your browser shortly.
echo URL: http://localhost:8080 (via Minikube tunnel)
echo.
echo Note: Keep this window open for the tunnel to work!
echo.
pause
