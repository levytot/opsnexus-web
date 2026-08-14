import { apiClient } from '../../lib/api/client';
import { Agent } from '../../types/models';

export const agentsApi = {
  list: (tenantId?: string) => apiClient.get<{ agents: Agent[] }>(`/agents${tenantId ? `?tenantId=${tenantId}` : ''}`).then(data => data.agents),
  create: (payload: { tenantId?: string, name: string, description?: string, systemPrompt: string, allowedMcpSystems?: string[], slug?: string, maxToolCalls?: number, maxIterations?: number, modelProvider?: string, modelName?: string, modelConfig?: Record<string, unknown> }) =>
    apiClient.post<Agent>('/agents', payload),
  update: (id: string, payload: { tenantId?: string, name?: string, description?: string, systemPrompt?: string, allowedMcpSystems?: string[], slug?: string, maxToolCalls?: number, maxIterations?: number, modelProvider?: string, modelName?: string, modelConfig?: Record<string, unknown> }) =>
    apiClient.put<Agent>(`/agents/${id}`, payload),
  delete: (id: string, tenantId?: string) => apiClient.delete(`/agents/${id}${tenantId ? `?tenantId=${tenantId}` : ''}`),
};
