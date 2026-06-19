from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import secrets
import time
import httpx
import os
from prometheus_fastapi_instrumentator import Instrumentator
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(name)s %(message)s')
logger = logging.getLogger("order-service")

app = FastAPI(title="RetailVerse Order Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
Instrumentator().instrument(app).expose(app)

PRODUCT_SERVICE_URL = os.getenv("PRODUCT_SERVICE_URL", "http://product-service:8002")
PAYMENT_SERVICE_URL = os.getenv("PAYMENT_SERVICE_URL", "http://payment-service:8004")

# In-memory store
orders_db = {}

class OrderItem(BaseModel):
    product_id: str
    quantity: int

class OrderCreate(BaseModel):
    user_id: str
    items: List[OrderItem]
    shipping_address: str

class OrderStatusUpdate(BaseModel):
    status: str

@app.get("/health")
def health():
    return {"status": "healthy", "service": "order-service", "total_orders": len(orders_db)}

@app.get("/")
def root():
    return {"service": "order-service", "version": "1.0.0"}

@app.post("/orders", status_code=201)
def create_order(order: OrderCreate):
    order_id = secrets.token_hex(8)
    order_items = []
    total_amount = 0.0

    # Validate products, calculate total, and reserve stock
    for item in order.items:
        try:
            with httpx.Client(timeout=5.0) as client:
                resp = client.get(f"{PRODUCT_SERVICE_URL}/products/{item.product_id}")
                if resp.status_code != 200:
                    raise HTTPException(status_code=400, detail=f"Product {item.product_id} not found")
                product = resp.json()
                if product.get("current_stock", 0) < item.quantity:
                    raise HTTPException(status_code=400, detail=f"Insufficient stock for {product['name']}")
                item_total = product["price"] * item.quantity
                total_amount += item_total
                order_items.append({
                    "product_id": item.product_id,
                    "product_name": product["name"],
                    "quantity": item.quantity,
                    "unit_price": product["price"],
                    "item_total": item_total
                })
                # ── Deduct stock immediately on order creation ──
                reserve_resp = client.post(
                    f"{PRODUCT_SERVICE_URL}/products/{item.product_id}/inventory/reserve",
                    params={"quantity": item.quantity}
                )
                if reserve_resp.status_code != 200:
                    logger.warning(f"Stock reservation failed for {item.product_id}: {reserve_resp.text}")
                else:
                    logger.info(f"Reserved {item.quantity} units of {item.product_id}")
        except httpx.RequestError:
            logger.warning(f"Could not reach product-service for {item.product_id}, using mock data")
            # Fallback mock for demo
            item_total = 99.99 * item.quantity
            total_amount += item_total
            order_items.append({
                "product_id": item.product_id,
                "product_name": "Mock Product",
                "quantity": item.quantity,
                "unit_price": 99.99,
                "item_total": item_total
            })

    order_record = {
        "id": order_id,
        "user_id": order.user_id,
        "items": order_items,
        "shipping_address": order.shipping_address,
        "total_amount": round(total_amount, 2),
        "status": "pending",
        "payment_status": "unpaid",
        "created_at": time.time(),
        "updated_at": time.time()
    }
    orders_db[order_id] = order_record
    logger.info(f"Order created: {order_id} for user {order.user_id}, total: {total_amount}")
    return {"message": "Order created successfully", "order_id": order_id, "total_amount": round(total_amount, 2)}

@app.get("/orders/{order_id}")
def get_order(order_id: str):
    order = orders_db.get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@app.get("/orders")
def list_orders(user_id: Optional[str] = Query(None), status: Optional[str] = Query(None)):
    results = list(orders_db.values())
    if user_id:
        results = [o for o in results if o["user_id"] == user_id]
    if status:
        results = [o for o in results if o["status"] == status]
    return {"orders": results, "total": len(results)}

@app.put("/orders/{order_id}/status")
def update_order_status(order_id: str, update: OrderStatusUpdate):
    valid_statuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]
    if update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    if order_id not in orders_db:
        raise HTTPException(status_code=404, detail="Order not found")
    orders_db[order_id]["status"] = update.status
    orders_db[order_id]["updated_at"] = time.time()
    logger.info(f"Order {order_id} status updated to {update.status}")
    return {"message": "Order status updated", "order_id": order_id, "new_status": update.status}

@app.delete("/orders/{order_id}")
def cancel_order(order_id: str):
    if order_id not in orders_db:
        raise HTTPException(status_code=404, detail="Order not found")
    if orders_db[order_id]["status"] in ["shipped", "delivered"]:
        raise HTTPException(status_code=400, detail="Cannot cancel order that is already shipped or delivered")
    orders_db[order_id]["status"] = "cancelled"
    orders_db[order_id]["updated_at"] = time.time()
    logger.info(f"Order {order_id} cancelled")
    return {"message": "Order cancelled successfully"}

@app.get("/orders/user/{user_id}")
def get_user_orders(user_id: str):
    user_orders = [o for o in orders_db.values() if o["user_id"] == user_id]
    return {"user_id": user_id, "orders": user_orders, "total": len(user_orders)}
