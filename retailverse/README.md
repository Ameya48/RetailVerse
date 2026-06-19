# RetailVerse – Global Marketplace Ecosystem
**ITM Skills University | Case Study 89 | DevOps Project**

## Architecture Overview

RetailVerse is a microservices-based e-commerce marketplace. Each domain is an independently deployable Python/FastAPI service.

```
┌─────────────────────────────────────────────────────────────┐
│                     RetailVerse Platform                     │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │ user-service │  │product-service│  │  order-service   │  │
│  │   :8001      │  │    :8002      │  │     :8003        │  │
│  └──────────────┘  └──────────────┘  └──────┬───────────┘  │
│                                              │              │
│                                    ┌─────────▼──────────┐  │
│                                    │  payment-service   │  │
│                                    │      :8004         │  │
│                                    └────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Services

| Service          | Port | Responsibility                              |
|------------------|------|---------------------------------------------|
| user-service     | 8001 | Registration, Login, Token validation       |
| product-service  | 8002 | Product catalog, Inventory management       |
| order-service    | 8003 | Order creation, tracking, status updates    |
| payment-service  | 8004 | Payment processing, refunds, stats          |

## API Endpoints Summary

### User Service (port 8001)
| Method | Endpoint              | Description              |
|--------|-----------------------|--------------------------|
| GET    | /health               | Health check             |
| POST   | /users/register       | Register new user        |
| POST   | /users/login          | Login and get token      |
| GET    | /users/{user_id}      | Get user by ID           |
| GET    | /users                | List all users           |
| GET    | /validate-token       | Validate bearer token    |

### Product Service (port 8002)
| Method | Endpoint                              | Description              |
|--------|---------------------------------------|--------------------------|
| GET    | /health                               | Health check             |
| POST   | /products                             | Create product           |
| GET    | /products                             | List products (filterable)|
| GET    | /products/{id}                        | Get product              |
| PUT    | /products/{id}                        | Update product           |
| GET    | /products/{id}/inventory              | Check stock              |
| PUT    | /products/{id}/inventory              | Update stock             |
| POST   | /products/{id}/inventory/reserve      | Reserve stock for order  |
| GET    | /categories                           | List categories          |

### Order Service (port 8003)
| Method | Endpoint                  | Description              |
|--------|---------------------------|--------------------------|
| GET    | /health                   | Health check             |
| POST   | /orders                   | Create order             |
| GET    | /orders                   | List orders              |
| GET    | /orders/{id}              | Get order                |
| PUT    | /orders/{id}/status       | Update order status      |
| DELETE | /orders/{id}              | Cancel order             |
| GET    | /orders/user/{user_id}    | Get orders by user       |

### Payment Service (port 8004)
| Method | Endpoint                          | Description              |
|--------|-----------------------------------|--------------------------|
| GET    | /health                           | Health check             |
| POST   | /payments                         | Process payment          |
| GET    | /payments/{id}                    | Get payment              |
| GET    | /payments                         | List payments            |
| POST   | /payments/{id}/refund             | Process refund           |
| GET    | /payments/stats/summary           | Payment statistics       |

## Running Locally

### Prerequisites
- Docker Desktop installed and running
- Docker Compose v2+

### Start all services
```bash
cd retailverse
docker-compose up --build
```

### Stop all services
```bash
docker-compose down
```

### Check service health
```bash
curl http://localhost:8001/health   # user-service
curl http://localhost:8002/health   # product-service
curl http://localhost:8003/health   # order-service
curl http://localhost:8004/health   # payment-service
```

## Quick API Test Flow

```bash
# 1. Register a user
curl -X POST http://localhost:8001/users/register \
  -H "Content-Type: application/json" \
  -d '{"name": "John Doe", "email": "john@example.com", "password": "pass123"}'

# 2. Login
curl -X POST http://localhost:8001/users/login \
  -H "Content-Type: application/json" \
  -d '{"email": "john@example.com", "password": "pass123"}'

# 3. List products
curl http://localhost:8002/products

# 4. Create an order (use product_id from step 3)
curl -X POST http://localhost:8003/orders \
  -H "Content-Type: application/json" \
  -d '{"user_id": "<user_id>", "items": [{"product_id": "<product_id>", "quantity": 1}], "shipping_address": "123 Main St"}'

# 5. Process payment (use order_id from step 4)
curl -X POST http://localhost:8004/payments \
  -H "Content-Type: application/json" \
  -d '{"order_id": "<order_id>", "user_id": "<user_id>", "amount": 1299.99, "currency": "USD", "payment_method": "card", "payment_details": {"card": "**** **** **** 1234"}}'
```

## Swagger UI (Interactive Docs)
Each service exposes auto-generated API docs:
- User Service: http://localhost:8001/docs
- Product Service: http://localhost:8002/docs
- Order Service: http://localhost:8003/docs
- Payment Service: http://localhost:8004/docs

## Prometheus Metrics
Each service exposes `/metrics` endpoint for Prometheus scraping:
- http://localhost:8001/metrics
- http://localhost:8002/metrics
- http://localhost:8003/metrics
- http://localhost:8004/metrics

## Tech Stack
- **Language**: Python 3.11
- **Framework**: FastAPI
- **Server**: Uvicorn (ASGI)
- **Containerization**: Docker
- **Orchestration**: Docker Compose (local), Kubernetes (production)
- **Observability**: Prometheus metrics built-in
