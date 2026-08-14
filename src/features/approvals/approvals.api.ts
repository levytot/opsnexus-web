import { apiClient } from '../../lib/api/client';
import { Approval } from '../../types/models';

export const approvalsApi = {
  list: () => apiClient.get<{ approvals: Approval[] }>('/approvals').then(data => data.approvals),
  decide: (approvalId: string, payload: { tenantId: string, approved: boolean, reason?: string }) =>
    apiClient.post(`/approvals/${approvalId}/decide`, payload),
};
