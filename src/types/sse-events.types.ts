export type SSEEventType =
  | 'task.created'
  | 'definition.matched'       // { definitionId, name, version, confidence }
  | 'definition.not_found'     // { query, suggestions: string[] }
  | 'message.created'          // { messageId, role, chatId }
  | 'step.started'
  | 'step.completed'
  | 'step.failed'
  | 'thought'
  | 'tool_call.started'
  | 'tool_call.completed'
  | 'approval.requested'
  | 'approval.resolved'
  | 'task.completed'
  | 'task.failed'
  | 'task.timeout'
  | 'schedule.triggered'       // { scheduleId, taskId }
  | 'stream.end'
  | 'error';

export interface SSEEvent<T = unknown> {
  event: SSEEventType;
  data: T;
  taskId?: string;
  chatId?: string;
  timestamp: string;
}
