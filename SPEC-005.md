# SPEC-005: Phase 5 Advanced Cloud Deployment Specification

## 📋 Document Metadata

| Field | Value |
|-------|-------|
| **Spec ID** | SPEC-005 |
| **Version** | 1.0.0 |
| **Status** | Active |
| **Created** | 2026-02-21 |
| **Owner** | Orchestrator Agent |
| **Priority** | Critical |
| **Phase** | Phase 5 - Advanced Cloud Deployment |

---

## 🎯 Executive Summary

This specification defines Phase 5 of the Finance Todo AI Chatbot hackathon project. The phase implements advanced features with event-driven architecture using Dapr and Redpanda (Kafka-compatible), deployed locally on Minikube and in production on Oracle Kubernetes Engine (OKE) Always Free Tier.

### Critical Constraints

> ⚠️ **MANDATORY CONSTRAINTS - NEVER VIOLATE:**
> 
> 1. **Production target is ALWAYS Oracle OKE (Always Free Tier)**
> 2. **Local development is ALWAYS Minikube**
> 3. **NEVER reference Azure AKS, Google GKE, or DigitalOcean**
> 4. **All inter-service communication via Dapr sidecar HTTP APIs**
> 5. **All secrets via Dapr Secrets API → Kubernetes Secrets backend**
> 6. **All async messaging via Dapr Pub/Sub → Redpanda Cloud (Kafka-compatible)**
> 7. **No direct Kafka client code anywhere**
> 8. **No hardcoded credentials anywhere**

---

## 📊 Requirements Overview

### Part A: Advanced Features (TASK-005-001 to TASK-005-010)

| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| **REQ-005-001** | Recurring Tasks | Daily, Weekly, Monthly, Yearly recurrence patterns | Critical |
| **REQ-005-002** | Due Dates | Task due date with timezone support | Critical |
| **REQ-005-003** | Reminders | Scheduled reminders via Dapr Jobs API | Critical |
| **REQ-005-004** | Priorities | Low, Medium, High, Urgent priority levels | High |
| **REQ-005-005** | Tags | Categorization via tags | High |
| **REQ-005-006** | Search | Full-text search across tasks | High |
| **REQ-005-007** | Filter | Filter by priority, status, tags, date range | High |
| **REQ-005-008** | Sort | Sort by created date, due date, priority | Medium |
| **REQ-005-009** | Event Publishing | Publish task events via Dapr Pub/Sub | Critical |
| **REQ-005-010** | MCP Tool Updates | Update MCP tools with new parameters | High |

### Part B: Dapr Configuration (TASK-005-011 to TASK-005-016)

| ID | Component | Description | Priority |
|----|-----------|-------------|----------|
| **REQ-005-011** | kafka-pubsub.yaml | Dapr Pub/Sub component for Redpanda | Critical |
| **REQ-005-012** | statestore.yaml | Dapr State component (Redis/PostgreSQL) | Critical |
| **REQ-005-013** | kubernetes-secrets.yaml | Dapr Secrets component | Critical |
| **REQ-005-014** | jobs.yaml | Dapr Jobs API for reminders | Critical |
| **REQ-005-015** | actor-config.yaml | Dapr Actor configuration for recurring tasks | High |
| **REQ-005-016** | subscriptions.yaml | Dapr Pub/Sub subscriptions for consumers | Critical |

### Part C: Minikube Deployment (TASK-005-017 to TASK-005-020)

| ID | Task | Description | Priority |
|----|------|-------------|----------|
| **REQ-005-017** | Minikube Setup | Start Minikube with 4 CPU, 8GB RAM | Critical |
| **REQ-005-018** | Dapr on Minikube | Install Dapr with `dapr init -k` | Critical |
| **REQ-005-019** | Redpanda on Minikube | Deploy Redpanda via Helm | Critical |
| **REQ-005-020** | 6 Services Deployment | Deploy all services with Dapr sidecars | Critical |

### Part D: Oracle OKE Production (TASK-005-021 to TASK-005-028)

| ID | Task | Description | Priority |
|----|------|-------------|----------|
| **REQ-005-021** | OKE Cluster Setup | Create OKE cluster (Always Free: 4 OCPUs, 24GB RAM) | Critical |
| **REQ-005-022** | OCIR Configuration | Set up Oracle Cloud Infrastructure Registry | Critical |
| **REQ-005-023** | Dapr on OKE | Install Dapr on production cluster | Critical |
| **REQ-005-024** | Redpanda Cloud | Configure Redpanda Cloud (free tier) | Critical |
| **REQ-005-025** | Kubernetes Secrets | Create all required secrets on OKE | Critical |
| **REQ-005-026** | Helm Production Values | Create values.production.yaml | Critical |
| **REQ-005-027** | OCI Load Balancer | Configure ingress for external access | Critical |
| **REQ-005-028** | Production Deployment | Deploy all services to OKE | Critical |

