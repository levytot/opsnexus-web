import { useEffect, useState } from 'react';

export function useSSE(url: string | null) {
  const [data, setData] = useState<unknown>(null);
  const [error, setError] = useState<Error | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!url) return;

    const eventSource = new EventSource(url);

    eventSource.onopen = () => setConnected(true);
    
    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        setData(parsed);
      } catch (_err) {
        setData(event.data);
      }
    };

    eventSource.onerror = (_err) => {
      setError(new Error('SSE connection error'));
      setConnected(false);
      eventSource.close();
    };

    return () => {
      eventSource.close();
      setConnected(false);
    };
  }, [url]);

  return { data, error, connected };
}
