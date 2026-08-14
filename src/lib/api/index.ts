import { tasksApi } from '../../features/tasks/tasks.api';
import { approvalsApi } from '../../features/approvals/approvals.api';
import { mcpApi } from '../../features/mcp/mcp.api';
import { agentsApi } from '../../features/agents/agents.api';
import { chatApi } from '../../features/chat/chat.api';
import { sopsApi } from '../../features/sop/sop.api';
import { TaskRun } from '../../types/models';

export const api = {
  tasks: {
    ...tasksApi,
    get: (taskRunId: string) => tasksApi.get(taskRunId) as unknown as Promise<TaskRun>
  },
  sops: sopsApi,
  approvals: approvalsApi,
  mcp: mcpApi,
  agents: agentsApi,
  chats: {
    createSession: (payload: { tenantId: string, userId: string, title?: string, agentId?: string }) =>
      chatApi.create(payload),
    listSessions: (tenantId: string, userId: string) =>
      chatApi.list(tenantId, userId),
    getMessages: (sessionId: string, tenantId: string) =>
      chatApi.getMessages(sessionId, tenantId),
    addMessage: (sessionId: string, payload: { tenantId: string, role: 'user' | 'assistant' | 'system', content: string, contentType?: 'text' | 'markdown' | 'tool_result', taskId?: string, parentMessageId?: string, metadata?: Record<string, unknown> }) =>
      chatApi.addMessage(sessionId, {
        tenantId: payload.tenantId,
        role: payload.role as 'user' | 'assistant' | 'system' | 'tool',
        content: payload.content,
        contentType: payload.contentType,
        taskId: payload.taskId,
        parentMessageId: payload.parentMessageId,
        metadata: payload.metadata,
      }),
  }
};
