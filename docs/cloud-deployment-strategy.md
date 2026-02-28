# Cloud Deployment Strategy for Phase 5

## Overview
This document outlines the cloud deployment strategy for the Finance Todo AI Chatbot, focusing on Oracle Cloud Infrastructure (OCI) and Oracle Kubernetes Engine (OKE) as specified in the constitution.

## Oracle Cloud Infrastructure (OCI) Setup

### OKE Cluster Creation
The production deployment will utilize Oracle Kubernetes Engine (OKE) which offers an "Always Free" tier with 4 OCPUs and 24GB RAM, ensuring no credit card charges after the trial period.

#### Prerequisites
- Oracle Cloud account
- OCI CLI installed and configured
- Appropriate IAM permissions

#### OKE Cluster Configuration
```bash
# Create an OKE cluster using the OCI CLI
oci ce cluster create \
  --name finance-todo-chatbot-cluster \
  --kubernetes-version 1.28 \
  --vcn-id <your-vcn-id> \
  --service-lb-subnet-ids <subnet-id-1>,<subnet-id-2> \
  --nodes-lb-subnet-ids <subnet-id-3>,<subnet-id-4> \
  --node-pool-name finance-todo-nodepool \
  --node-pool-shape VM.Standard3.Flex \
  --node-pool-ocpus 4 \
  --node-pool-memory 24 \
  --node-pool-count 1 \
  --ssh-public-key-file ~/.ssh/id_rsa.pub
```

### Networking Configuration
- Virtual Cloud Network (VCN) with public and private subnets
- Load balancer subnets for external access
- Security lists allowing necessary traffic (HTTP/HTTPS, SSH, etc.)

### Identity and Access Management (IAM)
- Create a group for OKE administrators
- Assign appropriate policies for cluster management
- Set up API keys for programmatic access

## Redpanda Cloud Setup

### Account Creation
- Sign up for Redpanda Cloud account
- Create a Serverless cluster (free tier available)
- Create topics: task-events, reminders, task-updates

### Configuration
- Note the bootstrap server URL and credentials
- Configure security settings (SASL/SCRAM for authentication)

## Dapr Configuration for OKE

### Installation
Dapr will be installed on the OKE cluster using the following commands:

```bash
# Add the Dapr Helm repo
helm repo add dapr https://dapr.github.io/helm-charts
helm repo update

# Install Dapr on the OKE cluster
helm install dapr dapr/dapr --namespace dapr-system --create-namespace --wait
```

### Component Configuration
Dapr components will be configured specifically for the production environment:

1. **pubsub.kafka** - Pointing to Redpanda Cloud
2. **state.postgresql** - Pointing to Neon DB
3. **secretstores.kubernetes** - Using OKE's native secrets
4. **bindings.kafka** - For scheduled operations

## Deployment Strategy

### Helm Charts
Reusable Helm charts will be created that can work across both Minikube (local) and OKE (production) environments with environment-specific values files.

#### Production Values (values-production.yaml)
```yaml
# Configuration specific to OKE production environment
global:
  environment: production
  
frontend:
  replicaCount: 2
  resources:
    requests:
      cpu: 100m
      memory: 128Mi
    limits:
      cpu: 500m
      memory: 256Mi
  service:
    type: LoadBalancer  # OKE supports LoadBalancer
    
backend:
  replicaCount: 3
  resources:
    requests:
      cpu: 200m
      memory: 256Mi
    limits:
      cpu: 1000m
      memory: 512Mi
  autoscaling:
    enabled: true
    minReplicas: 3
    maxReplicas: 10
    targetCPUUtilizationPercentage: 70
    
database:
  enabled: false  # Using external Neon DB
  
image:
  registry: ocir.io  # Oracle Cloud Infrastructure Registry
  repository: <tenancy-name>/finance-todo-chatbot
  tag: latest
```

#### Local Values (values-local.yaml)
```yaml
# Configuration specific to Minikube local environment
global:
  environment: local
  
frontend:
  replicaCount: 1
  service:
    type: NodePort  # Minikube uses NodePort
    
backend:
  replicaCount: 1
  autoscaling:
    enabled: false
    
database:
  enabled: true  # Deploy PostgreSQL locally for development
  persistence:
    enabled: true
    size: 5Gi
    
image:
  registry: ""
  repository: todo-backend
  tag: dev
```

## CI/CD Pipeline with GitHub Actions

### Workflow Configuration
The CI/CD pipeline will be configured in `.github/workflows/deploy.yml`:

```yaml
name: Deploy to OKE

on:
  push:
    branches: [ main ]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
    - name: Checkout code
      uses: actions/checkout@v3

    - name: Setup OCI CLI
      uses: oracle-actions/setup-oci-cli@v1
      with:
        tenancy-id: ${{ secrets.OCI_TENANCY_ID }}
        user-id: ${{ secrets.OCI_USER_ID }}
        fingerprint: ${{ secrets.OCI_FINGERPRINT }}
        private-key: ${{ secrets.OCI_PRIVATE_KEY }}
        region: ${{ secrets.OCI_REGION }}

    - name: Login to OCIR
      run: |
        echo '${{ secrets.OCI_AUTH_TOKEN }}' | docker login -u ${{ secrets.OCI_USERNAME }} --password-stdin ${{ secrets.OCI_REGISTRY_URL }}

    - name: Build and push Docker images
      run: |
        docker build -t ${{ secrets.OCI_REGISTRY_URL }}/todo-frontend:${{ github.sha }} ./frontend
        docker push ${{ secrets.OCI_REGISTRY_URL }}/todo-frontend:${{ github.sha }}
        
        docker build -t ${{ secrets.OCI_REGISTRY_URL }}/todo-backend:${{ github.sha }} ./backend
        docker push ${{ secrets.OCI_REGISTRY_URL }}/todo-backend:${{ github.sha }}

    - name: Configure kubectl for OKE
      run: |
        oci ce cluster create-kubeconfig --cluster-id ${{ secrets.OKE_CLUSTER_ID }} --file $HOME/.kube/config --region ${{ secrets.OCI_REGION }}

    - name: Deploy to OKE
      run: |
        # Update image tags in Helm values
        sed -i "s|tag: latest|tag: ${{ github.sha }}|g" helm/values-production.yaml
        
        # Deploy using Helm
        helm upgrade --install finance-todo-chatbot ./helm -f helm/values-production.yaml --namespace todo-app --create-namespace
```

## Monitoring and Observability

### Prometheus and Grafana
Prometheus and Grafana will be deployed in the OKE cluster for monitoring:

```bash
# Deploy kube-prometheus-stack
helm install monitoring prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace \
  --set grafana.adminPassword=${GRAFANA_PASSWORD} \
  --set prometheus.server.persistentVolume.enabled=true \
  --set prometheus.server.persistentVolume.size=10Gi
```

### Logging
Structured JSON logging will be implemented across all services, with logs aggregated using Fluent Bit or similar tools.

### Alerts
Alerts will be configured for:
- Pod crashes
- High Kafka consumer lag
- Reminder delivery failures
- Database connection issues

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

## Rollback Strategy
- Blue-green deployment pattern
- Helm rollback capabilities
- Health checks before promoting deployments

## Disaster Recovery
- Regular backups of Neon DB
- Infrastructure as Code (Terraform) for quick recreation
- Documentation of manual recovery procedures