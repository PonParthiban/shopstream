
import uuid
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException, Depends, Query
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
    description: str | None = Field(default=None, max_length=300)


class OrderTrackingHistoryItem(BaseModel):
    id: int
    status: str
    description: str
    timestamp: str


class OrderTrackingResponse(BaseModel):
    order_id: str
    product_id: int | None = None
    product: str
    quantity: int
    total: float
    current_status: str
    created_at: str
    estimated_delivery_date: str | None = None
    history: list[OrderTrackingHistoryItem]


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
        created_now = datetime.now(timezone.utc)
        created_at = created_now.isoformat()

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
        db.flush()

        # Record initial status history in the same transaction
        initial_history = models.OrderStatusHistory(
            order_id=new_order.id,
            status=new_order.status,
            description="Order placed and stock reserved",
            created_at=created_now,
        )
        db.add(initial_history)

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


ALLOWED_ORDER_STATUSES = {
    "processed",
    "shipped",
    "delivered",
    "cancelled",
}

VALID_STATUS_TRANSITIONS = {
    "processed": {"shipped", "cancelled"},
    "shipped": {"delivered", "cancelled"},
    "delivered": set(),
    "cancelled": set(),
    "rejected": set(),
}

STATUS_DESCRIPTIONS = {
    "processed": "Order placed and stock reserved",
    "shipped": "Order dispatched for delivery",
    "delivered": "Order delivered to customer",
    "cancelled": "Order cancelled",
    "rejected": "Order rejected due to insufficient stock",
}


# Update order status

@app.patch("/orders/{order_id}/status")
def update_order_status(
    order_id: str,
    status_data: OrderStatusUpdate,
    db: Session = Depends(get_db)
):
    target_status = status_data.status.strip().lower()

    if target_status not in ALLOWED_ORDER_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Invalid order status '{status_data.status}'. "
                "Allowed statuses: processed, shipped, delivered, cancelled."
            )
        )

    order = db.query(models.Order).filter(
        models.Order.order_id == order_id
    ).first()

    if order is None:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    current_status = (order.status or "processed").strip().lower()

    if current_status == target_status:
        return {
            "message": f"Order status is already '{target_status}'",
            "order_id": order.order_id,
            "status": order.status,
            "changed": False,
        }

    allowed_next = VALID_STATUS_TRANSITIONS.get(current_status, set())
    if target_status not in allowed_next:
        allowed_label = ", ".join(sorted(allowed_next)) if allowed_next else "none (terminal status)"
        raise HTTPException(
            status_code=400,
            detail=(
                f"Invalid status transition from '{current_status}' to '{target_status}'. "
                f"Allowed next statuses: {allowed_label}."
            )
        )

    custom_description = (
        status_data.description.strip()
        if isinstance(status_data.description, str) and status_data.description.strip()
        else None
    )
    history_description = custom_description or STATUS_DESCRIPTIONS.get(
        target_status,
        f"Order status updated to {target_status}",
    )

    try:
        order.status = target_status
        history_entry = models.OrderStatusHistory(
            order_id=order.id,
            status=target_status,
            description=history_description,
            created_at=datetime.now(timezone.utc),
        )
        db.add(history_entry)
        db.commit()
        db.refresh(order)

        return {
            "message": "Order status updated successfully",
            "order_id": order.order_id,
            "status": order.status,
            "changed": True,
        }
    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# Get chronological tracking history for one order

