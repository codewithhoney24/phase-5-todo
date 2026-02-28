# Dapr CLI Installation Script - Auto-detect Latest Version
# Run this script in PowerShell

Write-Host "=========================================="
Write-Host "Dapr CLI Installation (Latest Version)"
Write-Host "=========================================="
Write-Host ""

# Set installation path
$daprDir = "C:\dapr"
$daprBin = "$daprDir\bin"

Write-Host "[INFO] Creating directory: $daprBin"
New-Item -ItemType Directory -Force -Path $daprBin | Out-Null

Write-Host "[INFO] Getting latest Dapr version..."

try {
    # Get latest version from GitHub API
    $latestRelease = Invoke-RestMethod -Uri "https://api.github.com/repos/dapr/cli/releases/latest"
    $version = $latestRelease.tag_name.TrimStart('v')
    $downloadUrl = "https://github.com/dapr/cli/releases/download/v$version/dapr_windows_amd64.zip"
    
    Write-Host "[INFO] Latest version: v$version"
    Write-Host "[INFO] Downloading from: $downloadUrl"
    Write-Host "[INFO] This may take 2-3 minutes..."
    
    # Download Dapr CLI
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
    Write-Host "Or copy this command to your current session:"
    Write-Host "`$env:Path += `";C:\dapr\bin`""
    Write-Host ""
    
} catch {
    Write-Host ""
    Write-Host "[ERROR] Installation failed!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please download manually from:"
    Write-Host "https://github.com/dapr/cli/releases/latest"
    Write-Host ""
    Write-Host "Error details: $($_.Exception.Message)"
}
