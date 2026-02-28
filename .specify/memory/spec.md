# Finance Todo AI Chatbot Specification

## 📋 Metadata
- **Spec ID:** SPEC-005
- **Version:** 1.0.0
- **Status:** Draft
- **Created:** 2026-02-10
- **Owner:** Claude Code Agent
- **Priority:** Critical
- **Dependencies:** SPEC-001, SPEC-002, SPEC-003, SPEC-004
- **Estimated Effort:** 16 hours

## 🎯 Purpose
Implement advanced features (recurring tasks, due dates & reminders) with event-driven architecture using Kafka and Dapr, deploy on Minikube locally and then to production-grade Kubernetes on Oracle Cloud Infrastructure (OCI) with Oracle Kubernetes Engine (OKE).

## 🔍 Scope

### In Scope
- Advanced features: Recurring Tasks, Due Dates & Reminders
- Intermediate features: Priorities, Tags, Search, Filter, Sort
- Event-driven architecture with Kafka integration
- Dapr for distributed application runtime
- Local deployment on Minikube with full Dapr capabilities
- Production deployment on Oracle Kubernetes Engine (OKE)
- CI/CD pipeline using GitHub Actions
- Monitoring and logging setup

### Out of Scope
- Multi-user authentication (single user_id for hackathon)
- Mobile app implementation
- Email delivery infrastructure (mock notification acceptable)
- Detailed billing and payment processing

## 📊 Requirements

### Functional Requirements

**FR-005-001:** Advanced Task Management
- **Description:** Implement recurring tasks, due dates, and reminder functionality
- **Priority:** Critical
- **Source:** Hackathon requirement
- **Acceptance Criteria:**
  - [ ] Recurring tasks create new tasks automatically based on recurrence pattern
  - [ ] Due date reminders trigger at specified times via Dapr Jobs API
  - [ ] Priority, tags, search, filter, and sort functionality implemented
  - [ ] All operations publish events to Kafka via Dapr Pub/Sub
- **Verification Method:** Test recurring task creation, reminder triggering, and search/filter operations

**FR-005-002:** Event-Driven Architecture
- **Description:** Implement event-driven communication using Kafka and Dapr Pub/Sub
- **Priority:** Critical
- **Source:** Hackathon requirement
- **Acceptance Criteria:**
  - [ ] All task CRUD operations publish to "task-events" topic via Dapr
  - [ ] Due date creation publishes to "reminders" topic via Dapr
  - [ ] Any task change publishes to "task-updates" topic via Dapr
  - [ ] Separate services consume events and perform actions
- **Verification Method:** Verify events are published and consumed correctly

**FR-005-003:** Dapr Integration
- **Description:** Integrate Dapr for distributed application runtime capabilities
- **Priority:** Critical
- **Source:** Hackathon requirement
- **Acceptance Criteria:**
  - [ ] Dapr Pub/Sub component configured for Kafka
  - [ ] Dapr State Management configured for conversation state
  - [ ] Dapr Jobs API configured for reminder scheduling
  - [ ] Dapr Secrets configured for credential management
  - [ ] Dapr Service Invocation configured for inter-service communication
- **Verification Method:** Test all Dapr building blocks functionality

**FR-005-004:** Local Deployment
- **Description:** Deploy complete application stack with Kafka and Dapr on Minikube
- **Priority:** Critical
- **Source:** Hackathon requirement
- **Acceptance Criteria:**
  - [ ] Minikube cluster running with required resources
  - [ ] Dapr runtime installed and operational
  - [ ] Kafka cluster deployed and accessible
  - [ ] All services deployed with Dapr sidecars
  - [ ] Event-driven functionality operational
- **Verification Method:** Deploy to Minikube and verify all functionality

**FR-005-005:** Production Deployment
- **Description:** Deploy application to Oracle Kubernetes Engine (OKE)
- **Priority:** Critical
- **Source:** Hackathon requirement
- **Acceptance Criteria:**
  - [ ] OKE cluster created and operational
  - [ ] Application deployed with production configuration
  - [ ] Managed Kafka service (Redpanda Cloud) configured
  - [ ] All services operational in production
  - [ ] CI/CD pipeline operational
- **Verification Method:** Deploy to OKE and verify all functionality

### Non-Functional Requirements

**NFR-005-001:** Performance
- **Description:** Application must respond to user requests within acceptable timeframes
- **Metric:** Response time
- **Target:** 95% of requests respond in under 500ms
- **Verification Method:** Load testing with tools like k6 or JMeter

