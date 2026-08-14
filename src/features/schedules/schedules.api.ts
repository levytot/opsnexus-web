import { apiClient } from '../../lib/api/client';
import { Schedule } from '../../types/schedule.types';

export const schedulesApi = {
  list: (tenantId?: string) =>
    apiClient.get<{ schedules: Schedule[] }>(`/schedules${tenantId ? `?tenantId=${tenantId}` : ''}`).then(data => data.schedules),

  get: (id: string, tenantId?: string) =>
    apiClient.get<Schedule>(`/schedules/${id}${tenantId ? `?tenantId=${tenantId}` : ''}`),

  create: (payload: Partial<Schedule>) =>
    apiClient.post<Schedule>('/schedules', payload),

  update: (id: string, payload: Partial<Schedule>) =>
    apiClient.put<Schedule>(`/schedules/${id}`, payload),

  delete: (id: string, tenantId?: string) =>
    apiClient.delete(`/schedules/${id}${tenantId ? `?tenantId=${tenantId}` : ''}`),

  pause: (id: string) =>
    apiClient.post<Schedule>(`/schedules/${id}/pause`, {}),

  resume: (id: string) =>
    apiClient.post<Schedule>(`/schedules/${id}/resume`, {}),

  trigger: (id: string) =>
    apiClient.post<{ taskId: string }>(`/schedules/${id}/trigger`, {}),
};
