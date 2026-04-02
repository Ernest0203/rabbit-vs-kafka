const { Kafka } = require("kafkajs");

const KAFKA_BROKER = process.env.KAFKA_BROKER || "localhost:9092";
const TOPIC = "orders";

const kafka = new Kafka({
  clientId: "order-service",
  brokers: [KAFKA_BROKER],
  retry: {
    initialRetryTime: 3000,
    retries: 10,
  },
});

const producer = kafka.producer();
const consumers = {};

async function connectProducer() {
  await producer.connect();
  console.log("[Kafka] Producer connected");
}

// groupId определяет независимую группу потребителей.
// Две разные группы читают один топик независимо друг от друга —
// каждая хранит свой offset. Это принципиальное отличие от RabbitMQ.
async function createConsumer(groupId) {
  if (consumers[groupId]) return consumers[groupId];
  const consumer = kafka.consumer({ groupId });
  await consumer.connect();
  await consumer.subscribe({ topic: TOPIC, fromBeginning: false });
  consumers[groupId] = consumer;
  console.log(`[Kafka] Consumer connected, group: ${groupId}`);
  return consumer;
}

async function replayConsumer(groupId, onMessage) {
  // Новый временный consumer с fromBeginning: true —
  // читает весь топик с самого первого сообщения
  const tempId = `${groupId}-replay-${Date.now()}`;
  const consumer = kafka.consumer({ groupId: tempId });
  await consumer.connect();
  await consumer.subscribe({ topic: TOPIC, fromBeginning: true });

  await consumer.run({
    eachMessage: async ({ message }) => {
      const order = JSON.parse(message.value.toString());
      onMessage(order);
    },
  });

  // Останавливаем через 5 сек — достаточно для небольшого топика
  setTimeout(async () => {
    await consumer.disconnect();
    console.log(`[Kafka] Replay consumer ${tempId} stopped`);
  }, 5000);
}

module.exports = {
  producer,
  connectProducer,
  createConsumer,
  replayConsumer,
  TOPIC,
};