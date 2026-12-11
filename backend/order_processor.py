
import json

from confluent_kafka import Consumer
from sqlalchemy.orm import Session
from sqlalchemy import update

from database import SessionLocal
from models import Order, Product


# Kafka consumer configuration
consumer = Consumer({
    "bootstrap.servers": "localhost:19092",
    "group.id": "shopstream-order-processors",
    "auto.offset.reset": "latest",
    "enable.auto.commit": False,
    "enable.auto.offset.store": False
})


# Subscribe to orders topic
consumer.subscribe(["orders"])

print("ShopStream Order Processor started...")
print("Waiting for new orders...\n")


def process_order(order_data, db: Session):

    required_fields = [
        "event_id",
        "order_id",
        "product_id",
        "product",
        "price",
        "quantity",
        "total",
        "created_at"
    ]

    # Validate required fields
    for field in required_fields:
        if field not in order_data:
            raise ValueError(f"Missing field: {field}")

    # Check for duplicate orders
    existing_order = db.query(Order).filter(
        (Order.event_id == order_data["event_id"]) |
        (Order.order_id == order_data["order_id"])
    ).first()

    if existing_order:
        print("Duplicate order detected:", order_data["order_id"])
        return

    # Atomically check and deduct stock
    stock_result = db.execute(
        update(Product)
        .where(
            Product.id == order_data["product_id"],
            Product.stock >= order_data["quantity"]
        )
        .values(
            stock=Product.stock - order_data["quantity"]
        )
    )

    # Check whether stock was successfully deducted
    if stock_result.rowcount == 0:

        rejected_order = Order(
            event_id=order_data["event_id"],
            order_id=order_data["order_id"],
            product_id=order_data["product_id"],
            product=order_data["product"],
            price=order_data["price"],
            quantity=order_data["quantity"],
            total=order_data["total"],
            status="rejected",
            created_at=order_data["created_at"]
        )

        db.add(rejected_order)
        db.commit()

        print("Order rejected!")
        print("Order ID:", order_data["order_id"])
        print("Reason: Insufficient stock or product unavailable")
        return

    # Save successfully processed order
    new_order = Order(
        event_id=order_data["event_id"],
        order_id=order_data["order_id"],
        product_id=order_data["product_id"],
        product=order_data["product"],
        price=order_data["price"],
        quantity=order_data["quantity"],
        total=order_data["total"],
        status="processed",
        created_at=order_data["created_at"]
    )

    db.add(new_order)

    # Commit stock deduction and order together
    db.commit()

    print("Order saved to PostgreSQL!")
    print("Order ID:", new_order.order_id)
    print("Product:", new_order.product)
    print("Quantity:", new_order.quantity)
    print("Total:", new_order.total)
    print("Stock deducted successfully!")
    print("Kafka offset will now be committed.")
    print("-" * 45)


# Main consumer loop
try:

    while True:

        message = consumer.poll(1.0)

        if message is None:
            continue

        if message.error():
            print("Kafka error:", message.error())
            continue

        db = SessionLocal()

        try:

            order_data = json.loads(
                message.value().decode("utf-8")
            )

            process_order(order_data, db)

            # Commit Kafka offset after database transaction
            consumer.commit(
                message=message,
                asynchronous=False
            )

            print("Kafka offset committed successfully.")
            print("-" * 45)

        except Exception as error:

            db.rollback()

            print("Order processing failed:", error)

            # Do not commit failed message
            raise

        finally:
            db.close()

except KeyboardInterrupt:

    print("\nOrder processor stopped.")

finally:

    consumer.close()
