const amqp = require("amqplib");

const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://guest:guest@localhost:5672";
const QUEUE_NAME = "orders";

let channel = null;

async function connect() {
  let retries = 10;
  while (retries > 0) {
    try {
      const conn = await amqp.connect(RABBITMQ_URL);
      channel = await conn.createChannel();
      // durable: true — очередь переживёт рестарт RabbitMQ
      await channel.assertQueue(QUEUE_NAME, { durable: true });
      console.log("[RabbitMQ] Connected, queue ready:", QUEUE_NAME);
      return channel;
    } catch (err) {
      console.log(`[RabbitMQ] Connection failed, retrying... (${retries} left)`);
      retries--;
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  throw new Error("[RabbitMQ] Could not connect after retries");
}

function getChannel() {
  if (!channel) throw new Error("[RabbitMQ] Not connected yet");
  return channel;
}

module.exports = { connect, getChannel, QUEUE_NAME };