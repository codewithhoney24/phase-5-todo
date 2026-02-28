# Phase 5 Research Document

## Overview
This document captures research findings for the implementation of Phase 5 of the Finance Todo AI Chatbot, focusing on advanced features with event-driven architecture using Kafka and Dapr on Oracle Kubernetes Engine.

## Decision: Oracle Cloud Infrastructure Setup
**Rationale:** Oracle Cloud Infrastructure (OCI) was chosen as the production platform based on the project constitution, which mandates Oracle Kubernetes Engine (OKE) as the production target. The "Always Free" tier provides 4 OCPUs and 24GB RAM, which is sufficient for the initial deployment of the Finance Todo AI Chatbot.

**Alternatives considered:**
- Azure AKS: Discarded due to constitution mandate
- Google GKE: Discarded due to constitution mandate
- AWS EKS: Discarded due to constitution mandate

## Decision: Redpanda Cloud for Kafka
**Rationale:** Redpanda Cloud was selected as the Kafka-compatible service for the event-driven architecture. It offers a free serverless tier that aligns with the project's budget constraints while providing the necessary Kafka functionality for pub/sub messaging between services.

**Alternatives considered:**
- Self-hosted Kafka on OKE: More complex to manage and maintain
- Confluent Cloud: Has a limited free tier but requires credit card
- Apache Kafka on OCI: Would require more infrastructure management

## Decision: Neon DB for PostgreSQL
**Rationale:** Neon DB was selected as the PostgreSQL provider based on the project constitution. It offers a generous free tier with serverless capabilities, making it ideal for the project's needs while keeping costs low.

**Alternatives considered:**
- OCI Autonomous Database: Would incur costs beyond the free tier
- Self-hosted PostgreSQL on OKE: More complex to manage and maintain

## Decision: Dapr for Distributed Runtime
**Rationale:** Dapr (Distributed Application Runtime) was mandated by the project constitution as the distributed runtime. It provides the necessary building blocks (pub/sub, state management, secrets, service invocation) to implement the event-driven architecture while abstracting away infrastructure concerns.

**Alternatives considered:**
- Direct Kafka clients: Would violate the constitution's mandate for Dapr abstraction
- Custom service mesh: Would be more complex and not align with the architecture principles

## Decision: WebSocket for Real-time Sync
**Rationale:** WebSocket protocol was chosen for real-time synchronization between clients based on industry best practices for real-time bidirectional communication. FastAPI provides excellent support for WebSockets, making it a natural choice for the websocket-service.

**Alternatives considered:**
- Server-Sent Events (SSE): Unidirectional communication only
- Long polling: Higher latency and resource usage
- Push notifications: Would require mobile app infrastructure

## Decision: Alembic for Database Migrations
**Rationale:** Alembic is the standard migration tool for SQLAlchemy-based applications, which is what FastAPI typically uses. It provides a robust way to manage database schema changes and is well-integrated with the Python ecosystem.

**Alternatives considered:**
- Raw SQL scripts: Less manageable and prone to errors
- Django migrations: Not applicable since we're not using Django

## Decision: GitHub Actions for CI/CD
**Rationale:** GitHub Actions was chosen for the CI/CD pipeline based on the project constitution, which mandates GitOps CI/CD with automated build → push → deploy to OKE. It integrates seamlessly with GitHub repositories and provides the necessary capabilities for the deployment workflow.

**Alternatives considered:**
- Jenkins: More complex setup and maintenance
- GitLab CI/CD: Would require migrating from GitHub
- CircleCI: Additional cost considerations

## Decision: Prometheus + Grafana for Monitoring
**Rationale:** Prometheus and Grafana are industry-standard tools for monitoring Kubernetes applications. They integrate well with OKE and provide comprehensive metrics collection and visualization capabilities.

**Alternatives considered:**
- OCI Monitoring: Would tie the solution to Oracle-specific tools
- ELK Stack: More complex setup for the project's needs

## Implementation Patterns

### Dapr Pub/Sub Pattern
The implementation will follow the Dapr pub/sub pattern for event-driven communication:
- Services publish events to Dapr using HTTP API
- Dapr handles the actual Kafka communication
- Subscription endpoints are implemented as HTTP endpoints in services
- Dapr automatically delivers messages to subscribed services

### Dapr State Management Pattern
For conversation state and other stateful data:
- Services interact with Dapr sidecar via HTTP API
- Dapr handles persistence to PostgreSQL
- This abstracts the database connection from the application code

### Dapr Secrets Pattern
For secure credential management:
- Credentials stored in Kubernetes Secrets
- Services access credentials via Dapr Secrets API
- No hardcoded credentials in application code

### Dapr Jobs API Pattern
For scheduled operations like reminders:
- Use Dapr Jobs API to schedule exact-time callbacks
- Callback endpoints in services handle the scheduled operations
- This provides precise timing without polling overhead

## Security Considerations

### Network Security
- Private worker nodes in OKE
- Security lists restricting inbound traffic
- VCN with proper subnet isolation

### Secrets Management
- All secrets stored in Kubernetes Secrets
- Accessed via Dapr Secrets API
- No hardcoded credentials in code or configuration

### Image Security
- Regular vulnerability scanning of Docker images
- Use of minimal base images
- Non-root user execution in containers

## Performance Considerations

### Scaling
- Horizontal Pod Autoscaling configured for backend services
- Resource requests and limits defined for all deployments
- Proper sizing of OKE cluster nodes

### Event Processing
- Kafka partitioning by user_id to ensure ordering within user context
- Consumer groups for different services to prevent duplication
- Proper retention policies for different event types

## Deployment Strategy

### Blue-Green Deployment
- Use Helm upgrades with rollback capabilities
- Health checks before promoting deployments
- Gradual rollout to minimize downtime risk

### Environment Separation
- Separate values files for local (Minikube) and production (OKE)
- Different Kafka topics and configurations per environment
- Isolated Neon DB connections per environment