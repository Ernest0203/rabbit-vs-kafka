import { useState } from "react";

export function useOrders(serverUrl) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function sendOrder(item, quantity = 1) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${serverUrl}/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item, quantity }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function replay() {
    try {
      await fetch(`${serverUrl}/replay`);
    } catch (err) {
      setError(err.message);
    }
  }

  return { sendOrder, replay, loading, error };
}