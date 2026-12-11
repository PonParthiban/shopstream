
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    Integer,
    String,
    Float,
    ForeignKey,
    JSON,
    DateTime,
    text,
)
from sqlalchemy.orm import relationship

from database import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    description = Column(String(500))
    price = Column(Float, nullable=False)
    stock = Column(Integer, default=0)
    category = Column(String(100))


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)

    order_id = Column(String(50), unique=True, nullable=False, index=True)
    event_id = Column(String(100), unique=True, nullable=False)

    product_id = Column(
        Integer,
        ForeignKey("products.id"),
        nullable=True
    )

    product = Column(String(150), nullable=False)
    price = Column(Float, nullable=False)
    quantity = Column(Integer, nullable=False)
    total = Column(Float, nullable=False)

    status = Column(String(30), default="processed")
    created_at = Column(String(100), nullable=False)

    status_history = relationship(
        "OrderStatusHistory",
        back_populates="order",
        order_by="OrderStatusHistory.created_at.asc(), OrderStatusHistory.id.asc()",
        cascade="all, delete-orphan",
    )


class OrderStatusHistory(Base):
    __tablename__ = "order_status_history"

    id = Column(Integer, primary_key=True, index=True)

    order_id = Column(
        Integer,
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    status = Column(String(30), nullable=False)
    description = Column(String(300), nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    order = relationship("Order", back_populates="status_history")


class OutboxEvent(Base):
    __tablename__ = "outbox_events"

    id = Column(Integer, primary_key=True, index=True)

    event_id = Column(
        String(100),
        unique=True,
        nullable=False
    )

    event_type = Column(String(100), nullable=False)

    aggregate_id = Column(String(100), nullable=False)

    payload = Column(JSON, nullable=False)

    status = Column(
        String(30),
        default="pending",
        nullable=False
    )

    attempts = Column(
        Integer,
        default=0,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    published_at = Column(
        DateTime(timezone=True),
        nullable=True
    )


class NotificationLog(Base):
    __tablename__ = "notification_logs"

    id = Column(Integer, primary_key=True, index=True)

    event_id = Column(
        String(100),
        unique=True,
        nullable=False
    )

    order_id = Column(String(100), nullable=False)

    notification_type = Column(
        String(50),
        nullable=False
    )

    status = Column(
        String(30),
        default="sent",
        nullable=False
    )

    is_read = Column(
        Boolean,
        default=False,
        server_default=text("false"),
        nullable=False
    )

    read_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )
