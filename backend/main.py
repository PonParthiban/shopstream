
import uuid
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import update

import models
from database import get_db


app = FastAPI(
    title="ShopStream API",
    description="Event-driven E-commerce backend using PostgreSQL and Kafka",
    version="2.0.0"
)


# Pydantic schemas

class OrderRequest(BaseModel):
    product_id: int = Field(gt=0)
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


# Create order using PostgreSQL + Transactional Outbox

@app.post("/orders")
def create_order(
    order: OrderRequest,
    db: Session = Depends(get_db)
):
    try:
        # Find product
        product = db.query(models.Product).filter(
            models.Product.id == order.product_id
        ).first()

        if product is None:
            raise HTTPException(
                status_code=404,
                detail="Product not found"
            )

        # Generate identifiers
        order_id = f"ORD-{uuid.uuid4().hex[:8].upper()}"
        event_id = str(uuid.uuid4())

        # Capture product details before updating stock
        product_name = product.name
        product_price = product.price
        total = product_price * order.quantity
        created_at = datetime.now(timezone.utc).isoformat()

        # Atomically deduct stock
        stock_result = db.execute(
            update(models.Product)
            .where(
                models.Product.id == order.product_id,
                models.Product.stock >= order.quantity
            )
            .values(
                stock=models.Product.stock - order.quantity
            )
        )

        if stock_result.rowcount == 0:
            raise HTTPException(
                status_code=400,
                detail="Insufficient stock"
            )

        # Create order
        new_order = models.Order(
            order_id=order_id,
            event_id=event_id,
            product_id=order.product_id,
            product=product_name,
            price=product_price,
            quantity=order.quantity,
            total=total,
            status="processed",
            created_at=created_at
        )

        db.add(new_order)

        # Create outbox event
        event_payload = {
            "event_id": event_id,
            "event_type": "order_placed",
            "order_id": order_id,
            "product_id": order.product_id,
            "product": product_name,
            "price": product_price,
            "quantity": order.quantity,
            "total": total,
            "created_at": created_at
        }

        outbox_event = models.OutboxEvent(
            event_id=event_id,
            event_type="order_placed",
            aggregate_id=order_id,
            payload=event_payload,
            status="pending"
        )

        db.add(outbox_event)

        # Commit stock, order and event together
        db.commit()

        db.refresh(new_order)

        return {
            "message": "Order created successfully",
            "order": {
                "order_id": new_order.order_id,
                "event_id": new_order.event_id,
                "product": new_order.product,
                "quantity": new_order.quantity,
                "total": new_order.total,
                "status": new_order.status
            },
            "event_status": "pending"
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# Get all orders

@app.get("/orders")
def get_orders(db: Session = Depends(get_db)):
    return db.query(models.Order).order_by(
        models.Order.id.desc()
    ).all()


# Get one order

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

