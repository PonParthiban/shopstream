
import json
import time

from confluent_kafka import Consumer

config = {
    "bootstrap.servers": "localhost:19092",
    "group.id": "shopstream-order-workers",
    "auto.offset.reset": "earliest"
}

consumer = Consumer(config)
consumer.subscribe(["orders"])

print("Waiting for orders...\n")

try:
    while True:
        message = consumer.poll(1.0)

        if message is None:
            continue

        if message.error():
            print("Consumer error:", message.error())
            continue

        # Read message
        order = json.loads(message.value().decode("utf-8"))

        # Calculate end-to-end latency
        sent_at = order["sent_at"]
        latency_ms = (time.time_ns() - sent_at) / 1_000_000

        print("Order received!")
        print("Order ID:", order["order_id"])
        print("Product:", order["product"])
        print("Price:", order["price"])
        print("Partition:", message.partition())
        print("Offset:", message.offset())
        print(f"End-to-end latency: {latency_ms:.3f} ms")

        # Simulate processing
        start = time.perf_counter()
        time.sleep(0.1)

        processing_time = (time.perf_counter() - start) * 1000

        print(f"Processing time: {processing_time:.3f} ms")
        print("-" * 40)

except KeyboardInterrupt:
    print("\nConsumer stopped.")

finally:
    consumer.close()

