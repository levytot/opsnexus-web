import { apiClient } from './client';
import { Task, Approval, McpSystem, McpTool, AgentProfile, SopTemplate } from '../../types/models';

export const api = {
  tasks: {
    list: (taskType?: string) => apiClient.get<{ tasks: Task[] }>(`/tasks${taskType ? `?taskType=${taskType}` : ''}`).then(data => data.tasks),
    get: (taskId: string) => apiClient.get<Task>(`/tasks/${taskId}`),
    submit: (goal: string, payload?: { sessionId?: string, agentProfileId?: string, taskType?: string }) => apiClient.post<{ taskId: string, status: string }>('/tasks', { goal, ...payload }),
    resume: (taskId: string, payload: { tenantId: string, approved: boolean, reason?: string }) =>
      apiClient.post(`/tasks/${taskId}/resume`, payload),
    events: (taskId: string) => apiClient.get<{ events: import('../../types/models').TaskEvent[] }>(`/tasks/${taskId}/events`).then(data => data.events),
  },
  approvals: {
    list: () => apiClient.get<{ approvals: Approval[] }>('/approvals').then(data => data.approvals),
    decide: (approvalId: string, payload: { tenantId: string, approved: boolean, reason?: string }) =>
      apiClient.post(`/approvals/${approvalId}/decide`, payload),
  },
  mcp: {
    systems: {
      list: () => apiClient.get<{ systems: McpSystem[] }>('/mcp-systems').then(data => data.systems),
      create: (payload: { name: string, display_name: string, description: string, url: string }) =>
        apiClient.post<McpSystem>('/mcp-systems', payload),
      update: (id: string, payload: { name?: string, display_name?: string, description?: string, url?: string }) =>
        apiClient.put<McpSystem>(`/mcp-systems/${id}`, payload),
    },
    tools: {
      list: (systemId: string) => apiClient.get<{ tools: McpTool[] }>(`/mcp-systems/${systemId}/tools`).then(data => data.tools),
      discover: (systemId: string) => apiClient.post<{ status: string, tools: Record<string, unknown>[] }>(`/mcp-systems/${systemId}/discover`).then(data => data.tools),
      add: (systemId: string, payload: { name: string, description: string, input_schema?: Record<string, unknown>, output_schema?: Record<string, unknown>, is_destructive?: boolean, requires_approval?: boolean, category?: string }) => apiClient.post<McpTool>(`/mcp-systems/${systemId}/tools`, payload),
      update: (toolId: string, payload: { description?: string, is_destructive?: boolean, requires_approval?: boolean, category?: string }) => apiClient.put<McpTool>(`/mcp-systems/tools/${toolId}`, payload),
    }
  },
  agentProfiles: {
    list: () => apiClient.get<{ profiles: AgentProfile[] }>('/agent-profiles').then(data => data.profiles),
    get: (id: string) => apiClient.get<AgentProfile>(`/agent-profiles/${id}`),
    create: (payload: { name: string, description?: string, systemPrompt: string, allowedMcpSystems: string[] }) =>
      apiClient.post<AgentProfile>('/agent-profiles', payload),
    update: (id: string, payload: { name?: string, description?: string, systemPrompt?: string, allowedMcpSystems?: string[] }) =>
      apiClient.put<AgentProfile>(`/agent-profiles/${id}`, payload),
    delete: (id: string) => apiClient.delete(`/agent-profiles/${id}`),
  },
  sops: {
    list: () => apiClient.get<{ sops: SopTemplate[] }>('/sops').then(data => data.sops),
    get: (id: string) => apiClient.get<{ sop: SopTemplate }>(`/sops/${id}`).then(data => data.sop),
    create: (payload: Partial<SopTemplate>) => apiClient.post<{ sop: SopTemplate }>('/sops', payload).then(data => data.sop),
    update: (id: string, payload: Partial<SopTemplate>) => apiClient.put<{ sop: SopTemplate }>(`/sops/${id}`, payload).then(data => data.sop),
    delete: (id: string) => apiClient.delete(`/sops/${id}`),
  }
};
