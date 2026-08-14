import { apiClient } from '../../lib/api/client';
import { TaskEvent, TaskRun, Task } from '../../types/models';

export const tasksApi = {
  // Task Runs (execution history)
  list: (tenantId?: string) =>
    apiClient.get<{ runs: TaskRun[] }>(`/task-runs${tenantId ? `?tenantId=${tenantId}` : ''}`).then(data => data.runs),
  
  get: (taskRunId: string) =>
    apiClient.get<TaskRun>(`/task-runs/${taskRunId}`),
  
  submit: (goal?: string, payload?: {
    tenantId?: string,
    parentRunId?: string,
    agentId?: string,
    agentProfileId?: string,
    taskId?: string,
    origin?: string,
    sessionId?: string,
    taskType?: string
  }) => {
    const cleanPayload = { ...payload };
    if (cleanPayload.agentProfileId && !cleanPayload.agentId) {
      cleanPayload.agentId = cleanPayload.agentProfileId;
    }
    delete cleanPayload.agentProfileId;
    delete cleanPayload.sessionId;
    delete cleanPayload.taskType;
    
    const body: Record<string, unknown> = { ...cleanPayload };
    if (goal) {
      body.goal = goal;
    }
    return apiClient.post<{ taskRunId: string, status: string }>('/task-runs', body)
      .then(res => ({
        ...res,
        taskId: res.taskRunId
      }));
  },
  
  resume: (taskRunId: string, payload: { tenantId: string, approved: boolean, reason?: string }) =>
    apiClient.post(`/task-runs/${taskRunId}/resume`, payload),
  
  events: (taskRunId: string) =>
    apiClient.get<{ events: TaskEvent[] }>(`/tasks/${taskRunId}/events`).then(data => data.events),

  // Tasks (SOP/declarative blueprints called "tasks" in backend)
  listTasks: (tenantId?: string) =>
    apiClient.get<{ tasks: Task[] }>(`/tasks${tenantId ? `?tenantId=${tenantId}` : ''}`).then(data => data.tasks),

  getTask: (id: string) =>
    apiClient.get<Task>(`/tasks/${id}`),

  createTask: (payload: Partial<Task>) =>
    apiClient.post<Task>('/tasks', payload),

  updateTask: (id: string, payload: Partial<Task>) =>
    apiClient.put<Task>(`/tasks/${id}`, payload),
};
