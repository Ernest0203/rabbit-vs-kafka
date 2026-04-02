import { useEffect, useRef, useState } from "react";

export function useSSE(url) {
  const [events, setEvents] = useState([]);
  const [connected, setConnected] = useState(false);
  const esRef = useRef(null);

  useEffect(() => {
    const es = new EventSource(url);
    esRef.current = es;

    es.onopen = () => setConnected(true);

    es.onerror = () => setConnected(false);

    // Обновления заказов
    es.addEventListener("order", (e) => {
      const order = JSON.parse(e.data);
      setEvents((prev) => {
        const exists = prev.find((o) => o.id === order.id);
        if (exists) {
          // Обновляем статус существующего заказа
          return prev.map((o) => (o.id === order.id ? order : o));
        }
        // Новый заказ — добавляем в начало
        return [order, ...prev];
      });
    });

    // Аналитика (только kafka-side)
    es.addEventListener("analytics", (e) => {
      const data = JSON.parse(e.data);
      console.log("[analytics]", data);
    });

    // Сигнал начала replay
    es.addEventListener("replay-start", (e) => {
      const data = JSON.parse(e.data);
      console.log("[replay]", data.message);
      // Очищаем ленту перед replay
      setEvents([]);
    });

    return () => {
      es.close();
      setConnected(false);
    };
  }, [url]);

  function clear() {
    setEvents([]);
  }

  return { events, connected, clear };
}