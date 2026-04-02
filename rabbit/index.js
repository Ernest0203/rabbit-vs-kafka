const express = require("express");
const cors = require("cors");
const { connect, getChannel, QUEUE_NAME } = require("./rabbit");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Список активных SSE-клиентов
const sseClients = new Set();

// ─── POST /order ──────────────────────────────────────────────
// Принимает заказ от React и публикует в RabbitMQ
app.post("/order", (req, res) => {
  const { item, quantity } = req.body;
  if (!item) return res.status(400).json({ error: "item is required" });

  const order = {
    id: `R-${Date.now()}`,
    item,
    quantity: quantity || 1,
    status: "pending",
    createdAt: new Date().toISOString(),
    broker: "rabbitmq",
  };

  try {
    const channel = getChannel();
    // persistent: true — сообщение переживёт рестарт брокера
    channel.sendToQueue(QUEUE_NAME, Buffer.from(JSON.stringify(order)), {
      persistent: true,
    });
    console.log("[Producer] Sent order:", order.id);
    res.json({ ok: true, order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /events ──────────────────────────────────────────────
// SSE endpoint — React подписывается сюда и получает обновления
app.get("/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  // Отправляем heartbeat каждые 15 сек чтобы соединение не закрылось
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

// ─── Broadcast ────────────────────────────────────────────────
function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  sseClients.forEach((client) => client.write(payload));
}

// ─── Consumer ─────────────────────────────────────────────────
// Читает из очереди и рассылает обновления через SSE
async function startConsumer() {
  const channel = getChannel();

  // prefetch(1) — воркер берёт по одному сообщению за раз
  channel.prefetch(1);

  channel.consume(QUEUE_NAME, async (msg) => {
    if (!msg) return;

    const order = JSON.parse(msg.content.toString());
    console.log("[Consumer] Processing:", order.id);

    // Статус: processing
    broadcast("order", { ...order, status: "processing" });

    // Симулируем время приготовления 1–3 сек
    await new Promise((r) => setTimeout(r, 1000 + Math.random() * 2000));

    // Статус: done
    broadcast("order", { ...order, status: "done" });

    // Подтверждаем обработку — сообщение удалится из очереди
    channel.ack(msg);
  });

  console.log("[Consumer] Listening on queue:", QUEUE_NAME);
}

// ─── GET /health ──────────────────────────────────────────────
app.get("/health", (_, res) => res.json({ ok: true, broker: "rabbitmq" }));

// ─── Start ────────────────────────────────────────────────────
(async () => {
  await connect();
  await startConsumer();
  app.listen(PORT, () => console.log(`[server-rabbit] Listening on :${PORT}`));
})();