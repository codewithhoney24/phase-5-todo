#!/bin/bash
# setup-dapr.sh - Script to install and configure Dapr on Minikube

set -e  # Exit on any error

echo "Installing Dapr CLI..."

# Check if Dapr CLI is installed
if ! command -v dapr &> /dev/null; then
    echo "Installing Dapr CLI..."
    wget -q https://raw.githubusercontent.com/dapr/cli/master/install/install.sh -O - | /bin/bash
else
    echo "Dapr CLI is already installed."
fi

echo "Initializing Dapr on Kubernetes..."
dapr init -k

echo "Waiting for Dapr to be ready..."
kubectl wait --for=condition=Ready pods --all -n dapr-system --timeout=180s

echo "Applying Dapr component configurations..."
kubectl apply -f ./dapr/components/
kubectl apply -f ./dapr/configs/

echo "Dapr setup complete!"
dapr status -k