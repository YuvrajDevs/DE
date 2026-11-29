const { T } = require('../_t.cjs');
const A = md => ({ ...T(md), level: 'aware' });

module.exports = {
  ml: A(`
    > **In one line:** **machine learning (ML)** means a program **learns patterns from past data** to make predictions on new data, instead of a person writing every rule by hand. For example, it can learn which telemetry patterns came before past engine failures and then predict which engines are likely to fail soon. Data engineers supply the **clean, well-structured data** ML depends on.

    ## The basic types

    - **Supervised learning:** learn from examples that have the answer (the **label**).
      - **Classification:** predicts a category, e.g. "will this engine fail in the next 30 days: yes or no?"
      - **Regression:** predicts a number, e.g. "how many days until this part wears out?"
    - **Unsupervised learning:** find patterns without labels, e.g. grouping similar failure reports, or spotting unusual sensor readings (**anomaly detection**).

    ## The ML lifecycle and where the data engineer fits

    1. **Define the problem and the label** (with data scientists and the business).
    2. **Prepare data:** build training tables from claims, telemetry and build data. *This is mostly data engineering.*
    3. **Create features** (inputs to the model) such as average oil pressure over 7 days.
    4. **Train and evaluate** the model (data scientists).
    5. **Deploy:** run the model in batch (score all engines daily) or behind an API.
    6. **Monitor:** check whether accuracy drops over time because the data changes (**drift**), and retrain.

    **MLOps** applies DevOps ideas to this: versioned data and models (e.g. with **MLflow**), automated training pipelines, and monitoring.

    ## Words to know

    - **Training vs inference:** training builds the model from history; inference uses it on new data.
    - **Overfitting:** the model memorises the training data and does badly on new data.
    - **Data leakage:** training data accidentally includes information not available at prediction time, so the model looks better than it really is.
    - **Drift:** the input data or the relationships change over time, so model accuracy falls.

    ## Interview answer

    - **"How does a data engineer support ML?"** "By building reliable, versioned training datasets and feature pipelines with point-in-time correct history and no leakage, serving the same features for inference, and monitoring data quality and drift."
  `),

  features: A(`
    > **In one line:** a **feature** is an input value the model uses, like "average oil pressure over the last 7 days" or "number of past claims for this engine". **Feature engineering** creates them from raw data, and a **feature store** keeps them in one place so training and live predictions use **exactly the same logic**.

    ## Examples for predicting engine failure

    - engine_age_days;
    - avg_oil_pressure_7d and max_coolant_temp_7d (rolling windows over telemetry);
    - fault_code_count_30d;
    - past_claims_count;
    - duty_cycle category (highway, mining, construction).

    ## The two rules that matter most

    1. **Point-in-time correctness:** a training row for 1 March may only use data known **on 1 March**. If a feature includes later information (like a claim filed on 5 March), that's **leakage**, and the model will fail in real use.
    2. **Same logic for training and serving:** if training calculates the 7-day average one way and the live system another way (**training-serving skew**), predictions are wrong. A feature store or shared feature code prevents this.

    ## Feature store

    A central catalog of feature tables (e.g. the **Databricks Feature Store** in Unity Catalog) that:
    - stores features computed by scheduled pipelines;
    - supports **point-in-time lookups** to build training sets;
    - serves the latest values for live predictions;
    - records which models use which features, so features are reused rather than rebuilt by every team.

    ## Interview answer

    - **"What is a feature store and why use one?"** "A central place to compute, store and share ML features, giving point-in-time correct training data and the same feature values for live predictions, which avoids leakage and training-serving skew."
  `),

  genai: A(`
    > **In one line:** **generative AI (GenAI)** uses **large language models (LLMs)**, like Claude or GPT, to produce text, code or summaries from instructions (prompts). In data work it's used to **answer questions over documents and data, summarise service reports, classify free text and help write code**. Data engineers prepare the clean, governed data it needs.

    ## Key ideas in plain words

    - **LLM:** a model trained on huge amounts of text that predicts the next words, which lets it answer, summarise and write.
    - **Prompt:** the instructions and context you give the model.
    - **Hallucination:** the model confidently states something false, especially when it doesn't have the right information. **Grounding** it in your own data (RAG) reduces this.
    - **Token:** a piece of text (about 3/4 of a word) that models count for input limits and cost.
    - **Embedding:** a list of numbers representing the meaning of a piece of text. Similar texts get similar numbers, which enables **semantic search**.

    ## Uses at a company like Cummins

    - **Technician assistant:** answers "how do I fix fault code 3714 on an X15?" from service manuals (RAG).
    - **Summarising and classifying warranty claim text** into failure categories.
    - **"Ask your data":** business users ask questions in plain English, and tools like Databricks Genie or Copilot turn them into SQL over well-described tables.
    - **Code help** for data engineers.

    ## What data engineers provide

    - clean, de-duplicated documents with metadata;
    - well-documented tables and metric definitions, so "ask your data" tools answer correctly;
    - permission-aware retrieval;
    - removal or masking of personal data;
    - pipelines to keep indexes current;
    - logs to monitor quality and cost.

    ## Interview answer

    - **"How can data engineering support GenAI?"** "By preparing clean, governed, well-documented data: chunked documents with metadata and permissions for RAG, and well-described tables and metrics so assistants answer business questions correctly, plus pipelines that keep it all fresh."
  `),

  rag: A(`
    > **In one line:** **RAG (retrieval-augmented generation)** makes an AI assistant answer from **your own documents**: it first **searches** for the most relevant passages, then gives them to the LLM along with the question, so the answer is based on real, current company information rather than the model's memory.

    ## How it works

    **Preparation (a data pipeline):**
    1. **Collect** documents: service manuals, bulletins, technician notes.
    2. **Extract and clean** the text; remove duplicates and old versions.
    3. **Chunk:** split the text into passages of a few hundred words, at sensible boundaries like headings.
    4. **Embed:** turn each chunk into an **embedding** (a list of numbers representing its meaning).
    5. **Store** the chunks, embeddings and **metadata** (engine model, document date, source, access group) in a **vector index** (e.g. Databricks Vector Search).

    **Answering a question:**
    1. Embed the user's question.
    2. Find the chunks with the most similar meaning (**vector search**), filtered by metadata and **the user's permissions**.
    3. Send the question and those chunks to the LLM: "Answer using only this context, and cite the sources."
    4. Return the answer with links to the source documents.

    ## Why RAG instead of retraining the model

    - **Fresh:** update the index when documents change; no retraining needed.
    - **Traceable:** answers can cite their sources.
    - **Controlled:** retrieval can respect who's allowed to see which document.
    - **Cheaper** than fine-tuning a model.

    ## What goes wrong (and the data engineer's part in fixing it)

    - **Bad chunking** splits steps of a procedure apart → chunk by section.
    - **Old document versions** give outdated answers → keep the index in sync and remove superseded docs.
    - **Missing metadata** means you can't filter by engine model → extract metadata during ingestion.
    - **No permission filter** leaks restricted content → carry access rules into the index.

    ## Interview answer

    - **"What is RAG?"** "A pattern where relevant passages are retrieved from your own documents, usually through vector search on embeddings, and given to the LLM as context, so answers are grounded in current company data and can cite sources."
  `),

  iot: A(`
    > **In one line:** **IoT (Internet of Things)** means physical devices, such as engines, generators and factory machines, with sensors that **send data over the internet**. For Cummins, connected engines send **telemetry** (oil pressure, temperatures, fuel rate, fault codes, location), which data engineers ingest and turn into insights like failure prediction.

    ## What IoT data looks like

    - **Time series:** readings every second or minute, with a device ID and a timestamp.
    - **Huge volume:** thousands or millions of devices × many readings each.
    - **Messy:** readings arrive **late or out of order** (an engine was out of network coverage), duplicates are sent after retries, sensors drift or fail and report nonsense, and firmware versions send different fields.
    - **Events too:** fault codes (DTCs, diagnostic trouble codes), start and stop events.

    ## Typical uses

    - **Remote monitoring and alerts:** notify the customer or dealer when a critical fault occurs.
    - **Predictive maintenance:** predict failures before they happen (next topic).
    - **Warranty analytics:** link field failures to telemetry, build data and parts.
    - **Product engineering:** how engines are really used, to improve designs.

    ## Interview answer

    - **"What challenges does IoT data bring?"** "High volume and velocity, late and out-of-order events, duplicates, sensor errors and changing message formats across firmware. That needs streaming ingestion on event time with watermarks, deduplication, validation and schema handling."
  `),

  predmaint: A(`
    > **In one line:** **predictive maintenance** uses telemetry and history to **predict when an engine or part is likely to fail**, so it can be serviced **before** it breaks. Data engineering builds the datasets that make it possible: telemetry features joined with failure and maintenance history, per engine, over time.

    ## Three approaches to maintenance

    - **Reactive:** fix it after it breaks. Costly downtime and possible extra damage.
    - **Preventive:** service on a fixed schedule (every 500 hours). Simple, but often too early (wasted parts) or too late.
    - **Predictive:** service when the data says failure is likely. Less downtime, fewer unnecessary repairs.

    ## The data behind it

    1. **Telemetry features** per engine per day: rolling averages, maximums, trends and fault-code counts.
    2. **Labels:** did this engine have a failure (from warranty claims and service records) within the next N days?
    3. **Context:** engine model, build plant and date, part versions, duty cycle, age.
    4. **One training table** at the grain of **engine per day**, built **point-in-time correct**, so only data up to that day is used.

    ## The pipeline

    Telemetry streams in through IoT Hub / Event Hubs → bronze → cleaned, deduplicated silver → daily feature tables (gold / feature store) → model training → daily scoring of all engines → high-risk engines sent to service teams or dealers → outcomes recorded and fed back to improve the model.

    ## Interview answer

    - **"How would you build data for predictive maintenance?"** "Ingest telemetry by streaming, clean and deduplicate it on event time, compute daily per-engine features, join them with failure labels from claims and service records in a point-in-time correct way, add engine context, and publish it as a feature table for training and daily scoring."
  `),

  iotingest: A(`
    > **In one line:** IoT ingestion on Azure usually goes **devices → IoT Hub (secure device connections) → Event Hubs / Kafka → Spark Structured Streaming → bronze Delta**, then clean silver and aggregated gold tables. The pipeline must cope with **huge volume, late and duplicate events, and changing message formats**.

    ## The flow, step by step

    1. **Devices** send messages (usually JSON) with device ID, timestamp and readings, often buffered when offline and sent later.
    2. **IoT Hub** authenticates each device, receives the messages and can send commands back to devices. It routes the messages to an **Event Hubs**-compatible endpoint.
    3. **Structured Streaming** reads the stream and writes raw messages to a **bronze Delta** table with a checkpoint (exactly-once into Delta).
    4. **Silver:**
       - parse the JSON;
       - convert units;
       - **deduplicate** on device ID plus event time plus sequence number;
       - **validate ranges** (e.g. an oil pressure of 9,999 is a sensor error);
       - handle late data with **watermarks**.
    5. **Gold:** per-engine per-minute or per-day aggregates, fault events, and feature tables for ML and dashboards.

    ## Design tips

    - **Partition or cluster bronze by date**, and expect many small files, so run OPTIMIZE regularly.
    - **Keep raw messages** in bronze, so you can reprocess after fixing parsing bugs.
    - **Handle schema changes** from firmware updates: store the raw JSON and parse with tolerant schemas, alerting on new or missing fields.
    - **Use event time, not arrival time,** for windows and features.
    - **Cost:** not everything needs continuous streaming; trigger(availableNow=True) on a schedule may be enough for hourly needs.

    ## Interview answer

    - **"Design ingestion for engine telemetry."** "Devices send to IoT Hub, which routes to Event Hubs; a Structured Streaming job writes raw messages to bronze Delta with a checkpoint; silver parses, validates and deduplicates on event time with a watermark; gold builds per-engine aggregates and features. Plus OPTIMIZE for small files and alerts on lag and schema changes."
  `),
};
