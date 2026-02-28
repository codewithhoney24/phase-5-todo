# Finance Todo AI Chatbot - System Architecture

## 🏗️ Architecture Overview

The Finance Todo AI Chatbot is built using a cloud-native microservices architecture with Dapr (Distributed Application Runtime) for service-to-service communication, state management, and event-driven messaging.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           Kubernetes Cluster                             │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │                    finance-todo namespace                        │    │
│  │                                                                  │    │
│  │  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │    │
│  │  │   Frontend   │    │   Backend    │    │  PostgreSQL  │       │    │
│  │  │  (Next.js)   │───▶│  (FastAPI)   │───▶│   Database   │       │    │
│  │  │  Port 3000   │    │  Port 8000   │    │   Port 5432  │       │    │
│  │  └──────────────┘    └──────┬───────┘    └──────────────┘       │    │
│  │                             │                                     │    │
│  │                    ┌────────▼────────┐                           │    │
│  │                    │  Dapr Sidecar   │                           │    │
│  │                    │   (daprd)       │                           │    │
│  │                    │  Port 3500/50001│                           │    │
│  │                    └────────┬────────┘                           │    │
│  │                             │                                     │    │
│  │         ┌───────────────────┼───────────────────┐                │    │
│  │         │                   │                   │                │    │
│  │  ┌──────▼──────┐    ┌──────▼──────┐    ┌──────▼──────┐          │    │
│  │  │   State     │    │   Pub/Sub   │    │   Secrets   │          │    │
│  │  │   Store     │    │  (Kafka)    │    │   Store     │          │    │
│  │  │ (PostgreSQL)│    │             │    │ (K8s Secrets)│         │    │
│  │  └─────────────┘    └─────────────┘    └─────────────┘          │    │
│  │                                                                  │    │
│  └─────────────────────────────────────────────────────────────────┘    │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │                    dapr-system namespace                        │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │    │
│  │  │   Dapr       │  │   Dapr       │  │   Dapr       │          │    │
│  │  │  Dashboard   │  │  Operator    │  │  Placement   │          │    │
│  │  │  Port 8080   │  │              │  │   Server     │          │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘          │    │
│  └─────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 📦 Component Architecture

### 1. Frontend Service (Next.js)

**Technology Stack:**
- Framework: Next.js 14 (App Router)
- UI Library: React 19
- Styling: Tailwind CSS 4
- State Management: React Context API
- HTTP Client: Fetch API

**Responsibilities:**
- User interface rendering
- User authentication flow
- Task CRUD operations
- Real-time updates via polling
- Responsive design for all devices

**Deployment:**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend
  namespace: finance-todo
spec:
  replicas: 2
  template:
    spec:
      containers:
      - name: frontend
        image: financetodoaichatbot-frontend:latest
        ports:
        - containerPort: 3000
```

---

### 2. Backend Service (FastAPI)

**Technology Stack:**
- Framework: FastAPI
- Language: Python 3.11
- ORM: SQLAlchemy
- Authentication: JWT (PyJWT)
- Validation: Pydantic

**Responsibilities:**
- RESTful API endpoints
- Business logic implementation
- Database operations
- Event publishing via Dapr
- AI integration (OpenAI)

**Key Modules:**
```
backend/
├── main.py              # Application entry point
├── api/
│   ├── auth.py         # Authentication endpoints
│   ├── tasks.py        # Task CRUD endpoints
│   └── chat.py         # AI chat endpoints
├── models/
│   ├── task.py         # Task database model
│   └── user.py         # User database model
├── services/
│   ├── kafka_producer.py  # Dapr event publishing
│   └── ai_service.py      # AI integration
└── actors/
    └── reminder_actor.py  # Dapr Actor for reminders
```

---

### 3. Dapr Sidecar (daprd)

**Purpose:** Provides microservices building blocks without vendor lock-in.

**Components:**

#### State Store (PostgreSQL)
```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: statestore
spec:
  type: state.postgresql
  metadata:
  - name: connectionString
    value: "postgresql://postgres:postgres@postgres:5432/financetodo"
