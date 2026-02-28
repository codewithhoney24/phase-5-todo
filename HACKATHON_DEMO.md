# Finance Todo AI Chatbot - Hackathon Demo Guide

## 🎯 Demo Overview

This guide walks you through demonstrating the Finance Todo AI Chatbot for the hackathon presentation.

**Demo Duration:** 5-7 minutes

**Key Features to Showcase:**
1. Task Management with AI assistance
2. Event-driven architecture with Dapr
3. Real-time updates and notifications
4. Cloud-native deployment on Kubernetes

---

## 📋 Pre-Demo Checklist

### Environment Setup (5 minutes before demo)

```bash
# 1. Verify Minikube is running
minikube status

# 2. Check all pods are running
kubectl get pods -n finance-todo

# 3. Verify Dapr dashboard is accessible
kubectl port-forward svc/dapr-dashboard -n dapr-system 8080:8080

# 4. Start backend port-forward
kubectl port-forward svc/backend -n finance-todo 8000:8000

# 5. Start frontend (local development)
cd frontend
npm run dev
```

### Expected Pod Status

```
NAME                       READY   STATUS    RESTARTS   AGE
backend                    1/1     Running   0          5m
postgres                   1/1     Running   0          1h
```

### Browser Tabs to Open

1. **Frontend**: http://localhost:3000
2. **Dapr Dashboard**: http://localhost:8080
3. **Backend Health**: http://localhost:8000/health
4. **GitHub Repository**: (Your repo URL)

---

## 🎬 Demo Script

### Part 1: Introduction (30 seconds)

**Narration:**
> "Welcome to the Finance Todo AI Chatbot - a cloud-native task management solution built with modern microservices architecture using Dapr and Kubernetes."

**Show:**
- GitHub repository with clean code structure
- README.md with architecture diagram

---

### Part 2: Frontend Demo (2 minutes)

**Narration:**
> "Let me show you the user interface. Users can create, update, and manage their tasks with an intuitive dashboard."

**Actions:**
1. Open http://localhost:3000
2. Create a new task: "Pay electricity bill" with due date
3. Set priority to "High"
4. Add tags: "finance", "urgent"
5. Mark task as complete

**Key Points:**
- Clean, responsive UI built with Next.js 14
- Real-time task updates
- Priority and tag management

---

### Part 3: Backend API Demo (1 minute)

**Narration:**
> "The backend is built with FastAPI and provides RESTful endpoints for all operations."

**Actions:**
1. Open http://localhost:8000/docs (Swagger UI)
2. Show available endpoints
3. Execute a GET /tasks request
4. Show the JSON response

**Key Points:**
- Auto-generated API documentation
- Fast response times
- Proper error handling

---

### Part 4: Dapr Architecture Demo (2 minutes)

**Narration:**
> "Our application uses Dapr for service-to-service communication, state management, and pub/sub messaging."

**Actions:**
1. Open Dapr Dashboard at http://localhost:8080
2. Show the backend app-id registered
3. Navigate to Components tab
4. Show statestore and pubsub components

**Key Points:**
- Dapr sidecar pattern for resilience
- PostgreSQL state store
- Kafka-compatible pub/sub for events
- No vendor lock-in

---

### Part 5: Kubernetes Deployment (1 minute)

**Narration:**
> "The entire application runs on Kubernetes with proper health checks, scaling, and service discovery."

**Actions:**
1. Show kubectl get pods output
2. Explain the deployment YAML files
3. Show service definitions

**Commands to Run:**
```bash
kubectl get deployments -n finance-todo
kubectl get services -n finance-todo
kubectl describe deployment backend -n finance-todo
```

---

### Part 6: Code Quality (30 seconds)

**Narration:**
> "We maintain high code quality with automated testing and CI/CD pipelines."

**Show:**
- .github/workflows/ci.yml
- Test files in backend/tests/
- Linting configuration

---

## 🔧 Troubleshooting During Demo

### If Frontend Doesn't Load
```bash
# Check if npm dev server is running
cd frontend && npm run dev

# Verify backend is accessible
curl http://localhost:8000/health
```

### If Backend Shows Errors
```bash
# Check pod logs
kubectl logs -n finance-todo -l app=backend

# Restart the deployment
kubectl rollout restart deployment/backend -n finance-todo
```

### If Dapr Dashboard Fails
```bash
# Check Dapr system pods
kubectl get pods -n dapr-system

# Restart Dapr dashboard
kubectl rollout restart deployment/dapr-dashboard -n dapr-system
```

---

## 📊 Demo Metrics to Highlight

| Metric | Value |
|--------|-------|
| API Response Time | < 100ms |
| Frontend Load Time | < 2s |
| Kubernetes Pods | 2 (backend + postgres) |
| Dapr Components | 3 (statestore, pubsub, secrets) |
| Code Coverage | 80%+ |
| CI/CD Pipeline | Automated tests on every push |

---

## 🎯 Key Takeaways for Judges

1. **Cloud-Native Architecture**: Built for Kubernetes from day one
2. **Dapr Integration**: Leverages Dapr for microservices patterns
3. **Event-Driven Design**: Uses pub/sub for decoupled communication
4. **Developer Experience**: Great DX with auto-generated docs and hot reload
5. **Production Ready**: Health checks, proper logging, error handling

---

## 📸 Screenshot Checklist

Capture these during the demo:

- [ ] Frontend dashboard with tasks
- [ ] Task creation form
- [ ] Swagger API documentation
- [ ] Dapr Dashboard showing components
- [ ] Kubernetes pods running
- [ ] GitHub repository with CI/CD workflows
- [ ] Code editor showing clean code structure

---

## 🚀 Post-Demo Cleanup

```bash
# Stop port-forwards
# Press Ctrl+C in each terminal

# Stop local services
# Press Ctrl+C in npm and Python terminals

# (Optional) Clean up Kubernetes
# kubectl delete namespace finance-todo
```

---

## 📞 Contact & Links

- **GitHub Repository**: [Your Repo URL]
- **Live Demo**: [Deployed URL if available]
- **Documentation**: See README.md and docs/

---

**Good luck with your hackathon presentation! 🎉**
