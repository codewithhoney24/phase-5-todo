# Finance Todo AI Chatbot - Deployment Guide

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Local Development](#local-development)
3. [Docker Deployment](#docker-deployment)
4. [Kubernetes Deployment (Minikube)](#kubernetes-deployment-minikube)
5. [Production Deployment (Oracle OKE)](#production-deployment-oracle-oke)
6. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

| Software | Version | Purpose |
|----------|---------|---------|
| Node.js | 18+ | Frontend development |
| Python | 3.11+ | Backend development |
| Docker | 24+ | Containerization |
| kubectl | 1.28+ | Kubernetes CLI |
| Minikube | 1.32+ | Local Kubernetes |
| Dapr CLI | 1.11+ | Dapr runtime |

### Optional Software

| Software | Purpose |
|----------|---------|
| Helm | Package management for K8s |
| k9s | Terminal UI for Kubernetes |
| Postman | API testing |

---

## Local Development

### 1. Clone Repository

```bash
git clone <repository-url>
cd finance-todo-ai-chatbot
```

### 2. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Set environment variables
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/financetodo"
export DAPR_ENABLED="false"
export OPENAI_API_KEY="your-api-key"
export AUTH_SECRET="your-secret-key"

# Run backend
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Frontend Setup

```bash
# Navigate to frontend directory (new terminal)
cd frontend

# Install dependencies
npm install

# Set environment variables
export NEXT_PUBLIC_BACKEND_URL="http://localhost:8000"

# Run development server
npm run dev
```

### 4. Database Setup

```bash
# Start PostgreSQL (Docker)
docker run -d \
  --name postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=financetodo \
  -p 5432:5432 \
  postgres:15

# Run migrations (if any)
# python backend/migrations/upgrade.py
```

### 5. Access Services

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Docs | http://localhost:8000/docs |
| Health Check | http://localhost:8000/health |

---

## Docker Deployment

### 1. Build Images

```bash
# Build backend image
docker build -f Dockerfile.backend -t financetodoaichatbot-backend:latest .

# Build frontend image
docker build -f Dockerfile.frontend -t financetodoaichatbot-frontend:latest .
```

### 2. Run with Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

### 3. Docker Compose Services

```yaml
services:
  postgres:
    image: postgres:15
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: financetodo

  backend:
    build:
      context: .
      dockerfile: Dockerfile.backend
    ports:
      - "8000:8000"
    environment:
      DATABASE_URL: postgresql://postgres:postgres@postgres:5432/financetodo
    depends_on:
      - postgres

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      NEXT_PUBLIC_BACKEND_URL: http://backend:8000
    depends_on:
      - backend
```

---

## Kubernetes Deployment (Minikube)

### 1. Start Minikube

```bash
# Start Minikube with sufficient resources
minikube start --memory=4096 --cpus=2

# Verify cluster is running
kubectl cluster-info
```

### 2. Install Dapr

```bash
# Initialize Dapr on Kubernetes
dapr init -k

# Verify Dapr installation
kubectl get pods -n dapr-system
```

### 3. Create Namespace

```bash
kubectl create namespace finance-todo
```

### 4. Deploy PostgreSQL

```bash
kubectl apply -f k8s/postgres.yaml -n finance-todo

# Wait for PostgreSQL to be ready
kubectl wait --for=condition=ready pod -l app=postgres -n finance-todo --timeout=120s
```

### 5. Deploy Backend

```bash
# Apply backend deployment
kubectl apply -f k8s/backend-simple.yaml -n finance-todo

# Wait for backend to be ready
kubectl wait --for=condition=ready pod -l app=backend -n finance-todo --timeout=120s
```

### 6. Deploy Frontend

```bash
# Build and load frontend image
docker build -f frontend/Dockerfile -t financetodoaichatbot-frontend:latest .
minikube image load financetodoaichatbot-frontend:latest

# Apply frontend deployment
kubectl apply -f k8s/frontend.yaml -n finance-todo
```

### 7. Access Services

```bash
# Port-forward frontend
kubectl port-forward svc/frontend -n finance-todo 3000:3000

# Port-forward backend
kubectl port-forward svc/backend -n finance-todo 8000:8000

# Port-forward Dapr dashboard
kubectl port-forward svc/dapr-dashboard -n dapr-system 8080:8080
```

### 8. Verify Deployment

```bash
# Check all pods
kubectl get pods -n finance-todo

# Check all services
kubectl get services -n finance-todo

# View backend logs
kubectl logs -l app=backend -n finance-todo
```

---

## Production Deployment (Oracle OKE)

### Prerequisites

- Oracle Cloud Infrastructure (OCI) account
- OCI CLI installed and configured
- OKE cluster created (Always Free Tier)
- Container Registry (OCIR) setup

### 1. Configure OCI CLI

```bash
# Configure OCI CLI
oci setup config

# Verify configuration
oci iam compartment list
```

### 2. Create OKE Cluster (Always Free)

```bash
# Create cluster via OCI Console or CLI
oci ce cluster create \
  --compartment-id <compartment-ocid> \
  --name finance-todo-cluster \
  --kubernetes-version v1.28.5 \
  --options '{"serviceLbSubnetIds": [], "skip-source-security-list": false}'
```

### 3. Configure kubectl

```bash
# Generate kubeconfig
oci ce cluster create-kubeconfig \
  --cluster-id <cluster-ocid> \
  --file $HOME/.kube/config \
  --region <region>

# Verify connection
kubectl get nodes
```

### 4. Build and Push Images

```bash
# Login to OCIR
docker login -u <oci-username> -p <auth-token> <region>.ocir.io

# Tag images
docker tag financetodoaichatbot-backend:latest <region>.ocir.io/<namespace>/financetodoaichatbot-backend:latest
docker tag financetodoaichatbot-frontend:latest <region>.ocir.io/<namespace>/financetodoaichatbot-frontend:latest

# Push images
docker push <region>.ocir.io/<namespace>/financetodoaichatbot-backend:latest
docker push <region>.ocir.io/<namespace>/financetodoaichatbot-frontend:latest
```

### 5. Create Kubernetes Secrets

```bash
# Create image pull secret
kubectl create secret docker-registry ocir-secret \
  --docker-server=<region>.ocir.io \
  --docker-username=<oci-username> \
  --docker-password=<auth-token> \
  --docker-email=<email> \
  -n finance-todo

# Create application secrets
kubectl create secret generic backend-secrets \
  --from-literal=DATABASE_URL='<connection-string>' \
  --from-literal=JWT_SECRET='<secret>' \
  --from-literal=OPENAI_API_KEY='<key>' \
  -n finance-todo
```

### 6. Deploy to OKE

```bash
# Update deployment YAML with OCIR images
# Apply all manifests
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/postgres.yaml
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/frontend.yaml

# Verify deployment
kubectl get all -n finance-todo
```

### 7. Configure Load Balancer

```bash
# Create LoadBalancer service
kubectl apply -f k8s/frontend-lb.yaml -n finance-todo

# Get external IP
kubectl get svc frontend -n finance-todo
```

### 8. Setup Monitoring

```bash
# Install Prometheus (optional)
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm install prometheus prometheus-community/kube-prometheus-stack -n monitoring

# Access Grafana
kubectl port-forward svc/prometheus-grafana -n monitoring 3001:80
```

---

## Troubleshooting

### Common Issues

#### 1. Pod Not Starting

```bash
# Check pod status
kubectl describe pod <pod-name> -n finance-todo

# Check logs
kubectl logs <pod-name> -n finance-todo

# Check events
kubectl get events -n finance-todo --sort-by='.lastTimestamp'
```

#### 2. ImagePullBackOff

```bash
# Verify image exists
docker images | grep financetodo

# Check image pull secret
kubectl get secrets -n finance-todo

# Verify image name in deployment
kubectl get deployment <deployment-name> -n finance-todo -o yaml
```

#### 3. Connection Refused

```bash
# Check service exists
kubectl get svc -n finance-todo

# Test connectivity from within cluster
kubectl run test --rm -it --image=busybox --restart=Never -- wget -qO- http://backend:8000/health

# Check network policies
kubectl get networkpolicy -n finance-todo
```

#### 4. Dapr Sidecar Issues

```bash
# Check Dapr components
kubectl get daprcomponents -n finance-todo

# Check Dapr configuration
kubectl get configurations.dapr.io -n finance-todo

# Restart Dapr sidecar
kubectl delete pod <pod-name> -n finance-todo
```

#### 5. Database Connection Issues

```bash
# Test database connectivity
kubectl run test-db --rm -it --image=postgres:15 --restart=Never -- psql -h postgres -U postgres -d financetodo

# Check PostgreSQL logs
kubectl logs -l app=postgres -n finance-todo
```

### Debug Commands

```bash
# Get all resources in namespace
kubectl get all -n finance-todo

# Describe deployment
kubectl describe deployment <name> -n finance-todo

# Get pod YAML
kubectl get pod <pod-name> -n finance-todo -o yaml

# Execute into pod
kubectl exec -it <pod-name> -n finance-todo -- /bin/sh

# Check resource usage
kubectl top pods -n finance-todo
```

### Recovery Procedures

#### Restart All Services

```bash
kubectl rollout restart deployment -n finance-todo
```

#### Rollback Deployment

```bash
kubectl rollout undo deployment/<name> -n finance-todo
```

#### Delete and Recreate Namespace

```bash
kubectl delete namespace finance-todo
kubectl create namespace finance-todo
kubectl apply -f k8s/ -n finance-todo
```

---

## Environment Variables Reference

### Backend

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| DATABASE_URL | Yes | - | PostgreSQL connection string |
| DAPR_ENABLED | No | true | Enable Dapr integration |
| DAPR_HTTP_PORT | No | 3500 | Dapr HTTP port |
| DAPR_GRPC_PORT | No | 50001 | Dapr gRPC port |
| OPENAI_API_KEY | No | - | OpenAI API key |
| AUTH_SECRET | Yes | - | JWT signing secret |
| LOG_LEVEL | No | info | Logging level |

### Frontend

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| NEXT_PUBLIC_BACKEND_URL | Yes | - | Backend API URL |
| NEXT_PUBLIC_DAPR_SIDECAR_URL | No | - | Dapr sidecar URL |
| NODE_ENV | No | production | Environment mode |

---

## Health Check Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| /health | GET | Basic health check |
| /ready | GET | Readiness probe |
| /live | GET | Liveness probe |
| /api/v1/health | GET | API health check |

---

## Support

For issues and questions:
- GitHub Issues: [Create an issue]
- Documentation: See README.md
- Architecture: See ARCHITECTURE.md

---

**Last Updated**: February 2026
**Version**: 1.0.0
