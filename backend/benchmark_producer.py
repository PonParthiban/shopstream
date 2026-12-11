
import json
import time
import uuid
from confluent_kafka import Producer

config = {
    "bootstrap.servers": "localhost:19092",
    "client.id": "shopstream-benchmark"
}

producer = Producer(config)

TOTAL_MESSAGES = 10000
delivered = 0
failed = 0

def delivery_report(error, message):
    global delivered, failed

    if error is not None:
        failed += 1
    else:
        delivered += 1

print(f"Starting benchmark: {TOTAL_MESSAGES} messages")

start_time = time.perf_counter()

for i in range(TOTAL_MESSAGES):
    order = {
        "event_id": str(uuid.uuid4()),
        "order_id": f"BENCH-{i + 1}",
        "product": "Laptop",
        "price": 55000,
        "sent_at": time.time_ns()
    }

    producer.produce(
        topic="benchmark-orders",
        key=order["order_id"],
        value=json.dumps(order),
        callback=delivery_report
    )

    # Serve delivery callbacks and manage the local queue
    producer.poll(0)

remaining = producer.flush()

end_time = time.perf_counter()

total_time = end_time - start_time

print("\n========== BENCHMARK RESULTS ==========")
print(f"Messages requested: {TOTAL_MESSAGES}")
print(f"Messages delivered: {delivered}")
print(f"Messages failed: {failed}")
print(f"Messages remaining: {remaining}")
print(f"Total time: {total_time:.3f} seconds")

if total_time > 0:
    throughput = delivered / total_time
    print(f"Throughput: {throughput:.2f} messages/second")
