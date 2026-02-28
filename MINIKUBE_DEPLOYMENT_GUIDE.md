# Minikube Deployment Guide

## Prerequisites
- Minikube v1.38.0+ (already installed)
- kubectl v1.35.0+ (already installed)
- Docker Desktop (for building images)
- Dapr CLI

## Step 1: Fix Docker Desktop First

Docker Desktop ko manually start karein:
1. System tray mein Docker Desktop icon par right-click karein
2. "Start Docker Desktop" select karein
3. Wait karein jab tak whale icon stable na ho jaye

Verify Docker:
```powershell
docker ps
```

## Step 2: Build Docker Images

```powershell
# Backend image
docker build -t financetodoaichatbot-backend:latest ./backend

# Frontend image
docker build -t financetodoaichatbot-frontend:latest ./frontend
```

## Step 3: Start Minikube

```powershell
minikube start --memory=4096 --cpus=2
```

## Step 4: Install Dapr on Minikube

```powershell
dapr init -k
```

## Step 5: Deploy All Services

```powershell
# Create namespace
kubectl apply -f k8s/namespace.yaml

# Deploy all services
kubectl apply -f k8s/postgres.yaml
kubectl apply -f k8s/redpanda.yaml
kubectl apply -f k8s/backend.yaml
kubectl apply -f k8s/frontend.yaml
kubectl apply -f k8s/dapr-components.yaml
```

## Step 6: Verify Deployment

```powershell
# Check all pods
kubectl get pods -n finance-todo

# Check services
kubectl get svc -n finance-todo

# View backend logs
kubectl logs -n finance-todo -l app=backend

# View frontend logs
kubectl logs -n finance-todo -l app=frontend
```

## Step 7: Port Forwarding

```powershell
# Frontend (in one terminal)
kubectl port-forward -n finance-todo svc/frontend 3000:3000

# Backend (in another terminal)
kubectl port-forward -n finance-todo svc/backend 8001:8001

# Redpanda Console (in another terminal)
kubectl port-forward -n finance-todo svc/redpanda-console 8080:8080
```

## Step 8: Access Applications

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8001
- **Redpanda Console:** http://localhost:8080
- **PostgreSQL:** ClusterIP (internal only)

## Quick Deploy Script

Simply run:
```powershell
.\deploy-minikube.bat
```

## Troubleshooting

### Docker Desktop not starting
1. Restart your computer
2. Check if Hyper-V is enabled: `Get-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V`
3. Enable Hyper-V if needed and reboot

### Minikube not starting
```powershell
minikube delete
minikube start --driver=docker --memory=4096 --cpus=2
```

### Pods not starting
```powershell
# Check pod status
kubectl describe pod -n finance-todo <pod-name>

# Check events
kubectl get events -n finance-todo --sort-by='.lastTimestamp'
```

### Dapr not working
```powershell
# Check Dapr pods
kubectl get pods -n dapr-system

# Reinitialize Dapr
dapr uninstall -k
dapr init -k
```

## Cleanup

```powershell
minikube stop
# OR
minikube delete
```