**NFR-005-002:** Scalability
- **Description:** Backend service must scale based on CPU usage
- **Metric:** Horizontal Pod Autoscaling
- **Target:** Scale from 2 to 5 replicas based on CPU > 70%
- **Verification Method:** Apply load and verify scaling behavior

**NFR-005-003:** Availability
- **Description:** Application must maintain high availability
- **Metric:** Uptime
- **Target:** 99% availability during normal operation
- **Verification Method:** Monitor application availability over time

**NFR-005-004:** Security
- **Description:** Application must follow security best practices
- **Metric:** Security compliance
- **Target:** No critical vulnerabilities in deployed images
- **Verification Method:** Security scanning of images and configurations

**NFR-005-005:** Event Processing
- **Description:** Kafka must reliably process all events
- **Metric:** Event delivery
- **Target:** 99.9% event delivery rate
- **Verification Method:** Monitor Kafka consumer lag and delivery rates

## 🏗️ Architecture & Design

### Components

1. **Frontend Service**
   - Technology: Next.js application
   - Deployment: Kubernetes Deployment with Dapr sidecar
   - Service: NodePort for external access
   - Purpose: User interface and client-side logic

2. **Chat API Service**
   - Technology: FastAPI application with MCP Tools
   - Deployment: Kubernetes Deployment with Dapr sidecar
   - Service: ClusterIP for internal access
   - Purpose: Main backend, handles chat processing and task operations

3. **Notification Service**
   - Technology: FastAPI application
   - Deployment: Kubernetes Deployment with Dapr sidecar
   - Service: ClusterIP for internal access
   - Purpose: Consumes "reminders" topic and sends notifications

4. **Recurring Task Service**
   - Technology: FastAPI application
   - Deployment: Kubernetes Deployment with Dapr sidecar
   - Service: ClusterIP for internal access
   - Purpose: Consumes "task-events" topic and creates recurring tasks

5. **Audit Service**
   - Technology: FastAPI application
   - Deployment: Kubernetes Deployment with Dapr sidecar
   - Service: ClusterIP for internal access
   - Purpose: Consumes "task-events" topic and maintains audit log

6. **WebSocket Service**
   - Technology: FastAPI application
   - Deployment: Kubernetes Deployment with Dapr sidecar
   - Service: ClusterIP for internal access
   - Purpose: Consumes "task-updates" topic and syncs clients in real-time

7. **Kafka Cluster**
   - Technology: Apache Kafka (Strimzi for local, Redpanda Cloud for production)
   - Deployment: Kafka custom resources
   - Purpose: Event streaming and messaging

8. **Dapr Runtime**
   - Technology: Dapr (Distributed Application Runtime)
   - Deployment: Sidecar pattern with each service
   - Purpose: Abstract infrastructure concerns (Pub/Sub, State, Secrets, etc.)

