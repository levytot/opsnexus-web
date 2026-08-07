export interface TraceEntry {
  iteration: number;
  mode: "deterministic" | "autonomous";
  thought?: string;
  toolCalled?: string;
  toolArgs?: Record<string, unknown>;
  toolResult?: string;
  timestamp: number;
}

export interface Task {
  id: string;
  tenant_id: string;
  session_id?: string;
  sessionId?: string;
  parent_task_id?: string;
  created_by?: string;
  user_input: string;
  goal?: string;
  intent_summary?: string;
  execution_mode: 'pending' | 'deterministic' | 'autonomous' | 'clarify';
  classifier_confidence?: number;
  matched_sop_id?: string;
  status: 'pending' | 'running' | 'suspended' | 'completed' | 'failed' | 'cancelled' | 'timeout';
  taskType?: string;
  total_steps: number;
  completed_steps: number;
  failed_steps: number;
  iteration_count: number;
  error_count: number;
  created_at: string;
  createdAt?: string;
  updated_at: string;
  contextSnapshot?: {
    executionTrace?: Array<{
      iteration: number;
      mode: 'deterministic' | 'autonomous';
      thought?: string;
      toolCalled?: string;
      toolArgs?: Record<string, unknown>;
      toolResult?: string;
      timestamp: number;
    }>;
    [key: string]: unknown;
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  result?: any;
}

export interface TaskEvent {
  id: string;
  tenantId: string;
  taskId: string;
  eventType: string;
  payload: Record<string, unknown>;
  emittedBy?: string;
  createdAt: string;
}

export interface Approval {
  id: string;
  tenant_id: string;
  task_id: string;
  trigger_node: string;
  trigger_tool?: string;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  guard_reason: string;
  requested_args?: Record<string, unknown>;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  created_at: string;
  expires_at?: string;
  user_input?: string;
  task_type?: string;
}

export interface SopTemplate {
  id: string;
  template_id: string;
  name: string;
  description: string;
  version: string;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  trigger_patterns: string[];
  inputs_schema?: Record<string, unknown>;
  steps?: Record<string, unknown>[];
  guard_overrides?: Record<string, unknown>;
  status: 'active' | 'disabled' | 'deprecated';
  usage_count: number;
  created_at: string;
  updated_at: string;
}

export interface McpSystem {
  id: string;
  name: string;
  displayName: string;
  description: string;
  url: string;
  status: 'active' | 'inactive' | 'unhealthy';
  lastHeartbeatAt?: string;
}

export interface McpTool {
  id: string;
  system_id: string;
  name: string;
  description: string;
  input_schema?: Record<string, unknown>;
  output_schema?: Record<string, unknown>;
  is_destructive: boolean;
  requires_approval: boolean;
  category?: string;
}

export interface AgentProfile {
  id: string;
  name: string;
  description: string | null;
  systemPrompt: string;
  allowedMcpSystems: string[];
  created_at: string;
  updated_at: string;
}
