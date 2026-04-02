import { useSSE } from "../hooks/useSSE";
import { useOrders } from "../hooks/useOrders";
import { useState } from "react";
import OrderCard from "./OrderCard";

const MENU = ["🍕 Pizza", "🍔 Burger", "🌮 Taco", "🍜 Ramen", "🍣 Sushi"];

export default function OrderLane({ name, serverUrl, color, showReplay }) {
  const { events, connected, clear } = useSSE(`${serverUrl}/events`);
  const { sendOrder, replay, loading } = useOrders(serverUrl);
  const [qty, setQty] = useState(1);

  return (
    <div style={{
      flex: 1,
      minWidth: 0,
      display: "flex",
      flexDirection: "column",
      gap: "12px",
      padding: "20px",
      background: "#111",
      borderRadius: "12px",
      border: `1px solid #2a2a2a`,
    }}>
      {/* Заголовок */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{
            width: "8px", height: "8px", borderRadius: "50%",
            background: connected ? color : "#444",
            display: "inline-block",
            boxShadow: connected ? `0 0 6px ${color}` : "none",
            transition: "all 0.3s",
          }}/>
          <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: "13px", color }}>
            {name}
          </span>
        </div>
        <span style={{ fontSize: "11px", color: "#6b6860", fontFamily: "monospace" }}>
          {events.length} orders
        </span>
      </div>

      {/* Меню */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
        {MENU.map((item) => (
          <button
            key={item}
            onClick={() => sendOrder(item, qty)}
            disabled={loading || !connected}
            style={{
              background: "transparent",
              border: `1px solid #2a2a2a`,
              borderRadius: "6px",
              color: "#e8e6e0",
              padding: "5px 10px",
              fontSize: "12px",
              cursor: "pointer",
              transition: "border-color 0.2s",
            }}
            onMouseEnter={(e) => e.target.style.borderColor = color}
            onMouseLeave={(e) => e.target.style.borderColor = "#2a2a2a"}
          >
            {item}
          </button>
        ))}
      </div>

      {/* Количество + управление */}
      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
        <label style={{ fontSize: "12px", color: "#6b6860", fontFamily: "monospace" }}>qty:</label>
        <input
          type="number"
          min={1}
          max={10}
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          style={{
            width: "50px",
            background: "#161616",
            border: "1px solid #2a2a2a",
            borderRadius: "4px",
            color: "#e8e6e0",
            padding: "4px 8px",
            fontSize: "12px",
            fontFamily: "monospace",
          }}
        />
        <button
          onClick={clear}
          style={{
            marginLeft: "auto",
            background: "transparent",
            border: "1px solid #2a2a2a",
            borderRadius: "6px",
            color: "#6b6860",
            padding: "5px 10px",
            fontSize: "11px",
            cursor: "pointer",
          }}
        >
          clear UI
        </button>
        {showReplay && (
          <button
            onClick={replay}
            style={{
              background: "transparent",
              border: "1px solid #8b7cf8",
              borderRadius: "6px",
              color: "#8b7cf8",
              padding: "5px 10px",
              fontSize: "11px",
              cursor: "pointer",
            }}
          >
            ↺ replay
          </button>
        )}
      </div>

      {/* Лента заказов */}
      <div style={{
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        overflowY: "auto",
        maxHeight: "calc(100vh - 280px)",
      }}>
        {events.length === 0 && (
          <div style={{ color: "#6b6860", fontSize: "12px", fontFamily: "monospace", textAlign: "center", marginTop: "20px" }}>
            no orders yet
          </div>
        )}
        {events.map((order) => (
          <OrderCard key={order.id} order={order} color={color} />
        ))}
      </div>
    </div>
  );
}