
import json
import uuid
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from confluent_kafka import Producer

import models
from database import get_db


app = FastAPI(
    title="ShopStream API",
    description="E-commerce backend powered by Kafka and PostgreSQL",
    version="1.0.0"
)


# Kafka producer
producer = Producer({
    "bootstrap.servers": "localhost:19092",
    "client.id": "shopstream-api"
})


# Pydantic schemas

class OrderRequest(BaseModel):
    product: str
    price: float = Field(gt=0)
    quantity: int = Field(gt=0)


class ProductCreate(BaseModel):
    name: str
    description: str | None = None
    price: float = Field(gt=0)
    stock: int = Field(ge=0)
    category: str | None = None


class OrderStatusUpdate(BaseModel):
    status: str


# Home
@app.get("/")
def home():
    return {
        "message": "Welcome to ShopStream API",
        "status": "running"
    }


# Health check
@app.get("/health")
def health():
    return {"status": "healthy"}


# Create product
@app.post("/products")
def create_product(
    product: ProductCreate,
    db: Session = Depends(get_db)
):
    new_product = models.Product(
        name=product.name,
        description=product.description,
        price=product.price,
        stock=product.stock,
        category=product.category
    )

    db.add(new_product)
    db.commit()
    db.refresh(new_product)

    return {
        "message": "Product created successfully",
        "product": {
            "id": new_product.id,
            "name": new_product.name,
            "description": new_product.description,
            "price": new_product.price,
            "stock": new_product.stock,
            "category": new_product.category
        }
    }


# Get all products
@app.get("/products")
def get_products(db: Session = Depends(get_db)):
    return db.query(models.Product).all()


# Get one product
@app.get("/products/{product_id}")
def get_product(
    product_id: int,
    db: Session = Depends(get_db)
):
    product = db.query(models.Product).filter(
        models.Product.id == product_id
    ).first()

    if product is None:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    return product


# Update product
@app.put("/products/{product_id}")
def update_product(
    product_id: int,
    product_data: ProductCreate,
    db: Session = Depends(get_db)
):
    product = db.query(models.Product).filter(
        models.Product.id == product_id
    ).first()

    if product is None:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    product.name = product_data.name
    product.description = product_data.description
    product.price = product_data.price
    product.stock = product_data.stock
    product.category = product_data.category

    db.commit()
    db.refresh(product)

    return {
        "message": "Product updated successfully",
        "product": product
    }


# Delete product
@app.delete("/products/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db)
):
    product = db.query(models.Product).filter(
        models.Product.id == product_id
    ).first()

    if product is None:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    db.delete(product)
    db.commit()

    return {
        "message": "Product deleted successfully"
    }


# Create order and publish to Kafka
@app.post("/orders")
def create_order(order: OrderRequest):

    order_id = f"ORD-{uuid.uuid4().hex[:8].upper()}"

    order_data = {
        "event_id": str(uuid.uuid4()),
        "order_id": order_id,
        "product": order.product,
        "price": order.price,
        "quantity": order.quantity,
        "total": order.price * order.quantity,
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    delivery_errors = []

    def delivery_report(error, message):
        if error is not None:
            delivery_errors.append(str(error))

    try:
        producer.produce(
            topic="orders",
            key=order_id,
            value=json.dumps(order_data),
            callback=delivery_report
        )

        remaining = producer.flush(5)

        if remaining > 0 or delivery_errors:
            raise HTTPException(
                status_code=503,
                detail="Could not deliver order to Kafka"
            )

        return {
            "message": "Order successfully published to Kafka",
            "order": order_data
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# Get all orders from PostgreSQL
@app.get("/orders")
def get_orders(db: Session = Depends(get_db)):
    orders = db.query(models.Order).order_by(
        models.Order.id.desc()
    ).all()

    return orders


# Get one order by Order ID
@app.get("/orders/{order_id}")
def get_order(
    order_id: str,
    db: Session = Depends(get_db)
):
    order = db.query(models.Order).filter(
        models.Order.order_id == order_id
    ).first()

    if order is None:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    return order


# Update order status
@app.patch("/orders/{order_id}/status")
def update_order_status(
    order_id: str,
    status_data: OrderStatusUpdate,
    db: Session = Depends(get_db)
):
    allowed_statuses = [
        "processed",
        "shipped",
        "delivered",
        "cancelled"
    ]

    if status_data.status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid order status"
        )

    order = db.query(models.Order).filter(
        models.Order.order_id == order_id
    ).first()

    if order is None:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    order.status = status_data.status

    db.commit()
    db.refresh(order)

    return {
        "message": "Order status updated successfully",
        "order_id": order.order_id,
        "status": order.status
    }
