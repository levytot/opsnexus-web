import { Task } from './task.types';

export type ScheduleStatus = 'active' | 'paused' | 'completed';

export interface Schedule {
  id: string;
  tenantId: string;
  name: string;
  definitionId: string;
  task?: Task;
  cronExpression: string;
  params: Record<string, unknown>;
  status: ScheduleStatus;
  lastRunAt: string | null;
  nextRunAt: string | null;
  failurePolicy: 'retry' | 'skip' | 'alert';
  maxRetries: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
