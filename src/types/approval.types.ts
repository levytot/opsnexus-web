import { RiskLevel } from './task.types';

export interface Approval {
  id: string;
  tenantId: string;
  taskId: string;
  triggerNode: string;
  triggerTool?: string;
  riskLevel: RiskLevel;
  guardReason: string;
  requestedArgs?: Record<string, unknown>;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  createdAt: string;
  expiresAt?: string;
  userInput?: string;
  taskType?: string;
  decisionComment?: string;
}
