import { SopStep, SopStepType } from '../../../types/models';

// Configuration field types for step editor forms
export interface ConfigField {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'multiselect' | 'json' | 'boolean' | 'variable-ref';
  required: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  helpText?: string;
  dependsOn?: { field: string; value: unknown };
}

// Validation result for a step
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings?: string[];
}

// Definition of a step type in the registry
export interface StepTypeDefinition {
  type: SopStepType;
  label: string;
  description: string;
  icon: string;
  color: string;
  configSchema: ConfigField[];
  defaultValues: Partial<SopStep>;
  validate: (step: SopStep) => ValidationResult;
}

// Step type registry - defines all available step types and their configurations
export const stepTypeRegistry: Record<SopStepType, StepTypeDefinition> = {
  mcp_action: {
    type: 'mcp_action',
    label: 'MCP Action',
    description: 'Call an action from an MCP system (e.g., Jira, Kubernetes)',
    icon: 'Plug',
    color: 'blue',
    configSchema: [
      {
        name: 'system',
        label: 'MCP System',
        type: 'select',
        required: true,
        options: [], // Populated dynamically from API
        placeholder: 'Select a system...',
        helpText: 'The MCP system to call the action from.'
      },
      {
        name: 'action',
        label: 'Action',
        type: 'select',
        required: true,
        options: [], // Populated based on selected system
        placeholder: 'Select an action...',
        helpText: 'The specific action to invoke on the selected system.'
      },
      {
        name: 'params',
        label: 'Parameters',
        type: 'json',
        required: false,
        placeholder: '{\n  "key": "${inputs.xxx}"\n}',
        helpText: 'JSON object with parameter values. Use ${inputs.xxx} or ${steps.step-id.output.xxx} for variable references.'
      }
    ],
    defaultValues: {
      type: 'mcp_action',
      system: '',
      action: '',
      params: {}
    },
    validate: (step: SopStep): ValidationResult => {
      const errors: string[] = [];
      if (!step.system) errors.push('MCP System is required');
      if (!step.action) errors.push('Action is required');
      return { valid: errors.length === 0, errors };
    }
  },

  llm_action: {
    type: 'llm_action',
    label: 'LLM Action',
    description: 'Use LLM to process data, analyze content, or make decisions',
    icon: 'Brain',
    color: 'purple',
    configSchema: [
      {
        name: 'prompt',
        label: 'Prompt',
        type: 'textarea',
        required: true,
        placeholder: 'Analyze the following data...\n\nData: ${steps.step-1.output.content}',
        helpText: 'The prompt to send to the LLM. Use ${inputs.xxx} or ${steps.step-id.output.xxx} to reference variables.'
      },
      {
        name: 'output_schema',
        label: 'Output Schema',
        type: 'json',
        required: false,
        placeholder: '{\n  "severity": "string",\n  "team": "string"\n}',
        helpText: 'Define expected output fields and their types. This helps validate LLM output.'
      }
    ],
    defaultValues: {
      type: 'llm_action',
      prompt: '',
      output_schema: {}
    },
    validate: (step: SopStep): ValidationResult => {
      const errors: string[] = [];
      if (!step.prompt) errors.push('Prompt is required');
      return { valid: errors.length === 0, errors };
    }
  },

  approval_gate: {
    type: 'approval_gate',
    label: 'Approval Gate',
    description: 'Pause execution and require human approval before continuing',
    icon: 'ShieldCheck',
    color: 'amber',
    configSchema: [
      {
        name: 'requires_approval',
        label: 'Require Approval',
        type: 'boolean',
        required: true,
        helpText: 'When enabled, execution will pause and wait for human approval.'
      }
    ],
    defaultValues: {
      type: 'approval_gate',
      requires_approval: true
    },
    validate: (): ValidationResult => {
      return { valid: true, errors: [] };
    }
  },

  condition: {
    type: 'condition',
    label: 'Condition',
    description: 'Branch workflow based on a condition expression',
    icon: 'GitBranch',
    color: 'green',
    configSchema: [
      {
        name: 'condition',
        label: 'Condition Expression',
        type: 'text',
        required: true,
        placeholder: '${steps.step-1.output.status} === "unhealthy"',
        helpText: 'JavaScript expression that evaluates to true/false. Use ${steps.step-id.output.xxx} for references.'
      },
      {
        name: 'next_steps',
        label: 'Branch Targets',
        type: 'multiselect',
        required: true,
        options: [], // Populated from available steps
        helpText: 'Select exactly 2 targets: first for true condition, second for false.'
      }
    ],
    defaultValues: {
      type: 'condition',
      condition: '',
      next_steps: []
    },
    validate: (step: SopStep): ValidationResult => {
      const errors: string[] = [];
      const warnings: string[] = [];
      if (!step.condition) errors.push('Condition expression is required');
      if (!step.next_steps || step.next_steps.length === 0) {
        errors.push('At least one branch target is required');
      } else if (step.next_steps.length !== 2) {
        warnings.push('Condition should have exactly 2 branch targets (true/false)');
      }
      return { valid: errors.length === 0, errors, warnings };
    }
  },

  transform: {
    type: 'transform',
    label: 'Transform',
    description: 'Transform and map data between steps',
    icon: 'Shuffle',
    color: 'cyan',
    configSchema: [
      {
        name: 'transform',
        label: 'Field Mappings',
        type: 'json',
        required: true,
        placeholder: '{\n  "outputField": "${steps.step-1.output.sourceField}"\n}',
        helpText: 'JSON object mapping source fields to target fields. Use variable references for dynamic values.'
      }
    ],
    defaultValues: {
      type: 'transform',
      transform: {}
    },
    validate: (step: SopStep): ValidationResult => {
      const errors: string[] = [];
      if (!step.transform || Object.keys(step.transform).length === 0) {
        errors.push('At least one field mapping is required');
      }
      return { valid: errors.length === 0, errors };
    }
  }
};

// Helper function to get step type definition
export function getStepTypeDefinition(type: SopStepType): StepTypeDefinition {
  return stepTypeRegistry[type];
}

// Helper function to create a new step with default values
export function createNewStep(type: SopStepType, id?: string): SopStep {
  const definition = getStepTypeDefinition(type);
  return {
    ...definition.defaultValues,
    id: id || `step-${Date.now()}`,
    name: `${definition.label} Step`,
    type
  } as SopStep;
}

// Helper function to get all step type options for dropdowns
export function getStepTypeOptions(): { value: SopStepType; label: string; description: string; icon: string }[] {
  return Object.values(stepTypeRegistry).map(def => ({
    value: def.type,
    label: def.label,
    description: def.description,
    icon: def.icon
  }));
}
