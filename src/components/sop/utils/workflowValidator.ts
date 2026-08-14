import { SopStep } from '../../../types/models';
import { getStepTypeDefinition, ValidationResult } from '../config/stepTypeRegistry';

// Overall workflow validation result
export interface WorkflowValidationResult {
  isValid: boolean;
  stepResults: Map<string, StepValidationResult>;
  workflowErrors: string[];
  workflowWarnings: string[];
}

// Validation result for a single step
export interface StepValidationResult {
  stepId: string;
  validation: ValidationResult;
  variableErrors: string[];
  connectionErrors: string[];
}

// Variable reference pattern: ${inputs.xxx} or ${steps.step-id.output.xxx}
const VARIABLE_PATTERN = /\$\{([^}]+)\}/g;

// Extract all variable references from a string
export function extractVariableReferences(text: string): string[] {
  if (!text) return [];
  const matches = text.matchAll(VARIABLE_PATTERN);
  return Array.from(matches, match => match[1]);
}

// Parse a variable reference into its components
export function parseVariableReference(ref: string): { type: 'input' | 'step'; path: string[] } | null {
  const parts = ref.split('.');
  if (parts[0] === 'inputs' && parts.length >= 2) {
    return { type: 'input', path: parts.slice(1) };
  }
  if (parts[0] === 'steps' && parts.length >= 4 && parts[2] === 'output') {
    return { type: 'step', path: [parts[1], ...parts.slice(3)] };
  }
  return null;
}

// Validate variable references in a step
export function validateStepVariables(
  step: SopStep,
  availableInputs: Record<string, unknown>,
  allSteps: SopStep[]
): string[] {
  const errors: string[] = [];
  const stepMap = new Map(allSteps.map(s => [s.id, s]));

  // Get all text content from the step that might contain variable references
  const textFields: string[] = [];
  
  if (step.prompt) textFields.push(step.prompt);
  if (step.condition) textFields.push(step.condition);
  if (step.params) {
    textFields.push(JSON.stringify(step.params));
  }
  if (step.transform) {
    textFields.push(JSON.stringify(step.transform));
  }

  // Extract and validate all references
  for (const text of textFields) {
    const references = extractVariableReferences(text);
    
    for (const ref of references) {
      const parsed = parseVariableReference(ref);
      
      if (!parsed) {
        errors.push(`Invalid variable reference: \${${ref}}`);
        continue;
      }

      if (parsed.type === 'input') {
        // Check if input exists in inputs_schema
        const inputProperties = (availableInputs as Record<string, Record<string, unknown>>).properties || availableInputs;
        const inputKey = parsed.path[0];
        if (!inputProperties || !(inputKey in inputProperties)) {
          errors.push(`Input variable not defined: \${${ref}}`);
        }
      } else if (parsed.type === 'step') {
        // Check if step exists
        const targetStepId = parsed.path[0];
        const targetStep = stepMap.get(targetStepId);
        
        if (!targetStep) {
          errors.push(`Step not found: \${${ref}}`);
          continue;
        }

        // Check if the referenced field exists in output_schema (if available)
        if (targetStep.output_schema && parsed.path.length > 1) {
          const outputField = parsed.path[1];
          if (!(outputField in targetStep.output_schema)) {
            errors.push(`Output field not defined in step "${targetStepId}": \${${ref}}`);
          }
        }
      }
    }
  }

  return errors;
}

// Validate graph connectivity
export function validateGraphConnectivity(steps: SopStep[], edges: { source: string; target: string }[]): string[] {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  if (steps.length === 0) {
    return errors;
  }

  const stepIds = new Set(steps.map(s => s.id));
  const adjacencyList = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  // Initialize
  steps.forEach(step => {
    adjacencyList.set(step.id, []);
    inDegree.set(step.id, 0);
  });

  // Build graph from edges
  edges.forEach(edge => {
    if (!stepIds.has(edge.source)) {
      errors.push(`Edge source "${edge.source}" does not exist`);
      return;
    }
    if (!stepIds.has(edge.target)) {
      errors.push(`Edge target "${edge.target}" does not exist`);
      return;
    }
    
    const neighbors = adjacencyList.get(edge.source) || [];
    neighbors.push(edge.target);
    adjacencyList.set(edge.source, neighbors);
    
    inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1);
  });

  // Find start nodes (no incoming edges)
  const startNodes = steps.filter(s => (inDegree.get(s.id) || 0) === 0);
  
  if (startNodes.length === 0) {
    errors.push('No start node found - workflow has circular dependencies');
  } else if (startNodes.length > 1) {
    warnings.push(`Multiple start nodes detected: ${startNodes.map(s => s.id).join(', ')}`);
  }

  // Find end nodes (no outgoing edges)
  const endNodes = steps.filter(s => (adjacencyList.get(s.id) || []).length === 0);
  
  if (endNodes.length === 0 && steps.length > 1) {
    warnings.push('No end node found - workflow may have circular dependencies');
  }

  // Check for orphan nodes (not connected to any other node)
  const connectedNodes = new Set<string>();
  edges.forEach(edge => {
    connectedNodes.add(edge.source);
    connectedNodes.add(edge.target);
  });

  const orphanNodes = steps.filter(s => !connectedNodes.has(s.id) && steps.length > 1);
  if (orphanNodes.length > 0) {
    warnings.push(`Orphan nodes detected: ${orphanNodes.map(s => s.id).join(', ')}`);
  }

  // Detect cycles using DFS
  const visited = new Set<string>();
  const recursionStack = new Set<string>();

  const hasCycle = (nodeId: string): boolean => {
    if (recursionStack.has(nodeId)) return true;
    if (visited.has(nodeId)) return false;

    visited.add(nodeId);
    recursionStack.add(nodeId);

    const neighbors = adjacencyList.get(nodeId) || [];
    for (const neighbor of neighbors) {
      if (hasCycle(neighbor)) return true;
    }

    recursionStack.delete(nodeId);
    return false;
  };

  for (const step of steps) {
    if (!visited.has(step.id)) {
      if (hasCycle(step.id)) {
        errors.push('Circular dependency detected in workflow');
        break;
      }
    }
  }

  return [...errors, ...warnings.map(w => `Warning: ${w}`)];
}

