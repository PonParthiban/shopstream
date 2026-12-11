
import json
import time

from datetime import datetime, timezone

from confluent_kafka import Producer
from sqlalchemy import select

from database import SessionLocal
from models import OutboxEvent


# Kafka producer configuration
producer = Producer({
    "bootstrap.servers": "localhost:19092",
    "client.id": "shopstream-outbox-publisher",
    "enable.idempotence": True
})


TOPIC = "orders"
POLL_INTERVAL = 2


def delivery_report(error, message):
    if error:
        print("Kafka delivery failed:", error)
    else:
        print(
            f"Event published: {message.key().decode('utf-8')} "
            f"| Topic: {message.topic()} "
            f"| Partition: {message.partition()} "
            f"| Offset: {message.offset()}"
        )


def publish_pending_events():

    db = SessionLocal()

    try:
        # Fetch pending events
        events = db.execute(
            select(OutboxEvent)
            .where(OutboxEvent.status == "pending")
            .order_by(OutboxEvent.id)
            .limit(100)
        ).scalars().all()

        if not events:
            return

        for event in events:

            try:
                producer.produce(
                    topic=TOPIC,
                    key=event.event_id,
                    value=json.dumps(event.payload),
                    callback=delivery_report
                )

                # Wait until Kafka confirms delivery
                remaining = producer.flush(10)

                if remaining > 0:
                    print(
                        "Delivery timeout:",
                        event.event_id
                    )
                    event.attempts += 1
                    db.commit()
                    continue

                # Mark event as published
                event.status = "published"
                event.published_at = datetime.now(timezone.utc)
                event.attempts += 1

                db.commit()

                print(
                    "Outbox event marked as published:",
                    event.event_id
                )

            except BufferError:
                print("Kafka producer queue is full")
                event.attempts += 1
                db.commit()

            except Exception as error:
                db.rollback()
                print(
                    "Failed to publish event:",
                    event.event_id,
                    error
                )

    finally:
        db.close()


print("ShopStream Outbox Publisher started...")
print("Checking for pending events...\n")


try:
    while True:
        publish_pending_events()
        time.sleep(POLL_INTERVAL)

except KeyboardInterrupt:
    print("\nOutbox Publisher stopped.")

finally:
    producer.flush(10)
