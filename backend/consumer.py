
import json
import time

from confluent_kafka import Consumer


# 1. Configure consumer
config = {
    "bootstrap.servers": "localhost:19092",
    "group.id": "shopstream-order-workers",
    "auto.offset.reset": "earliest"
}

# 2. Create consumer
consumer = Consumer(config)

# 3. Subscribe to orders topic
consumer.subscribe(["orders"])

print("Waiting for orders...\n")

try:
    while True:

        # 4. Poll Kafka for messages
        message = consumer.poll(1.0)

        if message is None:
            continue

        if message.error():
            print("Consumer error:", message.error())
            continue

        # 5. Read message
        order = json.loads(message.value().decode("utf-8"))

        print("Order received!")
        print("Order ID:", order["order_id"])
        print("Product:", order["product"])
        print("Price:", order["price"])
        print("Partition:", message.partition())
        print("Offset:", message.offset())

        # 6. Simulate processing
        start = time.perf_counter()

        time.sleep(0.1)

        processing_time = (time.perf_counter() - start) * 1000

        print(f"Processing time: {processing_time:.3f} ms")
        print("-" * 40)

except KeyboardInterrupt:
    print("\nConsumer stopped.")

finally:
    consumer.close()