// Validate condition step branches
export function validateConditionBranches(steps: SopStep[], edges: { source: string; target: string }[]): string[] {
  const errors: string[] = [];
  
  const conditionSteps = steps.filter(s => s.type === 'condition');
  
  for (const step of conditionSteps) {
    const outgoingEdges = edges.filter(e => e.source === step.id);
    
    if (outgoingEdges.length === 0) {
      errors.push(`Condition step "${step.id}" has no outgoing branches`);
    } else if (outgoingEdges.length !== 2) {
      errors.push(`Condition step "${step.id}" should have exactly 2 branches (true/false), has ${outgoingEdges.length}`);
    }
  }

  return errors;
}

// Main workflow validation function
export function validateWorkflow(
  steps: SopStep[],
  edges: { source: string; target: string }[],
  inputsSchema: Record<string, unknown>
): WorkflowValidationResult {
  const stepResults = new Map<string, StepValidationResult>();
  const workflowErrors: string[] = [];
  const workflowWarnings: string[] = [];

  // Validate each step individually
  for (const step of steps) {
    const definition = getStepTypeDefinition(step.type);
    const stepValidation = definition.validate(step);
    const variableErrors = validateStepVariables(step, inputsSchema, steps);
    
    stepResults.set(step.id, {
      stepId: step.id,
      validation: stepValidation,
      variableErrors,
      connectionErrors: []
    });
  }

  // Validate graph connectivity
  const connectivityErrors = validateGraphConnectivity(steps, edges);
  connectivityErrors.forEach(err => {
    if (err.startsWith('Warning:')) {
      workflowWarnings.push(err.substring(9));
    } else {
      workflowErrors.push(err);
    }
  });

  // Validate condition branches
  const branchErrors = validateConditionBranches(steps, edges);
  workflowErrors.push(...branchErrors);

  // Update step results with connection errors
  edges.forEach(edge => {
    const sourceResult = stepResults.get(edge.source);
    if (sourceResult) {
      // Check if target exists
      if (!steps.find(s => s.id === edge.target)) {
        sourceResult.connectionErrors.push(`Edge target "${edge.target}" does not exist`);
      }
    }
  });

  // Determine overall validity
  const isValid = 
    workflowErrors.length === 0 &&
    Array.from(stepResults.values()).every(
      r => r.validation.valid && r.variableErrors.length === 0 && r.connectionErrors.length === 0
    );

  return {
    isValid,
    stepResults,
    workflowErrors,
    workflowWarnings
  };
}

// Helper to get validation summary for display
export function getValidationSummary(result: WorkflowValidationResult): {
  totalSteps: number;
  validSteps: number;
  errorCount: number;
  warningCount: number;
} {
  const totalSteps = result.stepResults.size;
  const validSteps = Array.from(result.stepResults.values()).filter(
    r => r.validation.valid && r.variableErrors.length === 0 && r.connectionErrors.length === 0
  ).length;

  return {
    totalSteps,
    validSteps,
    errorCount: result.workflowErrors.length + 
      Array.from(result.stepResults.values()).reduce(
        (sum, r) => sum + r.validation.errors.length + r.variableErrors.length + r.connectionErrors.length, 
        0
      ),
    warningCount: result.workflowWarnings.length +
      Array.from(result.stepResults.values()).reduce(
        (sum, r) => sum + (r.validation.warnings?.length || 0), 
        0
      )
  };
}
