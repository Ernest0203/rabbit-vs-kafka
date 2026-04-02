export default function OrderCard({ order, color }) {
  const statusColor = {
    pending:    "#6b6860",
    processing: color,
    done:       "#3ab07a",
    replayed:   "#8b7cf8",
  };

  return (
    <div style={{
      background: "#161616",
      border: `1px solid ${order.status === "processing" ? color : "#2a2a2a"}`,
      borderRadius: "8px",
      padding: "12px 14px",
      fontFamily: '"JetBrains Mono", monospace',
      fontSize: "12px",
      transition: "border-color 0.3s",
    }}>
      {/* Заголовок */}
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
        <span style={{ color: "#e8e6e0", fontWeight: 500 }}>{order.item}</span>
        <span style={{ color: statusColor[order.status] ?? "#6b6860" }}>
          {order.status}
        </span>
      </div>

      {/* Детали */}
      <div style={{ color: "#6b6860", display: "flex", flexDirection: "column", gap: "3px" }}>
        <span>id: {order.id}</span>
        <span>qty: {order.quantity}</span>
        {order.offset !== undefined && (
          <span>offset: {order.offset} | partition: {order.partition}</span>
        )}
        <span>{new Date(order.createdAt).toLocaleTimeString()}</span>
      </div>
    </div>
  );
}