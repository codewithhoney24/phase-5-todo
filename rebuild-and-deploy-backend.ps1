# Backend Docker Image Rebuild and Deploy Script
# Optimized for Minikube deployment

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Finance Todo Backend - Rebuild & Deploy" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Configuration
$IMAGE_NAME = "finance-todo-backend"
$IMAGE_TAG = "v2.0"
$BACKEND_DIR = "D:\Finance Todo AI Chatbot\backend"

# Step 1: Navigate to backend directory
Write-Host "[1/8] Navigating to backend directory..." -ForegroundColor Yellow
Set-Location $BACKEND_DIR
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Failed to navigate to $BACKEND_DIR" -ForegroundColor Red
    exit 1
}
Write-Host "      Done: $BACKEND_DIR" -ForegroundColor Green
Write-Host ""

# Step 2: Check Minikube status
Write-Host "[2/8] Checking Minikube status..." -ForegroundColor Yellow
$minikubeStatus = minikube status 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "WARNING: Minikube may not be running. Starting Minikube..." -ForegroundColor Yellow
    minikube start
} else {
    Write-Host "      Minikube is running" -ForegroundColor Green
}
Write-Host ""

# Step 3: Build optimized Docker image
Write-Host "[3/8] Building optimized Docker image..." -ForegroundColor Yellow
Write-Host "      This may take 2-3 minutes on first build..." -ForegroundColor Gray
docker build -t "$($IMAGE_NAME):$($IMAGE_TAG)" .
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Docker build failed" -ForegroundColor Red
    exit 1
}
Write-Host "      Build completed successfully" -ForegroundColor Green
Write-Host ""

# Step 4: Display image size
Write-Host "[4/8] Checking image size..." -ForegroundColor Yellow
docker images "$($IMAGE_NAME):$($IMAGE_TAG)" --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"
Write-Host ""

# Step 5: Load image to Minikube
Write-Host "[5/8] Loading image to Minikube..." -ForegroundColor Yellow
minikube image load "$($IMAGE_NAME):$($IMAGE_TAG)"
if ($LASTEXITCODE -ne 0) {
    Write-Host "WARNING: minikube image load failed, trying alternative method..." -ForegroundColor Yellow
    
    # Alternative: Use docker-env
    Write-Host "      Using docker-env method..." -ForegroundColor Gray
    minikube -p minikube docker-env --shell powershell | Invoke-Expression
    
    Write-Host "      Rebuilding in Minikube Docker environment..." -ForegroundColor Gray
    docker build -t "$($IMAGE_NAME):$($IMAGE_TAG)" .
    
    # Reset environment
    $env:DOCKER_HOST = ""
    $env:DOCKER_TLS_VERIFY = ""
    $env:DOCKER_CERT_PATH = ""
}
Write-Host "      Image loaded to Minikube" -ForegroundColor Green
Write-Host ""

# Step 6: Verify image in Minikube
Write-Host "[6/8] Verifying image in Minikube..." -ForegroundColor Yellow
minikube image list | Select-String $IMAGE_NAME
Write-Host ""

# Step 7: Update Kubernetes deployment
Write-Host "[7/8] Updating Kubernetes deployment..." -ForegroundColor Yellow
kubectl set image deployment/backend-deployment backend="$($IMAGE_NAME):$($IMAGE_TAG)"
if ($LASTEXITCODE -ne 0) {
    Write-Host "WARNING: kubectl set image failed. Manual update may be required." -ForegroundColor Yellow
}
Write-Host ""

# Step 8: Restart and monitor deployment
Write-Host "[8/8] Restarting deployment and monitoring..." -ForegroundColor Yellow
kubectl rollout restart deployment/backend-deployment
Write-Host "      Waiting for rollout to complete (timeout: 120s)..." -ForegroundColor Gray
kubectl rollout status deployment/backend-deployment --timeout=120s
Write-Host ""

# Display final status
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Deployment Status:" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
kubectl get pods -l app=backend -o wide
Write-Host ""

# Check if pod is ready
$readyPods = kubectl get pods -l app=backend -o jsonpath='{.items[*].status.containerStatuses[*].ready}'
if ($readyPods -contains "true") {
    Write-Host "SUCCESS: Backend deployment is ready!" -ForegroundColor Green
} else {
    Write-Host "WARNING: Pod may still be starting. Check status with:" -ForegroundColor Yellow
    Write-Host "         kubectl get pods -l app=backend" -ForegroundColor Gray
    Write-Host "         kubectl logs -l app=backend" -ForegroundColor Gray
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Quick Commands:" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Check pods:     kubectl get pods -l app=backend" -ForegroundColor White
Write-Host "  View logs:      kubectl logs -l app=backend --tail=50" -ForegroundColor White
Write-Host "  Port forward:   kubectl port-forward svc/backend-service 8001:8001" -ForegroundColor White
Write-Host ""