@app.get("/orders/{order_id}/tracking", response_model=OrderTrackingResponse)
def get_order_tracking(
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

    history_rows = (
        db.query(models.OrderStatusHistory)
        .filter(models.OrderStatusHistory.order_id == order.id)
        .order_by(
            models.OrderStatusHistory.created_at.asc(),
            models.OrderStatusHistory.id.asc(),
        )
        .all()
    )

    if history_rows:
        history = [
            OrderTrackingHistoryItem(
                id=row.id,
                status=row.status,
                description=row.description,
                timestamp=row.created_at.isoformat(),
            )
            for row in history_rows
        ]
    else:
        current_status = (order.status or "processed").strip().lower()
        history = [
            OrderTrackingHistoryItem(
                id=0,
                status=current_status,
                description=STATUS_DESCRIPTIONS.get(
                    current_status,
                    f"Order status recorded as {current_status}",
                ),
                timestamp=order.created_at,
            )
        ]

    return OrderTrackingResponse(
        order_id=order.order_id,
        product_id=order.product_id,
        product=order.product,
        quantity=order.quantity,
        total=order.total,
        current_status=order.status,
        created_at=order.created_at,
        estimated_delivery_date=None,
        history=history,
    )


# Notifications

NOTIFICATION_TITLES = {
    "order_placed": "Order Placed",
    "order_processing": "Order Processing",
    "order_shipped": "Order Shipped",
    "order_delivered": "Order Delivered",
    "order_cancelled": "Order Cancelled",
}


def format_inr_amount(amount: float) -> str:
    if amount == int(amount):
        return f"₹{int(amount):,}"
    return f"₹{amount:,.2f}"


def build_notification_copy(
    notification_type: str,
    order_id: str,
    order: models.Order | None,
) -> tuple[str, str]:
    title = NOTIFICATION_TITLES.get(
        notification_type,
        notification_type.replace("_", " ").title(),
    )

    if order is not None:
        amount_text = format_inr_amount(order.total)
        messages = {
            "order_placed": (
                f"Order {order_id} for {order.quantity}× {order.product} "
                f"({amount_text}) has been placed."
            ),
            "order_processing": (
                f"Order {order_id} ({order.product}) is currently being processed."
            ),
            "order_shipped": (
                f"Order {order_id} ({order.product}) has shipped."
            ),
            "order_delivered": (
                f"Order {order_id} ({order.product}) has been delivered."
            ),
            "order_cancelled": (
                f"Order {order_id} ({order.product}) has been cancelled."
            ),
        }
        message = messages.get(
            notification_type,
            f"Update for order {order_id} ({order.product}).",
        )
        return title, message

    fallback_messages = {
        "order_placed": f"Order {order_id} has been placed.",
        "order_processing": f"Order {order_id} is currently being processed.",
        "order_shipped": f"Order {order_id} has shipped.",
        "order_delivered": f"Order {order_id} has been delivered.",
        "order_cancelled": f"Order {order_id} has been cancelled.",
    }
    return title, fallback_messages.get(
        notification_type,
        f"Update for order {order_id}.",
    )


def serialize_notification(
    log: models.NotificationLog,
    order: models.Order | None = None,
) -> dict:
    title, message = build_notification_copy(
        log.notification_type,
        log.order_id,
        order,
    )
    return {
        "id": log.id,
        "event_id": log.event_id,
        "order_id": log.order_id,
        "notification_type": log.notification_type,
        "title": title,
        "message": message,
        "status": log.status,
        "is_read": bool(log.is_read),
        "read_at": log.read_at.isoformat() if log.read_at else None,
        "created_at": log.created_at.isoformat() if log.created_at else None,
    }


@app.get("/notifications")
def get_notifications(
    limit: int | None = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    query = db.query(models.NotificationLog).order_by(
        models.NotificationLog.created_at.desc(),
        models.NotificationLog.id.desc(),
    )
    if limit is not None:
        query = query.limit(limit)

    logs = query.all()
    if not logs:
        return []

    order_ids = {log.order_id for log in logs if log.order_id}
    orders = (
        db.query(models.Order)
        .filter(models.Order.order_id.in_(order_ids))
        .all()
        if order_ids
        else []
    )
    orders_by_id = {order.order_id: order for order in orders}

    return [
        serialize_notification(log, orders_by_id.get(log.order_id))
        for log in logs
    ]


@app.patch("/notifications/{notification_id}/read")
def mark_notification_as_read(
    notification_id: int,
    db: Session = Depends(get_db),
):
    notification = db.query(models.NotificationLog).filter(
        models.NotificationLog.id == notification_id
    ).first()

    if notification is None:
        raise HTTPException(
            status_code=404,
            detail="Notification not found",
        )

    if not notification.is_read or notification.read_at is None:
        notification.is_read = True
        notification.read_at = notification.read_at or datetime.now(timezone.utc)
        db.commit()
        db.refresh(notification)

    order = db.query(models.Order).filter(
        models.Order.order_id == notification.order_id
    ).first()

    return serialize_notification(notification, order)


@app.post("/notifications/read-all")
def mark_all_notifications_as_read(db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    result = db.execute(
        update(models.NotificationLog)
        .where(models.NotificationLog.is_read.is_(False))
        .values(is_read=True, read_at=now)
    )
    db.commit()

    return {
        "message": "All notifications marked as read",
        "updated_count": result.rowcount or 0,
    }

