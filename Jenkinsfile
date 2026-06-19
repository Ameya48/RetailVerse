pipeline {
    agent any

    environment {
        DOCKER_REGISTRY = "docker.io/retailverse"
        IMAGE_TAG        = "${env.BUILD_NUMBER}"
        KUBECONFIG       = credentials('kubeconfig')
        DOCKER_CREDS     = credentials('docker-hub-credentials')
    }

    stages {

        // ── 1. Checkout ──────────────────────────────────────
        stage('Checkout') {
            steps {
                echo '📥 Checking out source code...'
                checkout scm
            }
        }

        // ── 2. Code Quality ──────────────────────────────────
        stage('Code Quality') {
            parallel {
                stage('Lint: user-service') {
                    steps {
                        dir('retailverse/user-service') {
                            sh 'pip install flake8 --quiet && flake8 app.py --max-line-length=120 || true'
                        }
                    }
                }
                stage('Lint: product-service') {
                    steps {
                        dir('retailverse/product-service') {
                            sh 'pip install flake8 --quiet && flake8 app.py --max-line-length=120 || true'
                        }
                    }
                }
                stage('Lint: order-service') {
                    steps {
                        dir('retailverse/order-service') {
                            sh 'pip install flake8 --quiet && flake8 app.py --max-line-length=120 || true'
                        }
                    }
                }
                stage('Lint: payment-service') {
                    steps {
                        dir('retailverse/payment-service') {
                            sh 'pip install flake8 --quiet && flake8 app.py --max-line-length=120 || true'
                        }
                    }
                }
            }
        }

        // ── 3. Build Docker Images ────────────────────────────
        stage('Build Docker Images') {
            parallel {
                stage('Build: user-service') {
                    steps {
                        echo '🐳 Building user-service image...'
                        sh "docker build -t ${DOCKER_REGISTRY}/user-service:${IMAGE_TAG} ./retailverse/user-service"
                        sh "docker tag ${DOCKER_REGISTRY}/user-service:${IMAGE_TAG} ${DOCKER_REGISTRY}/user-service:latest"
                    }
                }
                stage('Build: product-service') {
                    steps {
                        echo '🐳 Building product-service image...'
                        sh "docker build -t ${DOCKER_REGISTRY}/product-service:${IMAGE_TAG} ./retailverse/product-service"
                        sh "docker tag ${DOCKER_REGISTRY}/product-service:${IMAGE_TAG} ${DOCKER_REGISTRY}/product-service:latest"
                    }
                }
                stage('Build: order-service') {
                    steps {
                        echo '🐳 Building order-service image...'
                        sh "docker build -t ${DOCKER_REGISTRY}/order-service:${IMAGE_TAG} ./retailverse/order-service"
                        sh "docker tag ${DOCKER_REGISTRY}/order-service:${IMAGE_TAG} ${DOCKER_REGISTRY}/order-service:latest"
                    }
                }
                stage('Build: payment-service') {
                    steps {
                        echo '🐳 Building payment-service image...'
                        sh "docker build -t ${DOCKER_REGISTRY}/payment-service:${IMAGE_TAG} ./retailverse/payment-service"
                        sh "docker tag ${DOCKER_REGISTRY}/payment-service:${IMAGE_TAG} ${DOCKER_REGISTRY}/payment-service:latest"
                    }
                }
            }
        }

        // ── 4. Security Scan ──────────────────────────────────
        stage('Security Scan') {
            steps {
                echo '🔒 Running Trivy vulnerability scan...'
                sh """
                    docker run --rm aquasec/trivy:latest image \
                        --exit-code 0 \
                        --severity HIGH,CRITICAL \
                        --no-progress \
                        ${DOCKER_REGISTRY}/payment-service:${IMAGE_TAG}
                """
            }
        }

        // ── 5. Integration Health Check ───────────────────────
        stage('Integration Tests') {
            steps {
                echo '🧪 Running integration health checks...'
                sh '''
                    cd retailverse
                    docker compose up -d --build
                    sleep 20

                    # Health check all 4 services
                    curl -f http://localhost:8001/health || exit 1
                    curl -f http://localhost:8002/health || exit 1
                    curl -f http://localhost:8003/health || exit 1
                    curl -f http://localhost:8004/health || exit 1

                    # Functional test: list products
                    PRODUCTS=$(curl -s http://localhost:8002/products | python3 -c "import sys,json; d=json.load(sys.stdin); exit(0 if d['total'] > 0 else 1)")

                    # Functional test: payment stats
                    curl -f http://localhost:8004/payments/stats/summary || exit 1

                    echo "✅ All integration tests passed"
                    docker compose down
                '''
            }
        }

        // ── 6. Push Images ────────────────────────────────────
        stage('Push to Registry') {
            steps {
                echo '📤 Pushing images to Docker Hub...'
                sh "echo ${DOCKER_CREDS_PSW} | docker login -u ${DOCKER_CREDS_USR} --password-stdin"
                sh "docker push ${DOCKER_REGISTRY}/user-service:${IMAGE_TAG}"
                sh "docker push ${DOCKER_REGISTRY}/user-service:latest"
                sh "docker push ${DOCKER_REGISTRY}/product-service:${IMAGE_TAG}"
                sh "docker push ${DOCKER_REGISTRY}/product-service:latest"
                sh "docker push ${DOCKER_REGISTRY}/order-service:${IMAGE_TAG}"
                sh "docker push ${DOCKER_REGISTRY}/order-service:latest"
                sh "docker push ${DOCKER_REGISTRY}/payment-service:${IMAGE_TAG}"
                sh "docker push ${DOCKER_REGISTRY}/payment-service:latest"
            }
        }

        // ── 7. Deploy to Kubernetes ───────────────────────────
        stage('Deploy to Kubernetes') {
            steps {
                echo '☸️  Deploying to Kubernetes cluster...'
                sh "kubectl apply -f k8s/namespace.yaml"
                sh "kubectl apply -f k8s/security/secrets.yaml"
                sh "kubectl apply -f k8s/services/"
                sh "kubectl apply -f k8s/monitoring/"
                sh "kubectl apply -f k8s/logging/"

                // Update image tags to this build
                sh "kubectl set image deployment/user-service user-service=${DOCKER_REGISTRY}/user-service:${IMAGE_TAG} -n retailverse"
                sh "kubectl set image deployment/product-service product-service=${DOCKER_REGISTRY}/product-service:${IMAGE_TAG} -n retailverse"
                sh "kubectl set image deployment/order-service order-service=${DOCKER_REGISTRY}/order-service:${IMAGE_TAG} -n retailverse"
                sh "kubectl set image deployment/payment-service payment-service=${DOCKER_REGISTRY}/payment-service:${IMAGE_TAG} -n retailverse"

                // Wait for rollout
                sh "kubectl rollout status deployment/user-service -n retailverse --timeout=120s"
                sh "kubectl rollout status deployment/product-service -n retailverse --timeout=120s"
                sh "kubectl rollout status deployment/order-service -n retailverse --timeout=120s"
                sh "kubectl rollout status deployment/payment-service -n retailverse --timeout=120s"

                echo '✅ Deployment complete!'
            }
        }

        // ── 8. Post-Deploy Verification ───────────────────────
        stage('Smoke Test') {
            steps {
                echo '💨 Running smoke tests on cluster...'
                sh '''
                    kubectl exec -n retailverse \
                        $(kubectl get pod -n retailverse -l app=user-service -o jsonpath="{.items[0].metadata.name}") \
                        -- curl -s http://localhost:8001/health
                '''
            }
        }
    }

    post {
        success {
            echo """
            ╔══════════════════════════════════════╗
            ║  ✅ PIPELINE SUCCESS                  ║
            ║  Build: #${env.BUILD_NUMBER}          ║
            ║  All services deployed to K8s         ║
            ╚══════════════════════════════════════╝
            """
        }
        failure {
            echo """
            ╔══════════════════════════════════════╗
            ║  ❌ PIPELINE FAILED                   ║
            ║  Build: #${env.BUILD_NUMBER}          ║
            ║  Check logs above for details         ║
            ╚══════════════════════════════════════╝
            """
        }
        always {
            // Clean up local docker images to save space
            sh "docker image prune -f || true"
        }
    }
}
