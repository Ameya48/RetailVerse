from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import secrets
import time
import random
from prometheus_fastapi_instrumentator import Instrumentator
from prometheus_client import Counter, Histogram
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(name)s %(message)s')
logger = logging.getLogger("payment-service")

app = FastAPI(title="RetailVerse Payment Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
Instrumentator().instrument(app).expose(app)

# Custom metrics
payment_success_counter = Counter("payment_success_total", "Total successful payments")
payment_failure_counter = Counter("payment_failure_total", "Total failed payments")
payment_amount_histogram = Histogram("payment_amount_dollars", "Payment amounts in dollars", buckets=[10, 50, 100, 500, 1000, 5000])

# In-memory store
payments_db = {}
refunds_db = {}

class PaymentRequest(BaseModel):
    order_id: str
    user_id: str
    amount: float
    currency: str = "USD"
    payment_method: str  # card, upi, netbanking, wallet
    payment_details: dict  # card number (masked), UPI id, etc.

class RefundRequest(BaseModel):
    payment_id: str
    reason: str
    amount: Optional[float] = None  # partial refund support

def simulate_payment_gateway(payment_method: str, amount: float) -> dict:
    """Simulates external payment gateway response"""
    # Simulate occasional failures (10% failure rate - realistic)
    if random.random() < 0.10:
        return {"success": False, "error_code": "GATEWAY_TIMEOUT", "message": "Payment gateway timed out"}
    
    # Simulate card declined for large amounts
    if payment_method == "card" and amount > 10000:
        if random.random() < 0.3:
            return {"success": False, "error_code": "CARD_DECLINED", "message": "Card declined by issuing bank"}
    
    transaction_id = f"TXN{secrets.token_hex(10).upper()}"
    return {"success": True, "transaction_id": transaction_id, "gateway": "RetailVerse-Pay"}

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "payment-service",
        "total_payments": len(payments_db),
        "total_refunds": len(refunds_db)
    }

@app.get("/")
def root():
    return {"service": "payment-service", "version": "1.0.0"}

@app.post("/payments", status_code=201)
def process_payment(payment: PaymentRequest):
    # Check for duplicate payment
    for p in payments_db.values():
        if p["order_id"] == payment.order_id and p["status"] == "success":
            raise HTTPException(status_code=400, detail="Payment already processed for this order")

    payment_id = f"PAY{secrets.token_hex(8).upper()}"
    
    # Call simulated gateway
    gateway_response = simulate_payment_gateway(payment.payment_method, payment.amount)
    
    if gateway_response["success"]:
        status = "success"
        payment_success_counter.inc()
        payment_amount_histogram.observe(payment.amount)
        logger.info(f"Payment successful: {payment_id} for order {payment.order_id}, amount: {payment.amount}")
    else:
        status = "failed"
        payment_failure_counter.inc()
        logger.warning(f"Payment failed: {payment_id} for order {payment.order_id}. Reason: {gateway_response.get('message')}")

    payment_record = {
        "id": payment_id,
        "order_id": payment.order_id,
        "user_id": payment.user_id,
        "amount": payment.amount,
        "currency": payment.currency,
        "payment_method": payment.payment_method,
        "status": status,
        "transaction_id": gateway_response.get("transaction_id"),
        "error_code": gateway_response.get("error_code"),
        "error_message": gateway_response.get("message") if not gateway_response["success"] else None,
        "created_at": time.time()
    }
    payments_db[payment_id] = payment_record

    if not gateway_response["success"]:
        return {
            "payment_id": payment_id,
            "status": "failed",
            "error_code": gateway_response.get("error_code"),
            "message": gateway_response.get("message"),
            "retry_allowed": True
        }

    return {
        "payment_id": payment_id,
        "status": "success",
        "transaction_id": gateway_response["transaction_id"],
        "amount": payment.amount,
        "currency": payment.currency,
        "message": "Payment processed successfully"
    }

@app.get("/payments/{payment_id}")
def get_payment(payment_id: str):
    payment = payments_db.get(payment_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment

@app.get("/payments")
def list_payments(order_id: Optional[str] = Query(None), user_id: Optional[str] = Query(None), status: Optional[str] = Query(None)):
    results = list(payments_db.values())
    if order_id:
        results = [p for p in results if p["order_id"] == order_id]
    if user_id:
        results = [p for p in results if p["user_id"] == user_id]
    if status:
        results = [p for p in results if p["status"] == status]
    return {"payments": results, "total": len(results)}

@app.post("/payments/{payment_id}/refund", status_code=201)
def process_refund(payment_id: str, refund: RefundRequest):
    payment = payments_db.get(payment_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    if payment["status"] != "success":
        raise HTTPException(status_code=400, detail="Can only refund successful payments")
    
    refund_amount = refund.amount if refund.amount else payment["amount"]
    if refund_amount > payment["amount"]:
        raise HTTPException(status_code=400, detail="Refund amount cannot exceed original payment amount")

    refund_id = f"REF{secrets.token_hex(8).upper()}"
    refund_record = {
        "id": refund_id,
        "payment_id": payment_id,
        "order_id": payment["order_id"],
        "amount": refund_amount,
        "reason": refund.reason,
        "status": "processed",
        "created_at": time.time()
    }
    refunds_db[refund_id] = refund_record
    payments_db[payment_id]["status"] = "refunded"
    logger.info(f"Refund processed: {refund_id} for payment {payment_id}, amount: {refund_amount}")
    return {"refund_id": refund_id, "status": "processed", "amount": refund_amount, "message": "Refund processed successfully"}

@app.get("/payments/stats/summary")
def payment_stats():
    all_payments = list(payments_db.values())
    successful = [p for p in all_payments if p["status"] == "success"]
    failed     = [p for p in all_payments if p["status"] == "failed"]
    refunded   = [p for p in all_payments if p["status"] == "refunded"]

    # Revenue = successful payments only (excludes failed)
    gross_revenue = sum(p["amount"] for p in successful)

    # Subtract refunded amounts from revenue
    total_refunded_amount = sum(
        r["amount"] for r in refunds_db.values() if r["status"] == "processed"
    )

    net_revenue = gross_revenue - total_refunded_amount

    return {
        "total_payments": len(all_payments),
        "successful": len(successful),
        "failed": len(failed),
        "refunded": len(refunded),
        "gross_revenue": round(gross_revenue, 2),
        "total_refunded": round(total_refunded_amount, 2),
        "total_revenue": round(net_revenue, 2),   # net after refunds, excludes failed
        "success_rate": round(len(successful) / len(all_payments) * 100, 2) if all_payments else 0
    }
