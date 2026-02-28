#!/bin/bash
# setup-minikube.sh - Script to set up Minikube for Phase 5 with Kafka and Dapr

set -e  # Exit on any error

echo "Setting up Minikube for Phase 5 deployment..."

# Check if Minikube is installed
if ! command -v minikube &> /dev/null; then
    echo "Minikube is not installed. Please install Minikube first."
    exit 1
fi

# Check if kubectl is installed
if ! command -v kubectl &> /dev/null; then
    echo "kubectl is not installed. Please install kubectl first."
    exit 1
fi

# Check if Helm is installed
if ! command -v helm &> /dev/null; then
    echo "Helm is not installed. Please install Helm first."
    exit 1
fi

echo "Starting Minikube with 4 CPUs and 8GB RAM..."
minikube start --cpus=4 --memory=8192 --driver=docker

echo "Enabling required Minikube addons..."
minikube addons enable metrics-server
minikube addons enable dashboard

echo "Waiting for Minikube to be ready..."
kubectl wait --for=condition=Ready node --all --timeout=120s

echo "Minikube setup complete!"
echo "Minikube IP: $(minikube ip)"
echo "Dashboard URL: $(minikube dashboard url)"