import OrderLane from "./components/OrderLane";

const RABBIT_URL = import.meta.env.VITE_RABBIT_URL || "http://localhost:3001";
const KAFKA_URL  = import.meta.env.VITE_KAFKA_URL  || "http://localhost:3002";

export default function App() {
  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      padding: "20px",
      gap: "16px",
    }}>
      {/* Шапка */}
      <div style={{ display: "flex", alignItems: "baseline", gap: "12px" }}>
        <h1 style={{
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: "16px",
          fontWeight: 500,
          color: "#e8e6e0",
        }}>
          live order dashboard
        </h1>
        <span style={{ fontSize: "12px", color: "#6b6860", fontFamily: "monospace" }}>
          rabbitmq vs kafka
        </span>
      </div>

      {/* Две ленты */}
      <div style={{
        display: "flex",
        gap: "16px",
        flex: 1,
        alignItems: "flex-start",
      }}>
        <OrderLane
          name="RabbitMQ"
          serverUrl={RABBIT_URL}
          color="#e8734a"
          showReplay={false}
        />
        <OrderLane
          name="Kafka"
          serverUrl={KAFKA_URL}
          color="#3ab07a"
          showReplay={true}
        />
      </div>
    </div>
  );
}