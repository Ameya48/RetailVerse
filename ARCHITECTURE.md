# RetailVerse – Architecture Documentation
**ITM Skills University | Case Study 89 | DevOps Implementation**

---

## System Architecture Diagram

```
                          ┌─────────────────────────────────────────────────────────┐
                          │               INTERNET / CLIENTS                        │
                          └─────────────────────────┬───────────────────────────────┘
                                                    │
                          ┌─────────────────────────▼───────────────────────────────┐
                          │           NGINX INGRESS CONTROLLER                      │
                          │     Rate Limiting | TLS Termination | Routing           │
                          └──┬──────────┬─────────────┬────────────┬───────────────┘
                             │          │             │            │
               ┌─────────────▼──┐  ┌───▼──────┐  ┌──▼───────┐  ┌▼──────────┐
               │  user-service  │  │ product  │  │  order   │  │ payment   │
               │   (2-10 pods)  │  │ service  │  │ service  │  │ service   │
               │   HPA: CPU 60% │  │(2-15 pod)│  │(2-20 pod)│  │(3-20 pod) │
               └────────────────┘  └──────────┘  └────┬─────┘  └─────┬─────┘
                                                       │              │
                                       ┌───────────────┘              │
                                       │  calls product-service        │
                                       │  calls payment-service ───────┘
                                       │
               ┌───────────────────────▼─────────────────────────────────────────┐
               │                   KUBERNETES CLUSTER (EKS)                      │
               │  Namespace: retailverse                                         │
               │  NetworkPolicies: service-to-service only                       │
               │  Secrets: JWT key, DB URL, Redis URL                            │
               └───────────────────────┬─────────────────────────────────────────┘
                                       │
               ┌───────────────────────▼─────────────────────────────────────────┐
               │                    DATA LAYER (AWS)                             │
               │   RDS PostgreSQL (Multi-AZ) │ ElastiCache Redis (Replicated)   │
               └─────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────────┐
│                         OBSERVABILITY LAYER                                      │
│                                                                                  │
│  Prometheus (:9090)  →  scrapes /metrics from all 4 services every 15s          │
│  Grafana (:3000)     →  dashboards: request rate, payment stats, latency         │
│  Alertmanager        →  fires alerts: ServiceDown, HighErrorRate, PaymentFail    │
│                                                                                  │
│  Filebeat (DaemonSet) → collects logs from all pods                              │
│  Logstash            → parses and transforms logs                                │
│  Elasticsearch       → indexes logs                                              │
│  Kibana (:5601)      → search and visualize logs                                 │
└──────────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────────┐
│                           CI/CD PIPELINE (Jenkins)                               │
│                                                                                  │
│  GitHub Push                                                                     │
│       ↓                                                                          │
│  [1] Checkout Code                                                               │
│       ↓                                                                          │
│  [2] Lint (parallel: all 4 services)                                             │
│       ↓                                                                          │
│  [3] Build Docker Images (parallel: all 4)                                       │
│       ↓                                                                          │
│  [4] Security Scan (Trivy — CVE detection)                                       │
│       ↓                                                                          │
│  [5] Integration Tests (docker-compose up → health checks → down)                │
│       ↓                                                                          │
│  [6] Push to Docker Hub                                                          │
│       ↓                                                                          │
│  [7] kubectl apply → deploy to EKS                                               │
│       ↓                                                                          │
│  [8] Smoke Tests → verify pods running                                           │
└──────────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────────┐
│                      INFRASTRUCTURE (Terraform)                                  │
│                                                                                  │
│  AWS VPC (10.0.0.0/16)                                                           │
│    ├── 3 Private Subnets (EKS nodes, RDS, Redis)                                 │
│    ├── 3 Public Subnets (Load Balancers, NAT Gateways)                           │
│    └── 3 NAT Gateways (one per AZ for HA)                                        │
│                                                                                  │
│  EKS Cluster (v1.29)                                                             │
│    ├── Node Group: general (t3.medium × 2-10)                                    │
│    └── Node Group: payment (t3.medium × 2-6, tainted for isolation)              │
│                                                                                  │
│  RDS PostgreSQL 15 (Multi-AZ, 7-day backups)                                     │
│  ElastiCache Redis (2 nodes, encrypted)                                          │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

## Evaluation Scenario Coverage

| Scenario | How It's Handled |
|---|---|
| **Payment failures** | 10% simulated failure rate, structured error response, Prometheus alert |
| **Traffic spikes (20x)** | HPA scales pods from 2 → 20 automatically on CPU threshold |
| **Warehouse disruptions** | order-service fallback mock, liveness probes restart unhealthy pods |
| **Cyberattacks** | NetworkPolicies block lateral movement, rate limiting at Ingress, non-root containers |
| **Database failures** | RDS Multi-AZ automatic failover, 7-day backup retention |
| **Infrastructure outages** | Multi-AZ deployment, rolling updates (0 maxUnavailable), pod restart policies |

---

## Technology Stack

| Layer | Technology |
|---|---|
| Application | Python 3.11 + FastAPI + Uvicorn |
| Containerization | Docker 24+ |
| Orchestration | Kubernetes (EKS v1.29) |
| Infrastructure | Terraform 1.6 + AWS |
| CI/CD | Jenkins (declarative pipeline) |
| Monitoring | Prometheus + Grafana |
| Logging | ELK Stack (Elasticsearch + Logstash + Kibana + Filebeat) |
| Security | K8s NetworkPolicies + Secrets + RBAC + Trivy |
| Local Dev | Docker Compose |

---

## Service Communication Map

```
UI (React :5175)
    ├── GET/POST  http://localhost:8001  →  user-service
    ├── GET/POST  http://localhost:8002  →  product-service
    ├── GET/POST  http://localhost:8003  →  order-service
    └── GET/POST  http://localhost:8004  →  payment-service

order-service (internal)
    ├── GET  http://product-service:8002/products/{id}     check stock
    └── POST http://payment-service:8004/payments          process payment
```

---

## Running the Project

### Local Development
```bash
cd retailverse
docker compose up --build
# UI: http://localhost:5175
# APIs: :8001 :8002 :8003 :8004
```

### Deploy to Kubernetes (local kind cluster)
```bash
# 1. Create cluster
kind create cluster --name retailverse

# 2. Build and load images
docker build -t retailverse/user-service:latest ./retailverse/user-service
kind load docker-image retailverse/user-service:latest --name retailverse
# repeat for all 4 services

# 3. Apply manifests
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/security/secrets.yaml
kubectl apply -f k8s/services/
kubectl apply -f k8s/monitoring/
kubectl apply -f k8s/logging/

# 4. Check pods
kubectl get pods -n retailverse
```

### Deploy to AWS (Terraform)
```bash
cd terraform
terraform init
terraform plan -var="db_password=YourSecurePassword"
terraform apply -var="db_password=YourSecurePassword"
```