```

#### Pub/Sub (Kafka-compatible)
```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kafka-pubsub
spec:
  type: pubsub.kafka
  metadata:
  - name: brokers
    value: "kafka.finance-todo.svc.cluster.local:9092"
```

#### Secrets Store (Kubernetes)
```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kubernetes-secrets
spec:
  type: secretstores.kubernetes
```

---

### 4. PostgreSQL Database

**Purpose:** Primary data store for tasks, users, and application state.

**Schema:**
```sql
-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tasks table
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    priority VARCHAR(20) DEFAULT 'medium',
    status VARCHAR(20) DEFAULT 'pending',
    due_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tags table
CREATE TABLE tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL,
    user_id UUID REFERENCES users(id)
);
```

---

## 🔄 Data Flow

### Task Creation Flow

```
┌─────────┐     ┌─────────┐     ┌─────────────┐     ┌──────────┐     ┌──────────┐
│  User   │────▶│ Frontend│────▶│   Backend   │────▶│   Dapr   │────▶│ Postgres │
│         │     │         │     │  (FastAPI)  │     │ Sidecar  │     │          │
└─────────┘     └─────────┘     └─────────────┘     └──────────┘     └──────────┘
                     │                 │                  │
                     │                 │                  │
                     │                 ▼                  │
                     │          ┌─────────────┐          │
                     │          │  Dapr Pub   │          │
                     │          │  /Sub       │          │
                     │          └──────┬──────┘          │
                     │                 │                  │
                     │                 ▼                  │
                     │          ┌─────────────┐          │
                     │          │   Kafka     │          │
                     │          │   Topics    │          │
                     │          └─────────────┘          │
                     │                                    │
                     ◀────────────────────────────────────┘
                              Response
```

### Event-Driven Flow

```
Task Created
     │
     ▼
┌─────────────────┐
│  Publish Event  │
│  to task-events │
└────────┬────────┘
         │
    ┌────┴────┬────────────┬────────────┐
    │         │            │            │
    ▼         ▼            ▼            ▼
┌───────┐ ┌───────┐  ┌──────────┐  ┌─────────┐
│Audit  │ │Recur- │  │ Reminder │  │ Real-   │
│Logger │ │ring   │  │ Scheduler│  │ time    │
│       │ │Engine │  │          │  │ Sync    │
└───────┘ └───────┘  └──────────┘  └─────────┘
```

---

## 🔐 Security Architecture

### Authentication Flow

```
┌─────────┐     ┌─────────┐     ┌──────────┐     ┌──────────┐
│  User   │────▶│ Frontend│────▶│ Backend  │────▶│ Postgres │
│         │     │         │     │  Auth    │     │          │
└─────────┘     └─────────┘     └────┬─────┘     └──────────┘
                                          │
                                          ▼
                                   ┌──────────┐
                                   │   JWT    │
                                   │  Token   │
                                   └──────────┘
```

### Security Measures

1. **Password Hashing**: bcrypt with salt rounds
2. **JWT Tokens**: Short-lived access tokens + refresh tokens
3. **CORS**: Configured for specific origins
4. **Rate Limiting**: On authentication endpoints
5. **Input Validation**: Pydantic models for all inputs
6. **SQL Injection Prevention**: SQLAlchemy ORM with parameterized queries

---

## 📊 Scalability Design

### Horizontal Scaling

```
                    ┌─────────────┐
                    │   Service   │
                    │   (ClusterIP)│
                    └──────┬──────┘
                           │
         ┌─────────────────┼─────────────────┐
         │                 │                 │
    ┌────▼────┐      ┌────▼────┐      ┌────▼────┐
    │ Backend │      │ Backend │      │ Backend │
    │  Pod 1  │      │  Pod 2  │      │  Pod 3  │
    └────┬────┘      └────┬────┘      └────┬────┘
         │                │                │
         └────────────────┼────────────────┘
                          │
                    ┌─────▼─────┐
                    │ PostgreSQL│
                    │  (State)  │
                    └───────────┘
