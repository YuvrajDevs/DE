const { T } = require('../_t.cjs');
const A = md => ({ ...T(md), level: 'aware' });

module.exports = {
  kafkawhat: A(`
    > **In one line:** **Apache Kafka** is a system for moving **streams of events** between systems in real time. Producers write events (like "engine 123 reported oil pressure 42 at 10:01") to a **topic**, Kafka stores them durably in order, and any number of consumers read them at their own pace. On Azure, **Event Hubs** offers the same thing and speaks the Kafka protocol.

    ## Why it exists

    Without Kafka, every system would connect directly to every other system: telemetry to the database, to the alerting service, to the data lake. That's dozens of fragile point-to-point links. With Kafka, each producer writes once to a topic, and each consumer reads from it independently. Adding a new consumer doesn't touch the producer.

    ## The key idea: a log

    A Kafka topic is like an **append-only log**: new events are added to the end and **kept for a set time** (say 7 days), even after being read. That's different from a normal queue, where a message disappears once read. So:
    - several consumers can read the same events independently;
    - a consumer can **replay** old events (for example to rebuild a table after a bug);
    - a slow consumer doesn't lose data; it just falls behind.

    ## Words to know

    | Word | Meaning |
    |---|---|
    | **Event / message / record** | One piece of data, with a key, a value and a timestamp |
    | **Topic** | A named stream of events, e.g. engine-telemetry |
    | **Partition** | A topic is split into partitions so it can be spread across machines and read in parallel |
    | **Producer** | Writes events to a topic |
    | **Consumer** | Reads events from a topic |
    | **Consumer group** | A set of consumers sharing the work of reading a topic |
    | **Broker** | One Kafka server; a cluster has several |
    | **Offset** | The position number of an event within a partition |

    ## Typical uses in data engineering

    - Engine and vehicle **telemetry** flowing to the lakehouse.
    - **CDC** (database change events) feeding near-real-time tables.
    - **Event-driven alerts,** for example a fault code triggering a service ticket.

    ## Interview answers

    - **"What is Kafka?"** "A distributed event streaming platform. Producers write events to topics, which are stored durably as ordered, partitioned logs, and multiple consumer groups read them independently and can replay them."
    - **"How would you get Kafka data into the lakehouse?"** "A Spark Structured Streaming job reads the topic and writes to a bronze Delta table with a checkpoint, then later jobs clean it into silver."
  `),

  brokers: A(`
    > **In one line:** a Kafka **cluster** is several servers called **brokers**. Each topic's **partitions** are spread across the brokers, and each partition is **copied** to more than one broker so data survives if one fails. A coordination layer (**KRaft** in modern Kafka, ZooKeeper in older versions) keeps track of which broker leads each partition.

    ## How it fits together

    - **Topic engine-telemetry with 6 partitions** on a cluster of 3 brokers: each broker holds about 2 partitions as leader.
    - **Replication factor 3:** each partition also has copies on the other two brokers.
    - **Leader and followers:** for each partition, one broker is the **leader** that handles reads and writes; the others are **followers** that copy it. If the leader fails, a follower takes over.

    **Why partitions matter:** they're Kafka's unit of **parallelism**. More partitions means more consumers can read in parallel and more data can be written per second.

    ## Interview answer

    - **"What is a broker?"** "One Kafka server. A cluster has several, and topic partitions and their replicas are spread across them for scale and fault tolerance."
  `),

  prodcons: A(`
    > **In one line:** **producers** write events to a topic, choosing the partition by the event's **key** (same key → same partition → kept in order). **Consumers** read events, and consumers in the same **consumer group** split the partitions between them so each event is processed by only one member of the group.

    ## Producers

    - Each event has an optional **key**. Kafka hashes the key to pick a partition, so all events with key engine_123 go to the same partition and stay **in order**.
    - With no key, events are spread across partitions evenly.
    - **acks setting:** how sure the producer wants to be that the write is saved.
      - acks=all waits for all in-sync copies (safest);
      - acks=1 waits only for the leader (faster, small risk of loss).

    ## Consumers and consumer groups

    - A **consumer group** is a team of consumers sharing a topic. Kafka gives each partition to **exactly one consumer in the group**.
    - Topic with 6 partitions, group with 3 consumers: each consumer reads 2 partitions.
    - Group with 8 consumers: 6 are busy and **2 sit idle**, so there's no point having more consumers than partitions.
    - **Different groups are independent:** the lakehouse loader group and the alerting group each get **every** event.
    - **Rebalancing:** when a consumer joins or leaves, Kafka redistributes the partitions. Processing pauses briefly while this happens.

    ## Producer settings you'll actually set (production checklist)

    These are the settings a real producer uses (your telemetry producer sets most of them):
    | Setting | What it does | Typical production value and why |
    |---|---|---|
    | **acks** | How many copies must confirm a write | all: no data loss if a broker dies |
    | **enable.idempotence** | Kafka drops duplicate writes caused by the producer's own retries, and keeps order | true: retries can't create duplicates |
    | **linger.ms** | Waits a few milliseconds to group messages into one batch | 5–50: far higher throughput for tiny delay |
    | **batch.size** | Maximum size of one batch | Larger for high volume |
    | **compression.type** | Compresses batches | lz4 or zstd: less network and disk, JSON compresses very well |
    | **Delivery callback (on_delivery)** | A function Kafka calls for each message saying "delivered" or "failed" | Count and log failures; never ignore them |
    | **flush()** | Waits until every buffered message has been sent | Call before the program exits, or the last batch is lost |

    **Why the callback and flush matter:** produce() only puts the message in a local buffer and returns immediately. Without the callback you never learn that a send failed, and without flush() messages still in the buffer vanish when the process stops.

    ## Creating a topic properly

    Topics are created on purpose (by an admin script or infrastructure code), not left to auto-create, because the important choices can't easily be changed later:
    - **Number of partitions** (e.g. 6): sets the maximum parallelism of consumers. You can add partitions later, but that changes which partition each key goes to.
    - **Replication factor** (3 in production; 1 is fine on a laptop with a single broker).
    - **retention.ms:** how long events are kept, e.g. 7 days, long enough to replay after an outage.
    - **cleanup.policy:** delete (time-based) for event streams, compact for latest-value-per-key topics.

    ## Interview answers

    - **"Which producer settings matter for reliability and throughput?"** "acks=all and enable.idempotence=true for no loss and no duplicates from retries; linger.ms, batch.size and compression for throughput; a delivery callback to catch failed sends; and flush() before shutdown."
    - **"How do consumer groups work?"** "Each partition is assigned to one consumer in a group, so the group shares the work; different groups each read all events independently. Consumers beyond the number of partitions sit idle."
    - **"How do you keep events for one engine in order?"** "Use the engine ID as the message key, so all its events go to the same partition, where order is guaranteed."
  `),

  offsets: A(`
    > **In one line:** an **offset** is the position number of an event in a partition (0, 1, 2, ...). Each consumer group **commits** the offset it has processed up to, so after a restart it continues from there. **When** you commit, before or after processing, decides whether you risk **losing** or **duplicating** events.

    ## How it works

    - Kafka stores each group's committed offsets in an internal topic.
    - If a consumer crashes and restarts (or another takes over its partition), it resumes from the last committed offset.
    - **auto.offset.reset** decides where a brand-new group starts: earliest (from the oldest kept event) or latest (only new events).

    ## Commit timing

    - **Commit after processing:** if the consumer crashes after processing but before committing, those events are processed again. That's **at-least-once**: no loss, possible duplicates. This is the usual choice; you make processing idempotent (e.g. MERGE on a key) to handle duplicates.
    - **Commit before processing:** if it crashes after committing but before processing, those events are skipped. That's **at-most-once**: no duplicates, possible loss.

    **Spark Structured Streaming** stores the offsets in its own **checkpoint**, not in Kafka, and together with Delta it achieves exactly-once results in the table.

    ## Interview answer

    - **"What is an offset and why does commit timing matter?"** "It's an event's position in a partition. Committing after processing gives at-least-once (possible duplicates, no loss); committing before gives at-most-once (possible loss). I commit after and make writes idempotent."
  `),

  kreplication: A(`
    > **In one line:** each partition is **replicated** to several brokers (usually 3). One copy is the **leader**; the others are **followers**. The followers that are fully caught up are the **ISR (in-sync replicas)**. With acks=all and min.insync.replicas=2, a write is confirmed only when at least two copies have it, so losing one broker loses no data.

    ## The settings that matter

    - **replication.factor=3:** three copies of each partition.
    - **acks=all** on the producer: wait for all in-sync replicas.
    - **min.insync.replicas=2:** reject writes if fewer than 2 copies are in sync. *Why?* It's better to fail loudly than to accept data that's only on one machine.
    - **If a leader broker dies,** an in-sync follower becomes leader automatically, and producers and consumers switch to it.

    ## Interview answer

    - **"How does Kafka avoid losing data?"** "Each partition is replicated across brokers. With acks=all and min.insync.replicas=2, a write is confirmed only once it's on at least two in-sync copies, and a follower takes over if the leader fails."
  `),

  retention: A(`
    > **In one line:** Kafka keeps events for a set **retention** period (e.g. 7 days) or size, whether or not they've been read, then deletes old segments. **Log compaction** is the other mode: Kafka keeps only the **latest event per key**, which is useful for "current state" topics.

    ## The two modes

    - **Time or size retention (delete):** retention.ms=604800000 keeps 7 days. Good for event streams like telemetry. Consumers must read within that window, or they lose data.
    - **Compaction:** older events with the same key are eventually removed, leaving the newest value per key, for example the current address of each dealer. A message with a key and an empty value (a **tombstone**) deletes that key.

    **For data engineering:** Kafka isn't long-term storage. Land events in the lakehouse (bronze Delta) for history; set Kafka retention long enough to recover from outages and replay a few days if a job has a bug.

    ## Interview answer

    - **"What is log compaction?"** "A retention mode where Kafka keeps only the latest event for each key, so a topic holds the current state of each key instead of all history."
  `),

  ordering: A(`
    > **In one line:** Kafka guarantees order **only within a partition**, not across a whole topic. To keep related events in order (all events for one engine), give them the **same key** so they land in the same partition.

    ## Details worth knowing

    - **Same key → same partition → ordered.** Different keys may be in different partitions, with no order between them.
    - **Retries can reorder events** unless the producer is **idempotent** (enable.idempotence=true, on by default in recent versions), which also prevents duplicates from retries.
    - **Changing the number of partitions** changes which partition a key maps to, which breaks ordering for keys during the change. Choose the partition count carefully up front.
    - **Hot keys:** if one key has huge volume, its partition becomes a bottleneck (the Kafka version of skew).

    **Event time vs arrival order:** even within a partition, events can arrive late (a truck out of network coverage sends hours of readings at once). Downstream processing should use the **event timestamp** and **watermarks**, not arrival order.

    ## Interview answer

    - **"Does Kafka guarantee order?"** "Only within a partition. I use a key like engine_id so each engine's events stay in order, and an idempotent producer so retries don't reorder or duplicate."
  `),

  kvsmq: A(`
    > **In one line:** a traditional **message queue** (RabbitMQ, Azure Service Bus) **deletes** a message once one consumer handles it, which is good for distributing tasks. **Kafka** is a **log** that **keeps** events for a period, so many consumers can read the same events and replay them, which is good for data streams and analytics.

    | | Message queue (RabbitMQ, Service Bus) | Kafka / Event Hubs |
    |---|---|---|
    | After reading | Message removed | Event kept until retention ends |
    | Multiple readers of the same data | Needs extra setup | Built in (consumer groups) |
    | Replay old data | No | Yes |
    | Throughput | Moderate | Very high |
    | Best for | Task queues, commands ("send this email") | Event streams, telemetry, CDC, feeding many systems |

    ## Interview answer

    - **"Kafka vs a message queue?"** "A queue deletes a message once consumed and is for distributing tasks; Kafka keeps an ordered log for a retention period, so many independent consumers can read and replay it, which suits high-volume data streams."
  `),

  ksemantics: A(`
    > **In one line:** delivery guarantees describe what can go wrong when things fail: **at-most-once** (may lose events, never duplicates), **at-least-once** (never loses, may duplicate; the common default) and **exactly-once** (each event affects the result once). In practice, exactly-once results usually come from **at-least-once delivery plus idempotent writes**.

    ## Each guarantee in plain words

    - **At-most-once:** commit the offset first, then process. A crash means some events are skipped. Acceptable only for low-value data like some metrics.
    - **At-least-once:** process first, then commit. A crash means some events are processed twice. You handle that by making the write **idempotent**, e.g. MERGE on event_id so a repeat changes nothing.
    - **Exactly-once:** Kafka supports it within Kafka using **transactions** and idempotent producers. **Spark Structured Streaming writing to Delta** with a checkpoint also gives exactly-once results in the table.

    ## Interview answer

    - **"How do you achieve exactly-once processing?"** "Use at-least-once delivery and make the sink idempotent, deduplicating or MERGEing on a unique event ID. Or use Structured Streaming with a checkpoint into Delta, which commits each micro-batch exactly once."
  `),

  schemareg: A(`
    > **In one line:** a **schema registry** stores the agreed structure (schema) of the messages in each topic, usually in **Avro**, Protobuf or JSON Schema, and checks that producers don't make **incompatible changes** that would break consumers.

    ## Why it's needed

    If a producer renames a field from oil_pressure to oil_psi without warning, every consumer that reads oil_pressure breaks. A schema registry rejects that change unless it follows the agreed **compatibility rule**.

    ## Compatibility, simply

    - **Backward compatible:** new consumers can read old messages. Example: adding a new field **with a default value**.
    - **Forward compatible:** old consumers can read new messages. Example: adding a field that old consumers simply ignore.
    - **Breaking changes:** renaming or removing a required field, or changing a type. These need a new topic or a coordinated migration.

    **The link to data contracts:** a schema registry is one way of enforcing a **data contract** between the producing team and the consuming teams.

    ## Interview answer

    - **"What does a schema registry do?"** "It stores and versions message schemas for each topic and blocks producers from publishing incompatible changes, so consumers don't break."
  `),

  lagscale: A(`
    > **In one line:** **consumer lag** is how far behind a consumer group is: the latest offset in a partition minus the group's committed offset. Growing lag means consumers can't keep up. You fix it by adding consumers (up to the number of partitions), adding partitions, or making processing faster.

    ## Reading lag

    - **Stable lag near zero:** healthy.
    - **Lag that grows steadily:** the consumers process slower than events arrive. Data in the lakehouse will become more and more out of date.
    - **A spike that then drains:** a burst of events or a temporary slowdown; usually fine.

    ## Fixes

    1. **More consumers in the group,** up to one per partition.
    2. **More partitions,** to allow more consumers (careful: this changes key-to-partition mapping).
    3. **Faster processing:** batch writes, avoid slow per-event calls to other systems, and give the streaming cluster more resources.
    4. **Look for a hot partition:** if lag is high on one partition only, one key is overloaded.

    **Alert on lag**, not just on job failure. A streaming job can be "running" while falling hours behind.

    ## Interview answer

    - **"What is consumer lag and what do you do if it grows?"** "The gap between the newest offset and what the consumer group has processed. If it grows, I scale consumers up to the partition count, add partitions if needed, speed up processing, and check for a hot partition."
  `),

  statefulstream: A(`
    > **In one line:** **stateless** stream processing handles each event on its own (filter, convert units). **Stateful** processing remembers things across events: counts per window, running averages, deduplication, joins between streams. It needs **state storage**, **windows** and **watermarks** to handle late data.

    ## Windows

    - **Tumbling window:** fixed, non-overlapping blocks, e.g. average oil pressure per engine for every 5 minutes.
    - **Sliding window:** overlapping blocks, e.g. the last 10 minutes, updated every minute.
    - **Session window:** groups events separated by gaps of inactivity, e.g. one driving session.

    ## Event time and watermarks

    - **Event time** is when the reading happened on the engine; **processing time** is when it reached the system. Use event time for correct windows.
    - A **watermark** says how long to wait for late events: withWatermark("event_time", "10 minutes") means "accept events up to 10 minutes late, then finalise the window". Events later than that are dropped (or sent to a separate table).
    - *Why a limit?* Without it, Spark would have to keep the state for every window forever, and memory would grow without end.

    ## Example (Spark)

    «««python
    from pyspark.sql import functions as F
    avg5 = (telemetry
            .withWatermark("event_time", "10 minutes")
            .groupBy("engine_id", F.window("event_time", "5 minutes"))
            .agg(F.avg("oil_pressure").alias("avg_oil")))
    »»»

    ## Interview answer

    - **"How do you handle late-arriving events in streaming?"** "Process on event time with a watermark that sets how late an event may be; within it, windows are updated, and after it the window is finalised and state is dropped. Very late events can go to a separate table for correction."
  `),

  connect: A(`
    > **In one line:** **Kafka Connect** is a framework for moving data **between Kafka and other systems without writing code**, using ready-made **connectors**. **Source connectors** bring data in (e.g. **Debezium** reads database changes for CDC), and **sink connectors** push data out (to storage, databases or search).

    ## Common connectors

    - **Debezium (source):** reads a database's change log (SQL Server, MySQL, Postgres) and publishes every insert, update and delete as an event. This is the standard way to do log-based **CDC** into Kafka.
    - **JDBC source/sink:** reads or writes database tables by query.
    - **Storage sink:** writes topics to S3 or ADLS files.

    **On Azure / Databricks:** you'll often see Event Hubs instead of Kafka, Debezium or ADF for CDC, and Spark Structured Streaming or Lakeflow pipelines reading the stream into Delta.

    ## Interview answer

    - **"How would you stream database changes into the lakehouse?"** "Use log-based CDC, for example Debezium through Kafka Connect, to publish every change as an event, then a Structured Streaming job MERGEs those changes into a silver Delta table."
  `),
};
