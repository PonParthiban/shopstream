
import json
import time
import math
import threading
from confluent_kafka import Consumer

TOTAL_MESSAGES = 10000
TOTAL_CONSUMERS = 3

GROUP_ID = "shopstream-threaded-benchmark-v1"

lock = threading.Lock()
ready_event = threading.Event()

received = 0
ready_count = 0

latencies = []
partition_counts = {}
consumer_counts = {
    i + 1: 0 for i in range(TOTAL_CONSUMERS)
}

first_message_time = None
last_message_time = None


def consumer_worker(consumer_id):

    global received, ready_count
    global first_message_time, last_message_time

    config = {
        "bootstrap.servers": "localhost:19092",
        "group.id": GROUP_ID,
        "client.id": f"shopstream-thread-{consumer_id}",
        "auto.offset.reset": "latest",
        "enable.auto.commit": False
    }

    consumer = Consumer(config)
    consumer.subscribe(["benchmark-orders"])

    try:
        # Wait for partition assignment
        while not consumer.assignment():
            consumer.poll(0.1)

        with lock:
            ready_count += 1

            if ready_count == TOTAL_CONSUMERS:
                ready_event.set()

        while True:

            with lock:
                if received >= TOTAL_MESSAGES:
                    break

            message = consumer.poll(0.1)

            if message is None:
                continue

            if message.error():
                print(f"Consumer {consumer_id} error:", message.error())
                continue

            order = json.loads(
                message.value().decode("utf-8")
            )

            current_time = time.perf_counter()
            sent_at = order.get("sent_at")

            with lock:

                if received >= TOTAL_MESSAGES:
                    break

                if first_message_time is None:
                    first_message_time = current_time

                last_message_time = current_time

                received += 1

                consumer_counts[consumer_id] += 1

                partition = message.partition()

                partition_counts[partition] = (
                    partition_counts.get(partition, 0) + 1
                )

                if sent_at is not None:
                    latency_ms = (
                        time.time_ns() - sent_at
                    ) / 1_000_000

                    latencies.append(latency_ms)

    finally:
        consumer.close()


threads = []

print(f"Starting {TOTAL_CONSUMERS} consumer threads...")

for i in range(TOTAL_CONSUMERS):
    thread = threading.Thread(
        target=consumer_worker,
        args=(i + 1,)
    )

    threads.append(thread)
    thread.start()

ready_event.wait()

print("\nAll consumers are ready!")

print("\nStart benchmark_producer.py in another terminal.")

for thread in threads:
    thread.join()

# Calculate results
print("\n========== THREADED CONSUMER BENCHMARK ==========")

print(f"Messages received: {received}")
print(f"Consumers: {TOTAL_CONSUMERS}")

if first_message_time is not None:
    total_time = last_message_time - first_message_time

    print(f"Total consumption time: {total_time:.6f} seconds")

    if total_time > 0:
        throughput = received / total_time
        print(f"Combined throughput: {throughput:.2f} messages/second")

if latencies:
    latencies.sort()

    average_latency = sum(latencies) / len(latencies)

    p95_index = math.ceil(len(latencies) * 0.95) - 1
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
