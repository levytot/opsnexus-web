import { SSEEvent } from '@/lib/sse/sse-types';

export class SSEClient {
  private eventSource: EventSource | null = null;
  private reconnectAttempts = 0;
  private maxReconnects = 5;

  connect(taskId: string, onEvent: (e: SSEEvent) => void) {
    const url = `/api/v1/session?taskId=${taskId}`;
    this.eventSource = new EventSource(url, { withCredentials: true });

    this.eventSource.onmessage = (e) => {
      try {
        const parsed = JSON.parse(e.data) as SSEEvent;
        onEvent(parsed);
        this.reconnectAttempts = 0;
      } catch (err) {
        console.error('Failed to parse SSE event data', err);
      }
    };

    this.eventSource.onerror = () => {
      this.eventSource?.close();
      if (this.reconnectAttempts < this.maxReconnects) {
        const delay = Math.min(1000 * 2 ** this.reconnectAttempts, 30000);
        setTimeout(() => this.connect(taskId, onEvent), delay);
        this.reconnectAttempts++;
      }
    };
  }

  disconnect() {
    this.eventSource?.close();
    this.eventSource = null;
  }
}