```

### Auto-Scaling Configuration (Planned)

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: backend-hpa
  namespace: finance-todo
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: backend
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

---

## 🔍 Observability

### Logging

- **Application Logs**: Structured JSON logging
- **Access Logs**: HTTP request/response logging
- **Error Logs**: Exception tracking with stack traces

### Metrics (Dapr)

- **HTTP Metrics**: Request count, latency, errors
- **gRPC Metrics**: Call count, latency, errors
- **Component Metrics**: State store operations, pub/sub events

### Tracing (Planned)

- **Distributed Tracing**: OpenTelemetry integration
- **Trace Propagation**: W3C trace context
- **Exporters**: Jaeger, Zipkin

---

## 🚀 Deployment Architecture

### Kubernetes Resources

```
finance-todo/
├── namespace.yaml           # Namespace definition
├── postgres.yaml            # PostgreSQL deployment & service
├── backend-deployment.yaml  # Backend deployment
├── backend-service.yaml     # Backend service
├── frontend.yaml            # Frontend deployment & service
├── dapr-components.yaml     # Dapr component definitions
└── dapr-subscriptions.yaml  # Dapr pub/sub subscriptions
```

### Environment Configuration

```yaml
# ConfigMap for non-sensitive configuration
apiVersion: v1
kind: ConfigMap
metadata:
  name: backend-config
  namespace: finance-todo
data:
  DAPR_HTTP_PORT: "3500"
  DAPR_GRPC_PORT: "50001"
  LOG_LEVEL: "info"

# Secret for sensitive data
apiVersion: v1
kind: Secret
metadata:
  name: backend-secrets
  namespace: finance-todo
type: Opaque
stringData:
  DATABASE_URL: "postgresql://..."
  JWT_SECRET: "..."
  OPENAI_API_KEY: "..."
```

---

## 📁 Project Structure

```
finance-todo-ai-chatbot/
├── backend/
│   ├── main.py
│   ├── api/
│   ├── models/
│   ├── services/
│   └── actors/
├── frontend/
│   ├── app/
│   ├── components/
│   ├── contexts/
│   └── hooks/
├── k8s/
│   ├── namespace.yaml
│   ├── postgres.yaml
│   ├── backend-deployment.yaml
│   └── frontend.yaml
├── dapr/
│   ├── components/
│   └── subscriptions/
├── .github/
│   └── workflows/
├── docs/
├── tests/
└── scripts/
```

---

## 🔄 CI/CD Pipeline

```
┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
│  Push   │────▶│  Lint   │────▶│  Test   │────▶│  Build  │────▶│ Deploy  │
│  to Git │     │  Code   │     │  Suite  │     │  Image  │     │ to K8s  │
└─────────┘     └─────────┘     └─────────┘     └─────────┘     └─────────┘
```

### GitHub Actions Workflows

1. **CI Pipeline** (`ci.yml`):
   - Lint code (ESLint, Flake8)
   - Run tests (pytest, Jest)
   - Build verification

2. **CD Pipeline** (`cd.yml`):
   - Build Docker images
   - Push to container registry
   - Deploy to Kubernetes

---

## 📈 Performance Considerations

### Caching Strategy

- **Frontend**: React Query for API response caching
- **Backend**: Dapr state store for session data
- **Database**: PostgreSQL query caching

### Database Optimization

- Indexed columns: `user_id`, `status`, `due_date`, `priority`
- Connection pooling via SQLAlchemy
- Read replicas (planned)

### API Optimization

- Pagination on list endpoints
- Response compression (gzip)
- Request batching support

---

## 🔮 Future Architecture Enhancements

1. **Service Mesh**: Istio for advanced traffic management
2. **API Gateway**: Kong/Ambassador for rate limiting and auth
3. **Message Queue**: Redpanda for high-throughput events
4. **Cache Layer**: Redis for session and query caching
5. **Search Engine**: Elasticsearch for advanced search
6. **CDN**: CloudFlare for static asset delivery

---

**Architecture Version**: 1.0.0
**Last Updated**: February 2026
