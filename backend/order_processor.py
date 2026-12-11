
import json

from confluent_kafka import Consumer
from sqlalchemy.orm import Session

from database import SessionLocal
from models import Order


consumer = Consumer({
    "bootstrap.servers": "localhost:19092",
    "group.id": "shopstream-order-processors",
    "auto.offset.reset": "latest",
    "enable.auto.commit": False,
    "enable.auto.offset.store": False
})

consumer.subscribe(["orders"])

print("ShopStream Order Processor started...")
print("Waiting for new orders...\n")


def process_order(order_data, db: Session):

    required_fields = [
        "event_id",
        "order_id",
        "product",
        "price",
        "quantity",
        "total",
        "created_at"
    ]

    for field in required_fields:
        if field not in order_data:
            raise ValueError(f"Missing field: {field}")

    # Check for duplicate events
    existing_order = db.query(Order).filter(
        (Order.event_id == order_data["event_id"]) |
        (Order.order_id == order_data["order_id"])
    ).first()

    if existing_order:
        print("Duplicate order detected:", order_data["order_id"])
        return

    new_order = Order(
        event_id=order_data["event_id"],
        order_id=order_data["order_id"],
        product=order_data["product"],
        price=order_data["price"],
        quantity=order_data["quantity"],
        total=order_data["total"],
        status="processed",
        created_at=order_data["created_at"]
    )

    db.add(new_order)
    db.commit()

    print("Order saved to PostgreSQL!")
    print("Order ID:", new_order.order_id)
    print("Product:", new_order.product)
    print("Total:", new_order.total)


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

            # Commit Kafka offset only after database processing
            consumer.commit(
                message=message,
                asynchronous=False
            )

            print("Kafka offset committed successfully.")
            print("-" * 45)

        except Exception as error:
            db.rollback()
            print("Order processing failed:", error)
            raise

        finally:
            db.close()

except KeyboardInterrupt:
    print("\nOrder processor stopped.")

finally:
    consumer.close()
