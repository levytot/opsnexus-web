export type SSEEventType =
  | 'task.created'
  | 'task.classified'        // { mode, confidence, sopId }
  | 'step.started'           // { stepId, system, tool }
  | 'step.completed'         // { stepId, result, durationMs }
  | 'step.failed'            // { stepId, error }
  | 'thought'                // { iteration, content }
  | 'tool_call.started'      // { tool, args }
  | 'tool_call.completed'    // { tool, result, durationMs }
  | 'approval.requested'     // { approvalId, tool, riskLevel, reason, args }
  | 'approval.resolved'      // { approvalId, decision }
  | 'task.completed'         // { output, totalDuration }
  | 'task.failed'            // { error }
  | 'task.timeout'
  | 'stream.end'
  | 'error';

export interface SSEEvent<T = unknown> {
  event: SSEEventType;
  data: T;
  taskId: string;
  timestamp: string;
}