### Part E: CI/CD & Monitoring (TASK-005-029 to TASK-005-032)

| ID | Task | Description | Priority |
|----|------|-------------|----------|
| **REQ-005-029** | GitHub Actions CI/CD | Create deploy-oke.yml pipeline | Critical |
| **REQ-005-030** | GitHub Secrets | Configure all required secrets | Critical |
| **REQ-005-031** | Prometheus + Grafana | Deploy monitoring stack | High |
| **REQ-005-032** | Dashboards & Alerts | Configure metrics and alerting | High |

---

## 🏗️ Architecture Overview

### System Architecture

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                              KUBERNETES CLUSTER (Minikube / OKE)                     │
│                                                                                       │
│  ┌────────────────────────────────────────────────────────────────────────────────┐ │
│  │                         finance-todo namespace                                  │ │
│  │                                                                                  │ │
│  │  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐    │ │
│  │  │   Frontend   │   │  Backend API │   │  Chat API    │   │  WebSocket   │    │ │
│  │  │   Next.js    │   │   FastAPI    │   │   FastAPI    │   │   Service    │    │ │
│  │  │  Port 3000   │   │  Port 8001   │   │  Port 8002   │   │  Port 8003   │    │ │
│  │  │ + Dapr      │   │ + Dapr      │   │ + Dapr      │   │ + Dapr      │    │ │
│  │  │  Sidecar    │   │  Sidecar    │   │  Sidecar    │   │  Sidecar    │    │ │
│  │  └──────┬───────┘   └──────┬───────┘   └──────┬───────┘   └──────┬───────┘    │ │
│  │         │                  │                  │                  │              │ │
│  │         └──────────────────┼──────────────────┼──────────────────┘              │ │
│  │                            │                  │                                 │ │
│  │  ┌──────────────┐   ┌──────▼──────────────────▼───────┐   ┌──────────────┐     │ │
│  │  │  Recurring   │   │         DAPR SIDECAR           │   │ Notification │     │ │
│  │  │    Task      │   │         (HTTP APIs)            │   │   Service    │     │ │
│  │  │   Service    │   │  ┌──────────────────────────┐  │   │  Port 8004   │     │ │
│  │  │  Port 8005   │   │  │  Pub/Sub ← Kafka/Redpanda│  │   │ + Dapr      │     │ │
│  │  │ + Dapr      │   │  │  State ← Redis/Postgres  │  │   │  Sidecar    │     │ │
│  │  │  Sidecar    │   │  │  Secrets ← K8s Secrets   │  │   └──────────────┘     │ │
│  │  └──────────────┘   │  │  Jobs API ← Reminders    │  │                        │ │
│  │                     │  └──────────────────────────┘  │                        │ │
│  │                     └────────────────────────────────┘                        │ │
│  └────────────────────────────────────────────────────────────────────────────────┘ │
│                                                                                       │
│  ┌────────────────────────────────────────────────────────────────────────────────┐ │
│  │                         dapr-system namespace                                   │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                          │ │
│  │  │   Dapr       │  │   Dapr       │  │   Dapr       │                          │ │
│  │  │  Dashboard   │  │  Operator    │  │  Placement   │                          │ │
│  │  │  Port 8080   │  │              │  │   Server     │                          │ │
│  │  └──────────────┘  └──────────────┘  └──────────────┘                          │ │
│  └────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────┘

