
import json
import time
from confluent_kafka import Consumer

TOTAL_MESSAGES = 1000
TOTAL_CONSUMERS = 3

GROUP_ID = "shopstream-multi-consumer-v1"

consumers = []

for i in range(TOTAL_CONSUMERS):
    config = {
        "bootstrap.servers": "localhost:19092",
        "group.id": GROUP_ID,
        "client.id": f"shopstream-consumer-{i + 1}",
        "auto.offset.reset": "latest",
        "enable.auto.commit": False
    }

    consumer = Consumer(config)
    consumer.subscribe(["benchmark-orders"])
    consumers.append(consumer)

received = 0
latencies = []
partition_counts = {}
consumer_counts = {i + 1: 0 for i in range(TOTAL_CONSUMERS)}

start_time = None
end_time = None

print(f"Starting {TOTAL_CONSUMERS} consumers...")

try:
    # Wait until all consumers receive partition assignments
    while not all(c.assignment() for c in consumers):
        for consumer in consumers:
            consumer.poll(0.1)

    print("\nAll consumers are ready!")

    for i, consumer in enumerate(consumers):
        print(
            f"Consumer {i + 1} assigned partitions:",
            [p.partition for p in consumer.assignment()]
        )

    print("\nStart the benchmark producer now.")

    # Poll all consumers until 1000 messages are received
    while received < TOTAL_MESSAGES:

        for i, consumer in enumerate(consumers):
            message = consumer.poll(0.01)

            if message is None:
                continue

            if message.error():
                print("Consumer error:", message.error())
                continue

            order = json.loads(
                message.value().decode("utf-8")
            )

            if start_time is None:
                start_time = time.perf_counter()

            received += 1
            consumer_counts[i + 1] += 1

            partition = message.partition()
            partition_counts[partition] = (
                partition_counts.get(partition, 0) + 1
            )

            sent_at = order.get("sent_at")

            if sent_at is not None:
                latency_ms = (
                    time.time_ns() - sent_at
                ) / 1_000_000

                latencies.append(latency_ms)

            if received % 100 == 0:
                print(f"Received {received}/{TOTAL_MESSAGES}")

    end_time = time.perf_counter()

finally:
    for consumer in consumers:
        consumer.close()

# Calculate benchmark results
total_time = end_time - start_time

print("\n========== MULTI-CONSUMER RESULTS ==========")

print(f"Messages received: {received}")
print(f"Total consumers: {TOTAL_CONSUMERS}")
print(f"Total time: {total_time:.3f} seconds")
print(
    f"Combined throughput: "
    f"{received / total_time:.2f} messages/second"
)

if latencies:
    latencies.sort()

    average_latency = sum(latencies) / len(latencies)

    p95_index = max(
        0,
        int(len(latencies) * 0.95) - 1
    )

    p95_latency = latencies[p95_index]

    print(f"Average latency: {average_latency:.3f} ms")
    print(f"P95 latency: {p95_latency:.3f} ms")

print("\n========== CONSUMER DISTRIBUTION ==========")

for consumer_id, count in consumer_counts.items():
    print(f"Consumer {consumer_id}: {count} messages")

print("\n========== PARTITION DISTRIBUTION ==========")

for partition, count in sorted(partition_counts.items()):
    print(f"Partition {partition}: {count} messages")

print("\nBenchmark completed!")
