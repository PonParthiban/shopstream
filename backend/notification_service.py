
import json

from confluent_kafka import Consumer
from sqlalchemy.exc import IntegrityError

from database import SessionLocal
from models import NotificationLog


# Kafka consumer configuration
consumer = Consumer({
    "bootstrap.servers": "localhost:19092",
    "group.id": "shopstream-notification-service",
    "auto.offset.reset": "earliest",
    "enable.auto.commit": False,
    "enable.auto.offset.store": False
})


# Subscribe to orders topic
consumer.subscribe(["orders"])

print("ShopStream Notification Service started...")
print("Waiting for order events...\n")


def process_notification(event, db):

    # Validate essential fields
    required_fields = [
        "event_id",
        "order_id",
        "product",
        "quantity"
    ]

    missing_fields = [
        field for field in required_fields
        if field not in event
    ]

    # Skip unsupported historical messages
    if missing_fields:
        print("Skipping unsupported Kafka message.")
        print("Missing fields:", missing_fields)
        print("Received event:", event)
        return

    event_id = event["event_id"]
    order_id = event["order_id"]

    # Support older events without event_type
    event_type = event.get("event_type", "order_placed")

    # Process only order placement events
    if event_type != "order_placed":
        print("Ignoring unsupported event:", event_type)
        return

    # Support older events without total
    total = event.get("total")

    if total is None:

        if "price" in event:
            total = event["price"] * event["quantity"]

        else:
            print("Skipping event: total and price are missing.")
            print("Received event:", event)
            return

    # Check for duplicate notification
    existing = db.query(NotificationLog).filter(
        NotificationLog.event_id == event_id
    ).first()

    if existing:
        print("Duplicate notification detected:", event_id)
        return

    # Simulate sending notification
    print("\n========== ORDER NOTIFICATION ==========")
    print("Notification: Your order has been placed!")
    print("Order ID:", order_id)
    print("Product:", event["product"])
    print("Quantity:", event["quantity"])
    print("Total: ₹", total)
    print("========================================\n")

    # Save notification record (unread by default)
    notification = NotificationLog(
        event_id=event_id,
        order_id=order_id,
        notification_type=event_type,
        status="sent",
        is_read=False
    )

    db.add(notification)

    try:
        db.commit()
        print("Notification recorded in PostgreSQL.")

    except IntegrityError:
        db.rollback()
        print("Duplicate event prevented by database constraint.")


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

            event = json.loads(
                message.value().decode("utf-8")
            )

            process_notification(event, db)

            # Commit offset after processing
            consumer.commit(
                message=message,
                asynchronous=False
            )

            print("Kafka offset committed successfully.")
            print("-" * 45)

        except Exception as error:

            db.rollback()

            print("Notification processing failed:", error)

            # Failed messages remain uncommitted
            raise

        finally:
            db.close()


except KeyboardInterrupt:

    print("\nNotification Service stopped.")

finally:

    consumer.close()
