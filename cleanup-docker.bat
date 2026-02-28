@echo off
REM =============================================================================
REM DOCKER CLEANUP SCRIPT
REM Removes unused containers, images, and build cache
REM =============================================================================

echo.
echo ========================================
echo  Docker Cleanup - Finance Todo AI Chatbot
echo ========================================
echo.

echo [1/4] Stopping unused containers...
docker stop dapr_scheduler dapr-sidecar-backend dapr_redis dapr_zipkin backend-with-dapr keen_ardinghelli finance-todo-frontend great_elbakyan condescending_pasteur peaceful_leavitt nice_sanderson distracted_raman minikube 2>nul
echo Done.

echo.
echo [2/4] Removing stopped containers...
docker rm dapr_scheduler dapr-sidecar-backend dapr_redis dapr_zipkin backend-with-dapr keen_ardinghelli finance-todo-frontend great_elbakyan condescending_pasteur peaceful_leavitt nice_sanderson distracted_raman minikube 2>nul
echo Done.

echo.
echo [3/4] Removing unused images...
docker rmi -f finance-todo-frontend:v1.0.0 2>nul
docker rmi -f gcr.io/k8s-minikube/kicbase:v0.0.49 2>nul
docker rmi -f docker/desktop-storage-provisioner:v3.0 2>nul
docker rmi -f docker/desktop-vpnkit-controller:v4.0 2>nul
docker rmi -f docker/desktop-kubernetes:kubernetes-v1.34.1-cni-v1.7.1-critools-v1.33.0-cri-dockerd-v0.3.20-1-debian 2>nul
docker rmi -f registry.k8s.io/kube-scheduler:v1.34.1 2>nul
docker rmi -f registry.k8s.io/kube-apiserver:v1.34.1 2>nul
docker rmi -f registry.k8s.io/kube-controller-manager:v1.34.1 2>nul
docker rmi -f registry.k8s.io/kube-proxy:v1.34.1 2>nul
docker rmi -f registry.k8s.io/etcd:3.6.4-0 2>nul
docker rmi -f registry.k8s.io/coredns/coredns:v1.12.1 2>nul
docker rmi -f registry.k8s.io/pause:3.10 2>nul
docker rmi -f daprio/dapr:1.11.0 2>nul
echo Done.

echo.
echo [4/4] Cleaning build cache...
docker builder prune -f -a 2>nul || echo Build cache cleanup skipped
echo Done.

echo.
echo ========================================
echo  Cleanup Complete!
echo ========================================
echo.
echo Current Docker Status:
docker system df
echo.
echo Press any key to exit...
pause >nul
