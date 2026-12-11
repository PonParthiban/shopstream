
import json
import time
from confluent_kafka import Consumer

TOTAL_MESSAGES = 1000

config = {
    "bootstrap.servers": "localhost:19092",
    "group.id": "shopstream-benchmark-live-v4",
    "auto.offset.reset": "latest",
    "enable.auto.commit": False
}

consumer = Consumer(config)
consumer.subscribe(["benchmark-orders"])

received = 0
latencies = []
partition_counts = {}

start_time = None
end_time = None

print("Waiting for Kafka assignment...")

try:
    # Wait until Kafka assigns partitions
    while not consumer.assignment():
        consumer.poll(0.1)

    print("Consumer ready! Start the producer now.")

    while received < TOTAL_MESSAGES:
        message = consumer.poll(1.0)

        if message is None:
            continue

        if message.error():
            print("Consumer error:", message.error())
            continue

        # Decode message
        order = json.loads(message.value().decode("utf-8"))

        # Start timer on first received message
        if start_time is None:
            start_time = time.perf_counter()

        received += 1

        # Count messages per partition
        partition = message.partition()
        partition_counts[partition] = (
            partition_counts.get(partition, 0) + 1
        )

        # Calculate end-to-end latency
        sent_at = order.get("sent_at")

        if sent_at is not None:
            latency_ms = (
                time.time_ns() - sent_at
            ) / 1_000_000

            latencies.append(latency_ms)

        if received % 100 == 0:
            print(f"Received {received}/{TOTAL_MESSAGES} messages")

    end_time = time.perf_counter()

finally:
    consumer.close()

# Display benchmark results
print("\n========== CONSUMER BENCHMARK ==========")

if received > 0 and start_time is not None:
    total_time = end_time - start_time
    throughput = received / total_time

    print(f"Messages received: {received}")
    print(f"Total time: {total_time:.3f} seconds")
    print(f"Consumer throughput: {throughput:.2f} messages/second")

# Latency calculations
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

# Partition distribution
print("\n========== PARTITION DISTRIBUTION ==========")

for partition, count in sorted(partition_counts.items()):
    print(f"Partition {partition}: {count} messages")

print("\nBenchmark completed!")


