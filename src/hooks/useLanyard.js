import { useEffect, useState } from 'react';

const LANYARD_ID = '513408623700082689';

export function useLanyard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const ws = new WebSocket('wss://api.lanyard.rest/socket');
    let heartbeatInterval = null;

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);

      if (msg.op === 1) {
        // Hello – send initialize
        ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: LANYARD_ID } }));
        heartbeatInterval = setInterval(() => {
          ws.send(JSON.stringify({ op: 3 }));
        }, msg.d.heartbeat_interval);
      }

      if (msg.op === 0) {
        setData(msg.d);
        setLoading(false);
      }
    };

    ws.onerror = () => {
      // Fallback to REST
      fetch(`https://api.lanyard.rest/v1/users/${LANYARD_ID}`)
        .then(r => r.json())
        .then(json => {
          setData(json.data);
          setLoading(false);
        })
        .catch(e => {
          setError(e.message);
          setLoading(false);
        });
    };

    return () => {
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      ws.close();
    };
  }, []);

  return { data, loading, error };
}
