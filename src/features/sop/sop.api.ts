import { apiClient } from '../../lib/api/client';
import { SopTemplate } from '../../types/models';

export const sopsApi = {
  list: () => apiClient.get<{ sops: SopTemplate[] }>('/sops').then(data => data.sops),
  get: (id: string) => apiClient.get<{ sop: SopTemplate }>(`/sops/${id}`).then(data => data.sop),
  create: (payload: Partial<SopTemplate>) => apiClient.post<{ sop: SopTemplate }>('/sops', payload).then(data => data.sop),
  update: (id: string, payload: Partial<SopTemplate>) => apiClient.put<{ sop: SopTemplate }>(`/sops/${id}`, payload).then(data => data.sop),
  delete: (id: string) => apiClient.delete(`/sops/${id}`),
};
