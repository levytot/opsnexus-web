import { apiClient } from '../../lib/api/client';
import { McpSystem, McpTool } from '../../types/models';

export const mcpApi = {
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
    add: (systemId: string, payload: { name: string, description: string, input_schema?: Record<string, unknown>, output_schema?: Record<string, unknown>, isDestructive?: boolean, requiresApproval?: boolean, category?: string }) => apiClient.post<McpTool>(`/mcp-systems/${systemId}/tools`, payload),
    update: (toolId: string, payload: { description?: string, isDestructive?: boolean, requiresApproval?: boolean, category?: string }) => apiClient.put<McpTool>(`/mcp-systems/tools/${toolId}`, payload),
  }
};
