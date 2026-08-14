import { apiClient } from '../../lib/api/client';
import { Chat, ChatMessage } from '../../types/chat.types';

export const chatApi = {
  list: (tenantId: string, userId: string) =>
    apiClient.get<{ sessions: Chat[] }>(`/chats/sessions?tenantId=${tenantId}&userId=${userId}`).then(data => data.sessions),

  create: (payload: { tenantId: string; userId: string; title?: string; agentId?: string }) =>
    apiClient.post<Chat>('/chats/sessions', payload),

  getMessages: (sessionId: string, tenantId: string) =>
    apiClient.get<{ messages: ChatMessage[] }>(`/chats/sessions/${sessionId}/messages?tenantId=${tenantId}`).then(data => data.messages),

  addMessage: (sessionId: string, payload: { tenantId: string; role: 'user' | 'assistant' | 'system' | 'tool'; content: string; contentType?: string; taskId?: string; parentMessageId?: string; metadata?: Record<string, unknown> }) =>
    apiClient.post<ChatMessage>(`/chats/sessions/${sessionId}/messages`, payload),

  delete: (sessionId: string, tenantId: string) =>
    apiClient.delete(`/chats/sessions/${sessionId}?tenantId=${tenantId}`),
};
