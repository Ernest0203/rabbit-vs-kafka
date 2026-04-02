const express = require("express");
const cors = require("cors");
const {
  producer,
  connectProducer,
  createConsumer,
  replayConsumer,
  TOPIC,
} = require("./kafka");

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

// Список активных SSE-клиентов
const sseClients = new Set();

// ─── POST /order ──────────────────────────────────────────────
// Принимает заказ и публикует в Kafka топик
app.post("/order", async (req, res) => {
  const { item, quantity } = req.body;
  if (!item) return res.status(400).json({ error: "item is required" });

  const order = {
    id: `K-${Date.now()}`,
    item,
    quantity: quantity || 1,
    status: "pending",
    createdAt: new Date().toISOString(),
    broker: "kafka",
  };

  try {
    await producer.send({
      topic: TOPIC,
      messages: [
        {
          // key по item — все заказы одного блюда идут в одну партицию
          // это гарантирует порядок обработки для каждого типа заказа
          key: item,
          value: JSON.stringify(order),
        },
      ],
    });
    console.log("[Producer] Sent order:", order.id);
    res.json({ ok: true, order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /events ──────────────────────────────────────────────
// SSE endpoint — React подписывается сюда
app.get("/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const heartbeat = setInterval(() => {
    res.write(": heartbeat\n\n");
  }, 15000);

  sseClients.add(res);
  console.log(`[SSE] Client connected. Total: ${sseClients.size}`);

  req.on("close", () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
    console.log(`[SSE] Client disconnected. Total: ${sseClients.size}`);
  });
});

// ─── GET /replay ──────────────────────────────────────────────
// Ключевая фича Kafka: перечитать весь топик с начала.
// В RabbitMQ такого нет — сообщения удаляются после ack.
app.get("/replay", async (req, res) => {
  console.log("[Replay] Starting replay from beginning...");
  broadcast("replay-start", { message: "Replaying all orders from offset 0" });

  await replayConsumer("kitchen-replay", (order) => {
    broadcast("order", { ...order, status: "replayed", replay: true });
  });

  res.json({ ok: true, message: "Replay started" });
});

// ─── Broadcast ────────────────────────────────────────────────
function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  sseClients.forEach((client) => client.write(payload));
}

// ─── Consumer: kitchen group ──────────────────────────────────
async function startKitchenConsumer() {
  const consumer = await createConsumer("kitchen");

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      const order = JSON.parse(message.value.toString());
      console.log(
        `[Kitchen] Processing: ${order.id} | partition: ${partition} | offset: ${message.offset}`
      );

      // Шлём offset в SSE — наглядно показывает как Kafka отслеживает позицию
      broadcast("order", {
        ...order,
        status: "processing",
        partition,
        offset: message.offset,
      });

      await new Promise((r) => setTimeout(r, 1000 + Math.random() * 2000));

      broadcast("order", {
        ...order,
        status: "done",
        partition,
        offset: message.offset,
      });
    },
  });

  console.log("[Consumer] Kitchen group listening on topic:", TOPIC);
}

// ─── Consumer: analytics group ────────────────────────────────
// Вторая независимая группа читает тот же топик параллельно.
// Это невозможно в RabbitMQ без дублирования очереди.
async function startAnalyticsConsumer() {
  const consumer = await createConsumer("analytics");

  await consumer.run({
    eachMessage: async ({ message }) => {
      const order = JSON.parse(message.value.toString());
      console.log(`[Analytics] Saw order: ${order.id}`);

      broadcast("analytics", {
        orderId: order.id,
        item: order.item,
        seenAt: new Date().toISOString(),
      });
    },
  });

  console.log("[Consumer] Analytics group listening on topic:", TOPIC);
}

// ─── GET /health ──────────────────────────────────────────────
app.get("/health", (_, res) => res.json({ ok: true, broker: "kafka" }));

// ─── Start ────────────────────────────────────────────────────
(async () => {
  await connectProducer();
  await startKitchenConsumer();
  await startAnalyticsConsumer();
  app.listen(PORT, () => console.log(`[server-kafka] Listening on :${PORT}`));
})();