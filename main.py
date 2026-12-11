
from fastapi import FastAPI

app = FastAPI(
    title="ShopStream API",
    description="E-commerce backend powered by Kafka",
    version="1.0.0"
)

@app.get("/")
def home():
    return {
        "message": "Welcome to ShopStream API",
        "status": "running"
    }

@app.get("/health")
def health():
    return {
        "status": "healthy"
    }
