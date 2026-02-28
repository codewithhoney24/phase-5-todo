# Dapr Runtime Installation Script
# Downloads and installs Dapr runtime components manually

Write-Host "=========================================="
Write-Host "Dapr Runtime Installation"
Write-Host "=========================================="
Write-Host ""

try {
    # Get latest runtime version
    Write-Host "[INFO] Getting latest Dapr runtime version..."
    $latestRelease = Invoke-RestMethod -Uri "https://api.github.com/repos/dapr/dapr/releases/latest"
    $version = $latestRelease.tag_name.TrimStart('v')
    Write-Host "[INFO] Latest runtime version: v$version"
    
    # Set installation paths
    $daprDir = "C:\dapr"
    $daprBin = "$daprDir\bin"
    $daprRuntime = "$daprDir\runtime"
    
    # Create directories
    Write-Host "[INFO] Creating directories..."
    New-Item -ItemType Directory -Force -Path $daprRuntime | Out-Null
    New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.dapr" | Out-Null
    
    # Download Dapr runtime (daprd)
    Write-Host "[INFO] Downloading Dapr runtime (daprd)..."
    $runtimeUrl = "https://github.com/dapr/dapr/releases/download/v$version/dapr_runtime_v$version_windows_amd64.zip"
    $tempZip = "$env:TEMP\dapr_runtime.zip"
    
    Invoke-WebRequest -Uri $runtimeUrl -OutFile $tempZip -UseBasicParsing
    
    Write-Host "[INFO] Extracting runtime..."
    Expand-Archive -Path $tempZip -DestinationPath $daprRuntime -Force
    
    # Copy daprd to bin
    Write-Host "[INFO] Installing daprd..."
    Copy-Item "$daprRuntime\daprd.exe" "$daprBin\" -Force
    
    # Download placement service
    Write-Host "[INFO] Downloading placement service..."
    Copy-Item "$daprRuntime\placement.exe" "$daprBin\" -Force
    
    Write-Host "[INFO] Cleaning up..."
    Remove-Item $tempZip -Force
    
    # Create .dapr configuration
    Write-Host "[INFO] Creating Dapr configuration..."
    $daprConfig = @"
{
    "runtimeVersion": "v$version",
    "dockerNetwork": "",
    "logLevel": "info",
    "daprHTTPPort": "3500",
    "daprGRPCPort": "50001"
}
"@
    $daprConfig | Out-File "$env:USERPROFILE\.dapr\config.json" -Encoding utf8
    
    Write-Host ""
    Write-Host "=========================================="
    Write-Host "✅ Dapr Runtime Installation Complete!"
    Write-Host "=========================================="
    Write-Host ""
    Write-Host "Runtime version: v$version"
    Write-Host "Installation path: $daprRuntime"
    Write-Host ""
    Write-Host "Next steps:"
    Write-Host "1. Close and reopen terminal"
    Write-Host "2. Run: dapr run --app-id test -- python --version"
    Write-Host ""
    
} catch {
    Write-Host ""
    Write-Host "[ERROR] Installation failed!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Error: $($_.Exception.Message)"
    Write-Host ""
    Write-Host "Alternative: Use Docker to run Dapr"
    Write-Host "  docker run -d -p 3500:3500 -p 50001:50001 daprio/daprd:latest"
}