### Component Diagram
```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                              KUBERNETES CLUSTER                                       │
│                                                                                       │
│  ┌─────────────────────┐   ┌─────────────────────┐   ┌─────────────────────┐        │
│  │    Frontend Pod     │   │    Chat API Pod     │   │  Notification Pod   │        │
│  │ ┌───────┐ ┌───────┐ │   │ ┌───────┐ ┌───────┐ │   │ ┌───────┐ ┌───────┐ │        │
│  │ │ Next  │ │ Dapr  │ │   │ │FastAPI│ │ Dapr  │ │   │ │Notif  │ │ Dapr  │ │        │
│  │ │  App  │◀┼▶Sidecar│ │   │ │+ MCP  │◀┼▶Sidecar│ │   │ │Service│◀┼▶Sidecar│ │        │
│  │ └───────┘ └───────┘ │   │ └───────┘ └───────┘ │   │ └───────┘ └───────┘ │        │
│  └──────────┬──────────┘   └──────────┬──────────┘   └──────────┬──────────┘        │
│             │                         │                         │                    │
│             │                         │                         │                    │
│             │    ┌─────────────────────┼─────────────────────┐   │                    │
│             │    │   Recurring Task    │    WebSocket Pod    │   │                    │
│             │    │      Pod            │  ┌───────┐ ┌───────┐ │   │                    │
│             │    │  ┌───────┐ ┌───────┤  │WebSock│ │ Dapr  │ │   │                    │
│             │    │  │FastAPI│ │ Dapr  │  │ etSvc │◀┼▶Sidecar│ │   │                    │
│             │    │  │+ MCP  │◀┼▶Sidecar│  └───────┘ └───────┘ │   │                    │
│             │    │  └───────┘ └───────┘  └──────────┬────────┘   │                    │
│             │    └──────────┬───────────────────────┘              │                    │
│             │               │                                      │                    │
│             └───────────────┼──────────────────────────────────────┘                    │
│                             │                                                            │
│                          ┌──▼──┐                                                         │
│                          │Audit│                                                         │
│                          │Pod  │                                                         │
│                          │┌───┐│                                                         │
│                          ││Aud││                                                         │
│                          ││it ││                                                         │
│                          ││Svc││                                                         │
│                          │└───┘│                                                         │
│                          └─────┘                                                         │
│                                                                                          │
│                          ┌────────────▼────────────┐                                    │
│                          │    DAPR COMPONENTS      │                                    │
│                          │  ┌──────────────────┐   │                                    │
│                          │  │ pubsub.kafka     │───┼────▶ Kafka Cluster                │
│                          │  ├──────────────────┤   │                                    │
│                          │  │ state.postgresql │───┼────▶ Neon DB                      │
│                          │  ├──────────────────┤   │                                    │
│                          │  │ scheduler        │   │  (Scheduled triggers)              │
│                          │  ├──────────────────┤   │                                    │
│                          │  │ secretstores.k8s │   │  (API keys, credentials)           │
│                          │  └──────────────────┘   │                                    │
│                          └─────────────────────────┘                                    │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

### Interfaces
- External → Frontend: HTTP/HTTPS requests on NodePort 30080
- Frontend → Chat API: Dapr service invocation
- Chat API → Kafka: Dapr pub/sub for event publishing
- Kafka → Notification Service: Dapr pub/sub for event consumption
- Kafka → Recurring Task Service: Dapr pub/sub for event consumption
- Kafka → Audit Service: Dapr pub/sub for event consumption
- Kafka → WebSocket Service: Dapr pub/sub for event consumption

### Data Flow
1. User sends request to frontend via NodePort service
2. Frontend makes API calls to chat API using Dapr service invocation
3. Chat API processes requests, validates data, and interacts with database via Dapr state management
4. Chat API publishes events to Kafka via Dapr pub/sub:
   - task-events: for all task CRUD operations
   - reminders: for due date reminders
   - task-updates: for real-time sync
5. Various services consume events from Kafka and perform actions:
   - Notification service sends reminders
   - Recurring task service creates new tasks
   - Audit service logs operations
   - WebSocket service syncs clients
6. Frontend renders response for user

### Technology Stack
| Component | Technology | Version | Rationale |
|-----------|------------|---------|-----------|
| Frontend | Next.js | Latest LTS | Modern UI framework with good Kubernetes integration |
| Backend | FastAPI | Python 3.11+ | Popular backend technology with strong ecosystem |
| MCP Tools | Model Context Protocol | Latest | Standard for AI model integration |
| Database | Neon DB (PostgreSQL) | 15 | Reliable, managed PostgreSQL service |
| Message Broker | Kafka/Redpanda | Latest | Event-driven architecture for microservices |
| Distributed Runtime | Dapr | Latest | Portable, event-driven runtime for microservices |
| Container Runtime | Docker | Latest | Industry standard for containerization |
| Orchestrator | Kubernetes | v1.28+ | Leading container orchestration platform |
| Package Manager | Helm | 3.x | Kubernetes package manager for templated deployments |
| Cloud Provider | Oracle Cloud Infrastructure | - | Production-grade Kubernetes offering (OKE Always Free) |

## 🤖 AI Agent Task Breakdown

### Task List

**TASK-005-001:** Implement recurring tasks functionality
- **Agent:** Claude Code
- **Description:** Implement recurring tasks with event-driven triggers
- **Input:**
  - Existing task model and API
  - Recurring tasks requirements from SPEC-005
- **Process:**
  - Step 1: Analyze existing task model and API
  - Step 2: Add recurrence pattern fields to task model
  - Step 3: Implement recurring task creation logic
  - Step 4: Create event publisher for recurring task triggers
  - Step 5: Test recurring task functionality
- **Output:**
  - Updated task model with recurrence fields
  - Recurring task creation API endpoints
  - Event publisher for recurring task triggers
- **AI Prompt Template:**
```
Implement recurring tasks functionality with event-driven triggers:
- Add recurrence pattern fields to task model
- Implement recurring task creation logic
- Create event publisher for recurring task triggers
- Test recurring task functionality
```

**TASK-005-002:** Implement due dates and reminder system
- **Agent:** Claude Code
- **Description:** Implement due dates and reminder system with event-driven triggers
- **Input:**
  - Existing task model
  - Reminder requirements from SPEC-005
- **Process:**
  - Step 1: Add due date and reminder fields to task model
  - Step 2: Implement reminder scheduling logic
  - Step 3: Create event publisher for reminder triggers
  - Step 4: Implement reminder notification handler
  - Step 5: Test reminder functionality
- **Output:**
  - Updated task model with due date/reminder fields
  - Reminder scheduling API endpoints
  - Event publisher for reminder triggers
  - Reminder notification handler
- **AI Prompt Template:**
```
Implement due dates and reminder system with event-driven triggers:
- Add due date and reminder fields to task model
- Implement reminder scheduling logic
- Create event publisher for reminder triggers
- Implement reminder notification handler
- Test reminder functionality
```

**TASK-005-003:** Implement intermediate features (priorities, tags, search, filter, sort)
- **Agent:** Claude Code
- **Description:** Implement priority, tags, search, filter, and sort functionality
- **Input:**
  - Existing task model and API
  - Feature requirements from SPEC-005
- **Process:**
  - Step 1: Add priority and tags fields to task model
  - Step 2: Implement search, filter, and sort APIs
  - Step 3: Update frontend to support new features
  - Step 4: Test all intermediate features
- **Output:**
  - Updated task model with priority/tags fields
  - Search, filter, and sort API endpoints
  - Updated frontend components
- **AI Prompt Template:**
```
Implement priority, tags, search, filter, and sort functionality:
- Add priority and tags fields to task model
- Implement search, filter, and sort APIs
- Update frontend to support new features
- Test all intermediate features
```

**TASK-005-004:** Set up Kafka infrastructure for local deployment
- **Agent:** kubectl-ai
- **Description:** Set up Kafka infrastructure for event-driven architecture
- **Input:**
  - Kafka requirements from SPEC-005
  - Kubernetes cluster (Minikube)
- **Process:**
  - Step 1: Choose Kafka solution (Strimzi for local)
  - Step 2: Create Kafka cluster configuration
  - Step 3: Set up required topics (task-events, reminders, task-updates)
  - Step 4: Configure Kafka security and access
  - Step 5: Test Kafka connectivity
- **Output:**
  - Kafka cluster deployed on Minikube
  - Required topics created (task-events, reminders, task-updates)
  - Kafka connectivity verified
- **AI Prompt Template:**
```
Set up Kafka infrastructure for event-driven architecture:
- Deploy Kafka cluster using Strimzi on Minikube
- Create required topics (task-events, reminders, task-updates)
- Configure Kafka security and access
- Test Kafka connectivity
```

**TASK-005-005:** Install and configure Dapr runtime
- **Agent:** Kagent
- **Description:** Install Dapr runtime and configure all required components
- **Input:**
  - Kubernetes cluster (Minikube)
  - Dapr requirements from SPEC-005
- **Process:**
  - Step 1: Install Dapr CLI
  - Step 2: Initialize Dapr on Kubernetes
  - Step 3: Configure Dapr components:
    - pubsub.kafka for event streaming
    - state.postgresql for state management
    - bindings.kafka for cron/scheduler
    - secretstores.kubernetes for secrets
  - Step 4: Verify Dapr installation
- **Output:**
  - Dapr runtime installed on Minikube
  - All required Dapr components configured
  - Dapr connectivity verified
- **AI Prompt Template:**
```
Install Dapr runtime and configure all required components:
- Install Dapr CLI and initialize Dapr on Kubernetes
- Configure Dapr components: pubsub.kafka, state.postgresql, bindings.kafka, secretstores.kubernetes
- Verify Dapr installation
```

**TASK-005-006:** Deploy complete application stack to Minikube
- **Agent:** kubectl-ai
- **Description:** Deploy complete application stack with Kafka and Dapr to Minikube
- **Input:**
  - Updated application with advanced features
  - Kafka cluster
  - Dapr runtime
- **Process:**
  - Step 1: Update Helm charts for Dapr sidecar injection
  - Step 2: Deploy database (PostgreSQL)
  - Step 3: Deploy backend with Dapr sidecar
  - Step 4: Deploy frontend with Dapr sidecar
  - Step 5: Deploy notification service with Dapr sidecar
  - Step 6: Verify complete deployment
- **Output:**
  - Complete application stack deployed on Minikube
  - All services with Dapr sidecars running
  - Event-driven architecture operational
- **AI Prompt Template:**
```
Deploy complete application stack with Kafka and Dapr to Minikube:
- Update Helm charts for Dapr sidecar injection
- Deploy database, backend, frontend, and notification service with Dapr sidecars
- Verify complete deployment and event-driven functionality
```

**TASK-005-007:** Set up cloud infrastructure (OKE)
- **Agent:** kubectl-ai
- **Description:** Set up Oracle Kubernetes Engine for production deployment
- **Input:**
  - Oracle Cloud Infrastructure account
  - Cloud deployment requirements from SPEC-005
- **Process:**
  - Step 1: Create OKE cluster with appropriate resources
  - Step 2: Configure cluster networking and security
  - Step 3: Set up cluster access and authentication
  - Step 4: Install required cluster addons
  - Step 5: Verify cluster connectivity
- **Output:**
  - Production-ready OKE cluster
  - Cluster access configured
  - Required addons installed
- **AI Prompt Template:**
```
Set up Oracle Kubernetes Engine for production deployment:
- Create OKE cluster with appropriate resources
- Configure cluster networking and security
- Set up cluster access and authentication
- Install required cluster addons
- Verify cluster connectivity
```

**TASK-005-008:** Set up managed Kafka service (Redpanda Cloud)
- **Agent:** Claude Code
- **Description:** Set up managed Kafka service (Redpanda Cloud) for production
- **Input:**
  - Oracle Cloud account
  - Kafka requirements from SPEC-005
- **Process:**
  - Step 1: Create Redpanda Cloud cluster
  - Step 2: Configure required topics (task-events, reminders, task-updates)
  - Step 3: Set up security and access controls
  - Step 4: Test Kafka connectivity from OKE cluster
- **Output:**
  - Managed Kafka cluster created
  - Required topics configured
  - Security and access controls set up
- **AI Prompt Template:**
```
Set up managed Kafka service (Redpanda Cloud) for production:
- Create Redpanda Cloud cluster
- Configure required topics (task-events, reminders, task-updates)
- Set up security and access controls
- Test Kafka connectivity from OKE cluster
```

**TASK-005-009:** Deploy to cloud with production configuration
- **Agent:** kubectl-ai
- **Description:** Deploy application to OKE with production configuration
- **Input:**
  - OKE cluster
  - Managed Kafka service
  - Production-ready application
- **Process:**
  - Step 1: Update Helm charts for cloud deployment
  - Step 2: Configure Dapr for cloud environment
  - Step 3: Deploy database to cloud
  - Step 4: Deploy backend with Dapr sidecar to cloud
  - Step 5: Deploy frontend with Dapr sidecar to cloud
  - Step 6: Deploy notification service with Dapr sidecar to cloud
  - Step 7: Verify cloud deployment
- **Output:**
  - Complete application deployed to OKE
  - All services with Dapr sidecars running in cloud
  - Event-driven architecture operational in cloud
- **AI Prompt Template:**
```
Deploy application to OKE with production configuration:
- Update Helm charts for cloud deployment
- Deploy all services with Dapr sidecars to OKE
- Verify event-driven architecture operational in cloud
```

**TASK-005-010:** Set up CI/CD pipeline with GitHub Actions
- **Agent:** Claude Code
- **Description:** Set up CI/CD pipeline using GitHub Actions for automated deployments
- **Input:**
  - Application codebase
  - Cloud deployment configuration
- **Process:**
  - Step 1: Create GitHub Actions workflow files
  - Step 2: Configure build and test steps
  - Step 3: Configure deployment to Minikube for testing
  - Step 4: Configure deployment to OKE for production
  - Step 5: Test CI/CD pipeline
- **Output:**
  - GitHub Actions workflow files
  - Automated build and test pipeline
  - Automated deployment pipeline
- **AI Prompt Template:**
```
Set up CI/CD pipeline using GitHub Actions for automated deployments:
- Create GitHub Actions workflow files
- Configure build, test, and deployment steps
- Test CI/CD pipeline
```