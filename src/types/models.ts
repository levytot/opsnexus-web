export interface TraceEntry {
  iteration: number;
  mode: "deterministic" | "autonomous";
  thought?: string;
  toolCalled?: string;
  toolArgs?: Record<string, unknown>;
  toolResult?: string;
  timestamp: number;
}

export interface TaskRun {
  id: string;
  tenant_id: string;
  session_id?: string;
  parentRunId?: string;
  created_by?: string;
  user_input: string;
  goal?: string;
  intent_summary?: string;
  execution_mode: 'pending' | 'deterministic' | 'autonomous' | 'clarify';
  classifier_confidence?: number;
  matched_sop_id?: string;
  sopTemplateId?: string;
  taskId?: string;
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
  events?: TaskEvent[];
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
  tenantId?: string;
  task_id: string;
  taskId?: string;
  trigger_node: string;
  triggerNode?: string;
  trigger_tool?: string;
  triggerTool?: string;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  guard_reason: string;
  guardReason?: string;
  requested_args?: Record<string, unknown>;
  requestedArgs?: Record<string, unknown>;
  requestArgs?: Record<string, unknown>;
  request_args?: Record<string, unknown>;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  created_at: string;
  createdAt?: string;
  expires_at?: string;
  expiresAt?: string;
  user_input?: string;
  task_type?: string;
  taskType?: string;
  reason?: string;
}

// SOP Step Types
export type SopStepType = 'mcp_action' | 'llm_action' | 'approval_gate' | 'condition' | 'transform';

// SOP Step Interface - represents a single step in a workflow
export interface SopStep {
  id: string;                    // Unique identifier (e.g., "step-1")
  name: string;                  // Display name
  type: SopStepType;             // Step type
  
  // For mcp_action
  system?: string;               // MCP system name (e.g., "jira-system")
  action?: string;               // Action to call (e.g., "get_issue")
  params?: Record<string, unknown>;  // Parameters with variable references
  
  // For llm_action
  prompt?: string;               // Prompt template with variable references
  output_schema?: Record<string, string>; // Expected output structure
  
  // For condition
  condition?: string;            // Expression to evaluate
  
  // For transform
  transform?: Record<string, string>; // Field mappings
  
  // Common
  requires_approval?: boolean;   // Approval gate flag
  next_steps?: string[];         // Next step IDs for branching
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
  steps?: SopStep[];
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
  inputSchema?: Record<string, unknown>;
  input_schema?: Record<string, unknown>;
  outputSchema?: Record<string, unknown>;
  output_schema?: Record<string, unknown>;
  isDestructive: boolean;
  requiresApproval: boolean;
  category?: string;
}

export interface Agent {
  id: string;
  tenantId: string;
  name: string;
  slug?: string;
  description: string | null;
  avatarUrl?: string;
  systemPrompt: string;
  personality?: Record<string, unknown>;
  allowedMcpSystems: string[];
  maxToolCalls: number;
  maxIterations: number;
  modelProvider?: string;
  modelName?: string;
  modelConfig?: Record<string, unknown>;
  status: 'active' | 'disabled' | 'archived';
  createdAt: string;
  updatedAt: string;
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

export interface Task {
  id: string;
  tenantId: string;
  createdBy?: string;
  name: string;
  description?: string;
  objective: string;
  executionMode: 'pending' | 'deterministic' | 'autonomous';
  sopTemplateId?: string;
  agentId?: string;
  defaultInputs: Record<string, unknown>;
  timeoutSeconds: number;
  maxRetries: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'active' | 'disabled' | 'archived';
  runCount: number;
  lastRunAt?: string;
  lastTaskId?: string;
  createdAt: string;
  updatedAt: string;
}

export type TaskDefinition = Task;

export interface Chat {
  id: string;
  tenantId: string;
  userId: string;
  title?: string;
  agentId?: string;
  messageCount: number;
  lastMessageAt?: string;
  status: 'active' | 'archived' | 'deleted';
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  tenantId: string;
  seq: number;
  role: 'user' | 'assistant' | 'system';
  content: string;
  contentType: 'text' | 'markdown' | 'tool_result';
  taskId?: string;
  parentMessageId?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

