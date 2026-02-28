# Finance Todo AI Chatbot - Complete Setup

## ✅ Files Created

### Kubernetes Manifests (`k8s/` directory)
1. `namespace.yaml` - Finance-todo namespace
2. `postgres.yaml` - PostgreSQL database with persistent storage
3. `redpanda.yaml` - Redpanda (Kafka) + Console
4. `backend.yaml` - Backend API with Dapr sidecar
5. `frontend.yaml` - Next.js frontend
6. `dapr-components.yaml` - Dapr Kafka pubsub aur bindings

### Deployment Scripts
1. `deploy-minikube.bat` - One-click Minikube deployment
2. `MINIKUBE_DEPLOYMENT_GUIDE.md` - Complete guide

---

## 🔧 Current Issue

**Docker Desktop 500 Internal Server Error** de raha hai. Isko fix karne ke liye:

### Option 1: Docker Desktop Repair
```powershell
# 1. Docker Desktop completely band karein
taskkill /F /IM "Docker Desktop.exe"
taskkill /F /IM "com.docker.*"

# 2. Docker Settings reset karein (optional)
# Docker Desktop icon > Settings > Reset > Reset to factory defaults

# 3. Computer restart karein

# 4. Docker Desktop wapas start karein
```

### Option 2: WSL2 Backend Check
```powershell
# WSL2 installed hai?
wsl --list --verbose

# Agar nahi hai, toh install karein:
wsl --install -d Ubuntu

# WSL2 set karein default:
wsl --set-default-version 2
```

### Option 3: Hyper-V Enable karein
```powershell
# PowerShell as Administrator run karein:
Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V -All

# Restart computer
```

---

## 🚀 Jab Docker Theek Ho Jaye

### Quick Start (Minikube)

```powershell
# 1. Build images
docker build -t financetodoaichatbot-backend:latest ./backend
docker build -t financetodoaichatbot-frontend:latest ./frontend

# 2. Start Minikube
minikube start --memory=4096 --cpus=2

# 3. Init Dapr
dapr init -k

# 4. Deploy everything
.\deploy-minikube.bat

# 5. Port forwarding (3 terminals)
kubectl port-forward -n finance-todo svc/frontend 3000:3000
kubectl port-forward -n finance-todo svc/backend 8001:8001
kubectl port-forward -n finance-todo svc/redpanda-console 8080:8080
```

### Access URLs
- **Frontend:** http://localhost:3000
- **Backend:** http://localhost:8001
- **Redpanda Console:** http://localhost:8080

---

## 📋 Verification Commands

```powershell
# Check Minikube status
minikube status

# Check all pods
kubectl get pods -n finance-todo

# Check backend logs
kubectl logs -n finance-todo -l app=backend -f

# Check frontend logs
kubectl logs -n finance-todo -l app=frontend -f

# Check Dapr components
kubectl get components -n finance-todo

# Check Dapr sidecars
kubectl get pods -n finance-todo -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.metadata.annotations.dapr\.io/sidecar-version}{"\n"}{end}'
```

---

## 🐛 Troubleshooting

### Docker Desktop 500 Error
1. Computer restart karein
2. Docker Desktop reinstall karein
3. WSL2 backend use karein

### Minikube Start Nahi Ho Raha
```powershell
minikube delete
minikube start --driver=docker --memory=4096 --cpus=2 --force
```

### Pods Ready Nahi Ho Rahe
```powershell
# Describe pod for details
kubectl describe pod -n finance-todo <pod-name>

# Check events
kubectl get events -n finance-todo --sort-by='.lastTimestamp'
```

### Dapr Sidecar Inject Nahi Ho Raha
```powershell
# Dapr reinstall karein
dapr uninstall -k
dapr init -k

# Check Dapr pods
kubectl get pods -n dapr-system
```

---

## 📁 Project Structure

```
D:\Finance Todo AI Chatbot\
├── k8s/
│   ├── namespace.yaml
│   ├── postgres.yaml
│   ├── redpanda.yaml
│   ├── backend.yaml
│   ├── frontend.yaml
│   └── dapr-components.yaml
├── deploy-minikube.bat
├── MINIKUBE_DEPLOYMENT_GUIDE.md
├── docker-compose.yml
└── README.md
```

---

## ✨ Next Steps

1. **Docker Desktop fix karein** (restart computer)
2. **Images build karein**
3. **Minikube start karein**
4. **Deploy karein** (`.\deploy-minikube.bat`)
5. **Access karein** http://localhost:3000

---

## Contact/Help

Agar koi issue ho toh:
1. Docker logs check karein: Docker Desktop > Troubleshoot > Logs
2. Minikube logs: `minikube logs`
3. Kubernetes events: `kubectl get events -A`
