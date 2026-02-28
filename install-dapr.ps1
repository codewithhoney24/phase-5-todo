# Dapr CLI Installation Script for Windows
# Run this script in PowerShell

Write-Host "=========================================="
Write-Host "Dapr CLI Installation"
Write-Host "=========================================="
Write-Host ""

# Set installation path
$daprDir = "C:\dapr"
$daprBin = "$daprDir\bin"

Write-Host "[INFO] Creating directory: $daprBin"
New-Item -ItemType Directory -Force -Path $daprBin | Out-Null

Write-Host "[INFO] Downloading Dapr CLI v1.13.2..."
Write-Host "[INFO] This may take 2-3 minutes..."

try {
    # Download Dapr CLI
    $downloadUrl = "https://github.com/dapr/cli/releases/download/v1.13.2/dapr_windows_amd64.zip"
    $tempZip = "$env:TEMP\dapr.zip"
    
    Invoke-WebRequest -Uri $downloadUrl -OutFile $tempZip -UseBasicParsing
    
    Write-Host "[INFO] Extracting..."
    Expand-Archive -Path $tempZip -DestinationPath $daprBin -Force
    
    Write-Host "[INFO] Cleaning up..."
    Remove-Item $tempZip -Force
    
    Write-Host ""
    Write-Host "=========================================="
    Write-Host "Installation Complete!"
    Write-Host "=========================================="
    Write-Host ""
    Write-Host "Dapr installed to: $daprBin"
    Write-Host ""
    Write-Host "Adding to PATH..."
    
    # Add to user PATH
    $currentPath = [Environment]::GetEnvironmentVariable("Path", "User")
    $newPath = "$currentPath;$daprBin"
    [Environment]::SetEnvironmentVariable("Path", $newPath, "User")
    
    Write-Host ""
    Write-Host "✅ SUCCESS!"
    Write-Host ""
    Write-Host "Next steps:"
    Write-Host "1. Close and reopen PowerShell/Terminal"
    Write-Host "2. Run: dapr --version"
    Write-Host "3. Run: dapr init"
    Write-Host ""
    
} catch {
    Write-Host ""
    Write-Host "[ERROR] Installation failed!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please download manually from:"
    Write-Host "https://github.com/dapr/cli/releases/download/v1.13.2/dapr_windows_amd64.zip"
    Write-Host ""
    Write-Host "Error details: $($_.Exception.Message)"
}
