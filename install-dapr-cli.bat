@echo off
REM Automatic Dapr CLI Installation Script
REM Downloads and installs Dapr CLI manually without Chocolatey

echo ==========================================
echo Dapr CLI Automatic Installation
echo ==========================================
echo.

REM Set installation directory
set DAPR_DIR=C:\dapr
set DAPR_BIN=%DAPR_DIR%\bin

echo [INFO] Creating installation directory...
if not exist "%DAPR_BIN%" mkdir "%DAPR_BIN%"

echo [INFO] Downloading Dapr CLI v1.13.2...
echo [INFO] This may take a few minutes...

REM Download Dapr CLI
powershell -Command "& { ^
    $ProgressPreference = 'SilentlyContinue'; ^
    Invoke-WebRequest -Uri 'https://github.com/dapr/cli/releases/download/v1.13.2/dapr_windows_amd64.zip' ^
    -OutFile '%TEMP%\dapr.zip' ^
    -UseBasicParsing; ^
    Expand-Archive -Path '%TEMP%\dapr.zip' -DestinationPath '%DAPR_BIN%' -Force; ^
    Remove-Item '%TEMP%\dapr.zip' -Force; ^
}"

if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Download failed!
    echo [INFO] Please download manually from:
    echo https://github.com/dapr/cli/releases/download/v1.13.2/dapr_windows_amd64.zip
    pause
    exit /b 1
)

echo [INFO] Download complete!
echo.

REM Add to PATH (Current Session)
echo [INFO] Adding Dapr to PATH...
setx PATH "%PATH%;%DAPR_BIN%"

echo.
echo ==========================================
echo Installation Complete!
echo ==========================================
echo.
echo Dapr installed to: %DAPR_BIN%
echo.
echo IMPORTANT: Close and reopen your terminal,
echo then run: dapr --version
echo.
echo Or run: refreshenv (if available)
echo.
pause
