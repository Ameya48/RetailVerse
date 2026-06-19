from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional
import hashlib
import secrets
import time
from prometheus_fastapi_instrumentator import Instrumentator
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(name)s %(message)s')
logger = logging.getLogger("user-service")

app = FastAPI(title="RetailVerse User Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
Instrumentator().instrument(app).expose(app)

security = HTTPBearer(auto_error=False)

# In-memory store (simulates DB)
users_db = {}
tokens_db = {}

class UserRegister(BaseModel):
    name: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    created_at: float

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def generate_token() -> str:
    return secrets.token_hex(32)

@app.get("/health")
def health():
    logger.info("Health check called")
    return {"status": "healthy", "service": "user-service"}

@app.get("/")
def root():
    return {"service": "user-service", "version": "1.0.0"}

@app.post("/users/register", status_code=201)
def register(user: UserRegister):
    if user.email in users_db:
        logger.warning(f"Registration attempt with existing email: {user.email}")
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = secrets.token_hex(8)
    users_db[user.email] = {
        "id": user_id,
        "name": user.name,
        "email": user.email,
        "password": hash_password(user.password),
        "created_at": time.time()
    }
    logger.info(f"User registered: {user.email} with id {user_id}")
    return {"message": "User registered successfully", "user_id": user_id}

@app.post("/users/login")
def login(credentials: UserLogin):
    user = users_db.get(credentials.email)
    if not user or user["password"] != hash_password(credentials.password):
        logger.warning(f"Failed login for: {credentials.email}")
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = generate_token()
    tokens_db[token] = credentials.email
    logger.info(f"User logged in: {credentials.email}")
    return {"access_token": token, "token_type": "bearer", "user_id": user["id"]}

@app.get("/users/{user_id}")
def get_user(user_id: str):
    for email, user in users_db.items():
        if user["id"] == user_id:
            return {"id": user["id"], "name": user["name"], "email": user["email"], "created_at": user["created_at"]}
    raise HTTPException(status_code=404, detail="User not found")

@app.get("/users")
def list_users():
    return [{"id": u["id"], "name": u["name"], "email": u["email"]} for u in users_db.values()]

@app.get("/validate-token")
def validate_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Token missing")
    email = tokens_db.get(credentials.credentials)
    if not email:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = users_db.get(email)
    return {"valid": True, "email": email, "user_id": user["id"]}
