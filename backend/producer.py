
import json
import time
import uuid
from datetime import datetime, timezone

from confluent_kafka import Producer


# 1. Configure Kafka connection
config = {
    "bootstrap.servers": "localhost:19092",
    "client.id": "shopstream-producer"
}

# 2. Create producer
producer = Producer(config)


# 3. Create an order
order = {
    "event_id": str(uuid.uuid4()),
    "order_id": "ORD-1001",
    "product": "Laptop",
    "price": 55000,
    "quantity": 1,
    "created_at": datetime.now(timezone.utc).isoformat(),
    "sent_at": time.time_ns()
}


# 4. Delivery callback
def delivery_report(error, message):
    if error is not None:
        print(f"Delivery failed: {error}")
    else:
        print("\nMessage delivered successfully!")
        print(f"Topic: {message.topic()}")
        print(f"Partition: {message.partition()}")
        print(f"Offset: {message.offset()}")


# 5. Convert order into JSON
order_json = json.dumps(order)


# 6. Send message to Kafka
start_time = time.perf_counter()



producer.produce(
    topic="orders",
    key=order["order_id"],
    value=order_json,
    callback=delivery_report
)



# 7. Process delivery reports and wait for delivery
remaining = producer.flush()

end_time = time.perf_counter()


# 8. Display results
if remaining == 0:
    print("\nOrder sent:")
    print(json.dumps(order, indent=4))

    latency_ms = (end_time - start_time) * 1000
    print(f"\nProducer delivery latency: {latency_ms:.3f} ms")
else:
    print(f"Message still pending: {remaining}")