External Services:
┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│  Redpanda Cloud  │    │    Neon DB       │    │   OpenAI API     │
│  (Kafka-compatible)│    │  (PostgreSQL)    │    │                  │
│  Free Tier       │    │  Free Tier       │    │                  │
└──────────────────┘    └──────────────────┘    └──────────────────┘
```

### Event-Driven Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           KAFKA/REDPANDA TOPICS                                  │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐              │
│  │   task-events   │    │    reminders    │    │  task-updates   │              │
│  │                 │    │                 │    │                 │              │
│  │ All CRUD ops    │    │ Scheduled       │    │ Real-time       │              │
│  │ task.created    │    │ reminder        │    │ sync events     │              │
│  │ task.updated    │    │ triggers        │    │                 │              │
│  │ task.deleted    │    │                 │    │                 │              │
│  │ task.completed  │    │                 │    │                 │              │
│  └────────┬────────┘    └────────┬────────┘    └────────┬────────┘              │
│           │                     │                      │                        │
│           ▼                     ▼                      ▼                        │
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐              │
│  │  Recurring Task │    │  Notification   │    │   WebSocket     │              │
│  │    Service      │    │    Service      │    │    Service      │              │
│  │  (Consumer)     │    │  (Consumer)     │    │   (Consumer)    │              │
│  └─────────────────┘    └─────────────────┘    └─────────────────┘              │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### Dapr Component Flow

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                            DAPR COMPONENTS                                      │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐  │
│  │  Component: kafka-pubsub (pubsub.kafka)                                   │  │
│  │  Purpose: Async messaging via Redpanda Cloud                              │  │
│  │  Topics: task-events, reminders, task-updates                             │  │
│  │  Auth: SCRAM via Kubernetes Secrets                                       │  │
│  └──────────────────────────────────────────────────────────────────────────┘  │
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐  │
│  │  Component: statestore (state.postgresql / state.redis)                   │  │
│  │  Purpose: Distributed state management                                    │  │
│  │  Backend: Neon DB (PostgreSQL) or Redis                                   │  │
│  │  Auth: Connection string via Kubernetes Secrets                           │  │
│  └──────────────────────────────────────────────────────────────────────────┘  │
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐  │
│  │  Component: kubernetes-secrets (secretstores.kubernetes)                  │  │
│  │  Purpose: Secure secret management                                        │  │
│  │  Backend: Kubernetes Secrets                                              │  │
│  │  Auth: Service Account                                                    │  │
│  └──────────────────────────────────────────────────────────────────────────┘  │
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐  │
│  │  Component: jobs (jobs.kubernetes)                                        │  │
│  │  Purpose: Scheduled reminders via Dapr Jobs API                           │  │
│  │  Backend: Kubernetes CronJobs                                             │  │
│  │  Auth: Service Account                                                    │  │
│  └──────────────────────────────────────────────────────────────────────────┘  │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 📦 Technology Stack

| Component | Technology | Version | Rationale |
|-----------|------------|---------|-----------|
| **Frontend** | Next.js | 14+ | Modern React framework with App Router |
| **Backend** | FastAPI | 0.100+ | High-performance Python API framework |
| **Container Runtime** | Docker | Latest | Industry standard containerization |
| **Local K8s** | Minikube | Latest | Local Kubernetes development |
| **Production K8s** | Oracle OKE | 1.28+ | Always Free Tier (4 OCPUs, 24GB RAM) |
| **Container Registry** | OCIR | Latest | Oracle Cloud Infrastructure Registry |
| **Dapr** | Dapr Runtime | 1.16+ | Distributed application runtime |
| **Message Broker** | Redpanda Cloud | Latest | Kafka-compatible, no Zookeeper |
| **Database** | Neon DB / PostgreSQL | 15+ | Serverless PostgreSQL (free tier) |
| **Cache/State** | Redis | 7+ | In-memory state management |
| **CI/CD** | GitHub Actions | Latest | Automated build and deployment |
| **Monitoring** | Prometheus + Grafana | Latest | Metrics and visualization |
| **Package Manager** | Helm | 3.x | Kubernetes package manager |

---

## 🚀 Deployment Targets

### Local Development (Minikube)

| Resource | Configuration |
|----------|---------------|
| **Cluster** | Minikube with 4 CPU, 8GB RAM |
| **Dapr** | `dapr init -k` |
| **Redpanda** | Helm chart (1 replica, 1 CPU, 2GB RAM) |
| **Services** | 6 services with Dapr sidecars |
| **Ingress** | Minikube ingress addon |
| **Database** | Neon DB (external) or local PostgreSQL |

### Production (Oracle OKE Always Free)

| Resource | Configuration |
|----------|---------------|
| **Cluster** | OKE with VM.Standard.A1.Flex (4 OCPUs, 24GB RAM) |
| **Dapr** | `dapr init -k` |
| **Redpanda** | Redpanda Cloud (free tier) |
| **Services** | 6 services with Dapr sidecars |
| **Ingress** | OCI Load Balancer |
| **Database** | Neon DB (free tier) |
| **Registry** | OCIR |

---

## 📋 Task Breakdown by Agent

### Feature Agent (TASK-005-001 to TASK-005-010)

| Task ID | Title | Description | Acceptance Criteria |
|---------|-------|-------------|---------------------|
| **TASK-005-001** | Add Recurring Task Fields | Add recurrence fields to Task model | Fields: recurrence_pattern, recurrence_parent_id, next_occurrence |
| **TASK-005-002** | Implement Recurring Task Logic | Create service for recurring task creation | Next occurrence created on completion |
| **TASK-005-003** | Add Due Date Fields | Add due_date and timezone fields | Due date with timezone support |
| **TASK-005-004** | Implement Reminder System | Schedule reminders via Dapr Jobs API | Reminders triggered at specified time |
| **TASK-005-005** | Add Priority Levels | Add priority enum (LOW/MEDIUM/HIGH/URGENT) | Priority filtering works |
| **TASK-005-006** | Add Tags Support | Add tags array field to Task model | Tag creation and filtering works |
| **TASK-005-007** | Implement Search API | Full-text search across tasks | Search returns matching tasks |
| **TASK-005-008** | Implement Filter API | Filter by priority, status, tags, date | Filter combinations work |
| **TASK-005-009** | Implement Sort API | Sort by created, due date, priority | Sort order correct |
| **TASK-005-010** | Update MCP Tools | Add new parameters to MCP tools | Backward compatible, new params work |

### Dapr Agent (TASK-005-011 to TASK-005-016)

| Task ID | Title | Description | Acceptance Criteria |
|---------|-------|-------------|---------------------|
| **TASK-005-011** | Create kafka-pubsub.yaml | Dapr Pub/Sub component for Redpanda | Component applies without errors |
| **TASK-005-012** | Create statestore.yaml | Dapr State component | State operations work |
| **TASK-005-013** | Create kubernetes-secrets.yaml | Dapr Secrets component | Secrets accessible via Dapr API |
| **TASK-005-014** | Create jobs.yaml | Dapr Jobs API component | Jobs can be scheduled |
| **TASK-005-015** | Create actor-config.yaml | Dapr Actor configuration | Actors can be instantiated |
| **TASK-005-016** | Create subscriptions.yaml | Dapr Pub/Sub subscriptions | All consumers receive events |

### Minikube Agent (TASK-005-017 to TASK-005-020)

| Task ID | Title | Description | Acceptance Criteria |
|---------|-------|-------------|---------------------|
| **TASK-005-017** | Setup Minikube Cluster | Start Minikube with proper resources | Cluster healthy, 4 CPU, 8GB RAM |
| **TASK-005-018** | Install Dapr on Minikube | Run `dapr init -k` | Dapr pods running in dapr-system |
| **TASK-005-019** | Deploy Redpanda on Minikube | Install Redpanda via Helm | Redpanda pods running, topics accessible |
| **TASK-005-020** | Deploy 6 Services | Deploy all services with Dapr sidecars | All pods running with sidecars |

### OKE Deployment Agent (TASK-005-021 to TASK-005-028)

| Task ID | Title | Description | Acceptance Criteria |
|---------|-------|-------------|---------------------|
| **TASK-005-021** | Create OKE Cluster | Set up OKE Always Free cluster | Cluster accessible via kubectl |
| **TASK-005-022** | Configure OCIR | Set up container registry | Images can be pushed |
| **TASK-005-023** | Install Dapr on OKE | Run `dapr init -k` on OKE | Dapr running on OKE |
| **TASK-005-024** | Configure Redpanda Cloud | Set up Redpanda Cloud free tier | Connection verified from OKE |
| **TASK-005-025** | Create Kubernetes Secrets | Create all required secrets | Secrets accessible to pods |
| **TASK-005-026** | Create Production Helm Values | Create values.production.yaml | Values file complete |
| **TASK-005-027** | Configure OCI Load Balancer | Set up ingress | Frontend accessible externally |
| **TASK-005-028** | Deploy to Production | Deploy all services to OKE | All services running in production |

### CI/CD Monitoring Agent (TASK-005-029 to TASK-005-032)

| Task ID | Title | Description | Acceptance Criteria |
|---------|-------|-------------|---------------------|
| **TASK-005-029** | Create GitHub Actions Pipeline | Create deploy-oke.yml workflow | Pipeline triggers on push |
| **TASK-005-030** | Configure GitHub Secrets | Add all required secrets | Pipeline can authenticate to OCI |
| **TASK-005-031** | Deploy Prometheus + Grafana | Install monitoring stack | Metrics being collected |
| **TASK-005-032** | Configure Dashboards & Alerts | Set up Grafana dashboards and alerts | Dashboards show metrics, alerts configured |

---

## 🧪 Testing Strategy

### Unit Tests
- Test individual components in isolation
- Validate business logic for recurring tasks and reminders
- Test Dapr component integrations

### Integration Tests
- Test event-driven architecture
- Validate Kafka message publishing/subscribing via Dapr
- Test Dapr service invocation

### End-to-End Tests
- Test complete user workflows
- Validate event-driven behavior
- Verify distributed system resilience

### Acceptance Criteria Verification

| Criteria | Verification Method |
|----------|---------------------|
| Recurring tasks create new tasks automatically | Create recurring task, complete it, verify new task created |
| Due date reminders trigger at specified times | Set reminder, wait for trigger time, verify notification |
| Priority, tags, search, filter, sort work | Test each feature via API and UI |
| Events published to Redpanda via Dapr | Check Redpanda Console for events |
| Dapr components function correctly | Test each Dapr building block |
| All 6 services deployed with sidecars | `kubectl get pods` shows 2 containers per pod |
| Dashboard links accessible | Open Dapr Dashboard and Kafdrop in browser |

---

## 📁 Deliverables

### Documentation
- [ ] SPEC-005.md (this document)
- [ ] Architecture diagrams
- [ ] Deployment guides (Minikube and OKE)
- [ ] API documentation
- [ ] Monitoring and troubleshooting guides

### Code
- [ ] Updated application code with advanced features
- [ ] Dapr component configurations
- [ ] Redpanda topic configurations
- [ ] Helm charts for deployment
- [ ] CI/CD pipeline configuration

### Infrastructure
- [ ] Local Minikube deployment working
- [ ] Oracle OKE deployment working
- [ ] Monitoring and logging setup
- [ ] Automated testing pipeline

### Dashboard Integration
- [ ] Dapr Sidecar accessible at http://localhost:3500
- [ ] Redpanda Console/Kafdrop accessible at http://localhost:9000
- [ ] Real-time status of all services
- [ ] Dapr dashboard integration

---

## 🚨 Risk Mitigation

| Risk | Impact | Probability | Mitigation Strategy |
|------|--------|-------------|---------------------|
| Redpanda complexity | High | Medium | Start with simple setup, use Helm charts |
| Dapr learning curve | Medium | High | Follow official documentation, use examples |
| OKE costs | Medium | Low | Use Always Free tier, monitor usage |
| Event ordering issues | High | Low | Implement proper partitioning strategies |
| Distributed system complexity | High | Medium | Extensive testing and monitoring |

---

## 📊 Success Criteria

### Functional Requirements
- [ ] Recurring tasks create new tasks automatically
- [ ] Due date reminders trigger at specified times
- [ ] Priority, tags, search, filter, sort work correctly
- [ ] Events are published to Redpanda topics via Dapr
- [ ] Dapr components function as expected

### Non-Functional Requirements
- [ ] System handles 100 concurrent users
- [ ] Response time < 500ms for 95% of requests
- [ ] 99% uptime in production
- [ ] Proper error handling and graceful degradation
- [ ] Security compliance (no hardcoded credentials)

### Dashboard Requirements
- [ ] Dapr Sidecar link (port 3500) accessible in browser
- [ ] Kafdrop/Redpanda UI link (port 9000) accessible in browser
- [ ] Real-time status of all services displayed
- [ ] Dapr dashboard integration complete

---

## 🔗 Related Documents

- [ARCHITECTURE.md](./ARCHITECTURE.md) - System architecture overview
- [ARCHITECTURE_OVERVIEW.md](./ARCHITECTURE_OVERVIEW.md) - Detailed architecture
- [specs/5-advanced-cloud-deployment/tasks.md](./specs/5-advanced-cloud-deployment/tasks.md) - Detailed task list
- [.qwen/agents/orchestrator-agent.md](./.qwen/agents/orchestrator-agent.md) - Orchestrator agent specification
- [.qwen/agents/feature-agent.md](./.qwen/agents/feature-agent.md) - Feature agent specification
- [.qwen/agents/dapr-agent.md](./.qwen/agents/dapr-agent.md) - Dapr agent specification
- [.qwen/agents/minikube-agent.md](./.qwen/agents/minikube-agent.md) - Minikube agent specification
- [.qwen/agents/oke-deployment-agent.md](./.qwen/agents/oke-deployment-agent.md) - OKE deployment agent specification
- [.qwen/agents/cicd-monitoring-agent.md](./.qwen/agents/cicd-monitoring-agent.md) - CI/CD monitoring agent specification

---

**Document Version**: 1.0.0  
**Last Updated**: 2026-02-21  
**Status**: Active
