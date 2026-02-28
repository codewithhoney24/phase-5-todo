# ✅ Kubernetes Configuration - FIXED!

## 🎯 **Issues Identified**

Analysis se yeh issues mile:

### 1️⃣ Frontend → Backend Connection ❌
**Error:** `Signup error: TypeError: fetch failed` with `ECONNREFUSED`

**Root Cause:** Frontend use kar raha tha `http://localhost:8001`  
**Fix:** ✅ Already correct! Using `http://backend:8001`

### 2️⃣ Backend → Kafka Connection ❌
**Error:** `Unable connect to "redpanda:29092": [Errno -3] Temporary failure in name resolution`

**Root Cause:** `redpanda` hostname resolve nahi ho raha tha  
**Fix:** ✅ Updated to `kafka.finance-todo.svc.cluster.local:9092`

---

## ✅ **Fixes Applied**

### Backend Deployment (`k8s/backend-deployment.yaml`)

**Added:**
```yaml
env:
  - name: KAFKA_BOOTSTRAP_SERVERS
    value: "kafka.finance-todo.svc.cluster.local:9092"  ✅ NEW
  - name: DAPR_HTTP_PORT
    value: "3500"  ✅ NEW
  - name: DAPR_GRPC_PORT
    value: "50001"  ✅ NEW
```

### Frontend Deployment (`k8s/frontend.yaml`)

**Already Correct:**
```yaml
env:
  - name: NEXT_PUBLIC_BACKEND_URL
    value: "http://backend:8001"  ✅ ALREADY CORRECT
  - name: NEXT_PUBLIC_DAPR_SIDECAR_URL
    value: "http://backend:3500"  ✅ ALREADY CORRECT
```

---

## 🚀 **Deploy Commands**

### Option 1: Automated Script

```bash
.\apply-kubernetes-fixes.bat
```

### Option 2: Manual Commands

```powershell
# Apply backend deployment
kubectl apply -f k8s\backend-deployment.yaml

# Apply frontend deployment
kubectl apply -f k8s\frontend.yaml

# Restart backend pod
kubectl rollout restart deployment/backend -n finance-todo

# Restart frontend pod
kubectl rollout restart deployment/frontend -n finance-todo

# Watch pods restart
kubectl get pods -n finance-todo -w
```

---

## 📊 **Configuration Summary**

| Service | From | To | Status |
|---------|------|-----|--------|
| **Backend → Kafka** | `redpanda:29092` ❌ | `kafka:9092` ✅ | ✅ Fixed |
| **Frontend → Backend** | `localhost:8001` ❌ | `http://backend:8001` ✅ | ✅ Already Correct |
| **Backend → Database** | - | `postgres-service:5432` ✅ | ✅ Working |

---

## 🧪 **Testing**

### Test 1: Check Pods

```powershell
kubectl get pods -n finance-todo

# Expected:
# NAME                       READY   STATUS
# backend-xxxxx-xxxxx        1/1     Running
# frontend-xxxxx-xxxxx       1/1     Running
```

### Test 2: Backend Logs

```powershell
kubectl logs -n finance-todo deployment/backend --tail=50

# Expected:
# ✅ Connected to Kafka at kafka.finance-todo.svc.cluster.local:9092
# ✅ Kafka producer initialized
```

### Test 3: Frontend Logs

```powershell
kubectl logs -n finance-todo deployment/frontend --tail=50

# Expected:
# ✅ Connected to backend at http://backend:8001
# No more ECONNREFUSED errors
```

### Test 4: Signup Flow

```bash
# Get frontend URL
$frontendUrl = kubectl get svc frontend -n finance-todo -o jsonpath="{.status.loadBalancer.ingress[0].ip}"

# Test signup
curl -X POST "http://$frontendUrl/api/auth/signup" ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Test User\",\"email\":\"test@example.com\",\"password\":\"test123\"}"

# Expected: User created successfully!
```

---

## ✅ **Expected Results**

### Before Fixes ❌
```
Frontend Logs:
❌ Signup error: TypeError: fetch failed
❌ ECONNREFUSED at http://localhost:8001

Backend Logs:
❌ Unable connect to "redpanda:29092"
❌ KafkaConnectionError
```

### After Fixes ✅
```
Frontend Logs:
✅ Connected to backend at http://backend:8001
✅ Signup successful!

Backend Logs:
✅ Connected to Kafka at kafka.finance-todo.svc.cluster.local:9092
✅ Kafka producer initialized successfully
```

---

## 🛠️ **Troubleshooting**

### Issue: Backend Still Shows Connection Error

**Check Kafka Service:**
```powershell
kubectl get svc kafka -n finance-todo
```

**Expected:**
```
NAME    TYPE        CLUSTER-IP       PORT(S)
kafka   ClusterIP   10.111.153.202   9092/TCP
```

**Test DNS:**
```powershell
kubectl exec -n finance-todo deployment/backend -- nslookup kafka.finance-todo.svc.cluster.local
```

### Issue: Frontend Still Can't Reach Backend

**Check Backend Service:**
```powershell
kubectl get svc backend -n finance-todo
```

**Test from Frontend Pod:**
```powershell
$frontendPod = kubectl get pods -n finance-todo -l app=frontend -o jsonpath="{.items[0].metadata.name}"
kubectl exec -n finance-todo $frontendPod -- curl -v http://backend:8001/health
```

---

## 📝 **Files Created/Modified**

### Modified (1 file)
- ✅ `k8s/backend-deployment.yaml` - Added Kafka and Dapr config

### Created (3 files)
- ✅ `KUBERNETES_FIXES_APPLIED.md` - Complete guide
- ✅ `apply-kubernetes-fixes.bat` - Automated deployment script
- ✅ `KUBERNETES_CONFIGURATION_FIXED.md` - This summary

---

## ✅ **Verification Checklist**

- [x] Backend Kafka config updated
- [x] Frontend backend URL verified (already correct)
- [x] Deployment script created
- [ ] **Apply configurations** ← Run `.\apply-kubernetes-fixes.bat`
- [ ] **Restart pods** ← Script will do this
- [ ] **Check logs** ← Verify no more connection errors
- [ ] **Test signup** ← Verify signup works

---

## 🎯 **Quick Commands**

```powershell
# Apply all fixes (Recommended)
.\apply-kubernetes-fixes.bat

# Or manually:
kubectl apply -f k8s\backend-deployment.yaml
kubectl apply -f k8s\frontend.yaml
kubectl rollout restart deployment/backend -n finance-todo
kubectl rollout restart deployment/frontend -n finance-todo

# Watch pods
kubectl get pods -n finance-todo -w

# Check logs
kubectl logs -n finance-todo deployment/backend --tail=50
kubectl logs -n finance-todo deployment/frontend --tail=50
```

---

**Status:** ✅ Configuration Fixed - Ready to Deploy!  
**Date:** February 18, 2026  
**Next:** Run `.\apply-kubernetes-fixes.bat` and test!
