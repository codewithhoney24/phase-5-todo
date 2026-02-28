# 🚀 Kubernetes Configuration Fixes - Complete Guide

## ✅ **Issues Identified & Fixed**

### Issue 1: Backend Kafka Configuration ❌ → ✅
**Problem:** Backend couldn't find Kafka (was looking for `redpanda:29092`)  
**Fix:** Updated to `kafka.finance-todo.svc.cluster.local:9092`

**File:** `k8s/backend-deployment.yaml`

```yaml
env:
  - name: KAFKA_BOOTSTRAP_SERVERS
    value: "kafka.finance-todo.svc.cluster.local:9092"  ✅ FIXED
```

### Issue 2: Frontend Backend URL ✅ (Already Correct)
**Status:** Already configured correctly!

```yaml
env:
  - name: NEXT_PUBLIC_BACKEND_URL
    value: "http://backend:8001"  ✅ CORRECT
```

---

## 📝 **What Was Changed**

### Backend Deployment (`k8s/backend-deployment.yaml`)

**Added Environment Variables:**
```yaml
- name: KAFKA_BOOTSTRAP_SERVERS
  value: "kafka.finance-todo.svc.cluster.local:9092"
- name: DAPR_HTTP_PORT
  value: "3500"
- name: DAPR_GRPC_PORT
  value: "50001"
```

---

## 🚀 **Deploy the Fixes**

### Step 1: Apply Updated Configurations

```powershell
# Navigate to project directory
cd "D:\Finance Todo AI Chatbot"

# Apply backend deployment
kubectl apply -f k8s/backend-deployment.yaml

# Apply frontend deployment (already correct, but apply to be sure)
kubectl apply -f k8s/frontend.yaml

# Apply Dapr components (already correct)
kubectl apply -f dapr/components/

# Apply Dapr subscriptions
kubectl apply -f dapr/subscriptions/
```

### Step 2: Restart Pods

```powershell
# Restart backend pod
kubectl rollout restart deployment/backend -n finance-todo

# Restart frontend pod
kubectl rollout restart deployment/frontend -n finance-todo

# Watch pods restart
kubectl get pods -n finance-todo -w
```

### Step 3: Verify Deployments

```powershell
# Check backend pod
kubectl get pods -n finance-todo -l app=backend

# Check frontend pod
kubectl get pods -n finance-todo -l app=frontend

# Check backend logs
kubectl logs -n finance-todo deployment/backend --tail=50

# Check frontend logs
kubectl logs -n finance-todo deployment/frontend --tail=50
```

---

## ✅ **Expected Results**

### Backend Logs Should Show:
```
✅ Connected to Kafka at kafka.finance-todo.svc.cluster.local:9092
✅ Dapr sidecar available at http://127.0.0.1:3500
✅ Kafka producer initialized successfully
```

### Frontend Logs Should Show:
```
✅ Connected to backend at http://backend:8001
✅ API calls successful
```

---

## 🧪 **Testing**

### Test 1: Frontend to Backend Connectivity

```powershell
# Get frontend pod name
$frontendPod = kubectl get pods -n finance-todo -l app=frontend -o jsonpath="{.items[0].metadata.name}"

# Exec into frontend pod and test backend connection
kubectl exec -n finance-todo $frontendPod -- curl -v http://backend:8001/health

# Expected: HTTP 200 OK with health check response
```

### Test 2: Backend to Kafka Connectivity

```powershell
# Get backend pod name
$backendPod = kubectl get pods -n finance-todo -l app=backend -o jsonpath="{.items[0].metadata.name}"

# Exec into backend pod and test Kafka connection
kubectl exec -n finance-todo $backendPod -- python -c "
from kafka import KafkaProducer
producer = KafkaProducer(bootstrap_servers='kafka.finance-todo.svc.cluster.local:9092')
print('✅ Kafka connection successful!')
"

# Expected: ✅ Kafka connection successful!
```

### Test 3: Signup Flow

```powershell
# Get frontend service URL
$frontendUrl = kubectl get svc frontend -n finance-todo -o jsonpath="{.status.loadBalancer.ingress[0].ip}"

# Test signup
curl -X POST "http://$frontendUrl/api/auth/signup" ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Test User\",\"email\":\"test@example.com\",\"password\":\"test123\"}"

# Expected: User created successfully with token
```

---

## 🛠️ **Troubleshooting**

### Issue: Backend Still Can't Connect to Kafka

**Check Service:**
```powershell
kubectl get svc kafka -n finance-todo
```

**Expected:**
```
NAME    TYPE        CLUSTER-IP       PORT(S)
kafka   ClusterIP   10.111.153.202   9092/TCP
```

**Test DNS Resolution:**
```powershell
kubectl exec -n finance-todo deployment/backend -- nslookup kafka.finance-todo.svc.cluster.local
```

### Issue: Frontend Still Can't Reach Backend

**Check Service:**
```powershell
kubectl get svc backend -n finance-todo
```

**Expected:**
```
NAME     TYPE        CLUSTER-IP     PORT(S)
backend  ClusterIP   10.xxx.xxx.xxx 8001/TCP
```

**Test from Frontend Pod:**
```powershell
$frontendPod = kubectl get pods -n finance-todo -l app=frontend -o jsonpath="{.items[0].metadata.name}"
kubectl exec -n finance-todo $frontendPod -- curl -v http://backend:8001/health
```

---

## 📊 **Configuration Summary**

| Component | Configuration | Status |
|-----------|---------------|--------|
| **Backend → Kafka** | `kafka.finance-todo.svc.cluster.local:9092` | ✅ Fixed |
| **Frontend → Backend** | `http://backend:8001` | ✅ Correct |
| **Backend → Database** | `postgres-service.finance-todo-app.svc.cluster.local:5432` | ✅ Working |
| **Dapr Sidecar** | `http://localhost:3500` | ⏳ Optional |

---

## ✅ **Verification Checklist**

- [x] Backend deployment updated with Kafka config
- [x] Frontend deployment verified (already correct)
- [ ] **Apply configurations** ← Do this now
- [ ] **Restart pods** ← Do this now
- [ ] **Test connectivity** ← Do this now
- [ ] **Test signup flow** ← Do this now

---

## 🎯 **Quick Commands**

```powershell
# Apply all fixes
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/frontend.yaml
kubectl rollout restart deployment/backend -n finance-todo
kubectl rollout restart deployment/frontend -n finance-todo

# Watch pods
kubectl get pods -n finance-todo -w

# Check logs
kubectl logs -n finance-todo deployment/backend --tail=50
kubectl logs -n finance-todo deployment/frontend --tail=50
```

---

**Status:** ✅ Configuration Fixed  
**Next:** Apply and test!
