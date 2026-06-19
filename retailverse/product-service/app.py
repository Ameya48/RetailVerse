from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import secrets
import time
from prometheus_fastapi_instrumentator import Instrumentator
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(name)s %(message)s')
logger = logging.getLogger("product-service")

app = FastAPI(title="RetailVerse Product Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
Instrumentator().instrument(app).expose(app)

# In-memory store
products_db = {}
inventory_db = {}

class ProductCreate(BaseModel):
    name: str
    description: str
    price: float
    category: str
    stock: int
    seller_id: str

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    stock: Optional[int] = None

class InventoryUpdate(BaseModel):
    quantity: int

# Seed some products
def seed_products():
    sample_products = [
        {"name": "Laptop Pro 15", "description": "High performance laptop", "price": 1299.99, "category": "Electronics", "stock": 50, "seller_id": "seller001"},
        {"name": "Running Shoes X", "description": "Lightweight running shoes", "price": 89.99, "category": "Sports", "stock": 200, "seller_id": "seller002"},
        {"name": "Organic Coffee Beans", "description": "Premium Arabica beans", "price": 19.99, "category": "Food", "stock": 500, "seller_id": "seller003"},
        {"name": "Smart Watch S2", "description": "Fitness tracking smartwatch", "price": 249.99, "category": "Electronics", "stock": 75, "seller_id": "seller001"},
        {"name": "Python Programming Book", "description": "Learn Python from scratch", "price": 39.99, "category": "Books", "stock": 150, "seller_id": "seller004"},
    ]
    for p in sample_products:
        pid = secrets.token_hex(8)
        products_db[pid] = {**p, "id": pid, "created_at": time.time()}
        inventory_db[pid] = p["stock"]
    logger.info(f"Seeded {len(sample_products)} products")

seed_products()

@app.get("/health")
def health():
    return {"status": "healthy", "service": "product-service", "total_products": len(products_db)}

@app.get("/")
def root():
    return {"service": "product-service", "version": "1.0.0"}

@app.post("/products", status_code=201)
def create_product(product: ProductCreate):
    pid = secrets.token_hex(8)
    products_db[pid] = {**product.model_dump(), "id": pid, "created_at": time.time()}
    inventory_db[pid] = product.stock
    logger.info(f"Product created: {product.name} with id {pid}")
    return {"message": "Product created", "product_id": pid}

@app.get("/products")
def list_products(category: Optional[str] = Query(None), min_price: Optional[float] = Query(None), max_price: Optional[float] = Query(None)):
    results = list(products_db.values())
    if category:
        results = [p for p in results if p["category"].lower() == category.lower()]
    if min_price is not None:
        results = [p for p in results if p["price"] >= min_price]
    if max_price is not None:
        results = [p for p in results if p["price"] <= max_price]
    logger.info(f"Listed {len(results)} products")
    return {"products": results, "total": len(results)}

@app.get("/products/{product_id}")
def get_product(product_id: str):
    product = products_db.get(product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    product["current_stock"] = inventory_db.get(product_id, 0)
    return product

@app.put("/products/{product_id}")
def update_product(product_id: str, update: ProductUpdate):
    if product_id not in products_db:
        raise HTTPException(status_code=404, detail="Product not found")
    for field, value in update.model_dump(exclude_none=True).items():
        products_db[product_id][field] = value
    logger.info(f"Product updated: {product_id}")
    return {"message": "Product updated", "product": products_db[product_id]}

@app.get("/products/{product_id}/inventory")
def get_inventory(product_id: str):
    if product_id not in products_db:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"product_id": product_id, "stock": inventory_db.get(product_id, 0)}

@app.put("/products/{product_id}/inventory")
def update_inventory(product_id: str, update: InventoryUpdate):
    if product_id not in products_db:
        raise HTTPException(status_code=404, detail="Product not found")
    inventory_db[product_id] = update.quantity
    logger.info(f"Inventory updated for {product_id}: {update.quantity}")
    return {"product_id": product_id, "new_stock": update.quantity}

@app.post("/products/{product_id}/inventory/reserve")
def reserve_inventory(product_id: str, quantity: int = Query(...)):
    if product_id not in products_db:
        raise HTTPException(status_code=404, detail="Product not found")
    current = inventory_db.get(product_id, 0)
    if current < quantity:
        raise HTTPException(status_code=400, detail=f"Insufficient stock. Available: {current}")
    inventory_db[product_id] = current - quantity
    logger.info(f"Reserved {quantity} units of {product_id}")
    return {"product_id": product_id, "reserved": quantity, "remaining_stock": inventory_db[product_id]}

@app.get("/categories")
def list_categories():
    cats = list(set(p["category"] for p in products_db.values()))
    return {"categories": cats}
