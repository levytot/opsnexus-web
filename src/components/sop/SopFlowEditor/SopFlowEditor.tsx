import React, { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Connection,
  Edge,
  Node,
  NodeTypes,
  ReactFlowProvider,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Eye, EyeOff, Plus } from 'lucide-react';
import { SopStep, SopStepType } from '../../../types/models';
import { createNewStep } from '../config/stepTypeRegistry';
import { validateWorkflow, WorkflowValidationResult } from '../utils/workflowValidator';
import { StepNode, StepNodeData } from './StepNode';
import { StepConfigPanel } from './StepConfigPanel';
import { StepLibrary } from './StepLibrary';
import { ValidationPanel } from './ValidationPanel';

// Define custom node types (React Flow v12 requires component type matching)
const nodeTypes = {
  stepNode: StepNode as never,
} as NodeTypes;

interface SopFlowEditorProps {
  initialSteps: SopStep[];
  inputsSchema: Record<string, unknown>;
  mcpSystems: { id: string; name: string; displayName: string }[];
  mcpTools: Map<string, {
    name: string;
    description: string;
    inputSchema?: Record<string, unknown>;
    outputSchema?: Record<string, unknown>;
  }[]>;
  onChange: (steps: SopStep[]) => void;
}

// Normalize step data to handle different field name formats
function normalizeStep(step: Record<string, unknown>): SopStep {
  return {
    id: (step.id || step.step_id || `step-${Math.random().toString(36).substr(2, 9)}`) as string,
    name: (step.name || step.step_name || 'Unnamed Step') as string,
    type: (step.type || step.step_type || 'mcp_action') as SopStep['type'],
    system: step.system as string | undefined,
    action: step.action as string | undefined,
    params: step.params as Record<string, unknown> | undefined,
    prompt: step.prompt as string | undefined,
    output_schema: step.output_schema as Record<string, string> | undefined,
    condition: step.condition as string | undefined,
    transform: step.transform as Record<string, string> | undefined,
    requires_approval: step.requires_approval as boolean | undefined,
    next_steps: (step.next_steps || []) as string[],
  };
}

function getStepsSignature(steps: SopStep[]): string {
  return JSON.stringify(
    steps.map(step => ({
      id: step.id,
      name: step.name,
      type: step.type,
      system: step.system || '',
      action: step.action || '',
      params: step.params || {},
      prompt: step.prompt || '',
      output_schema: step.output_schema || {},
      condition: step.condition || '',
      transform: step.transform || {},
      requires_approval: Boolean(step.requires_approval),
      next_steps: step.next_steps || [],
    }))
  );
}

// Build React Flow nodes and edges from steps
function buildNodesAndEdges(
  steps: SopStep[],
  validation: WorkflowValidationResult,
  selectedStepId: string | null,
  setSelectedStepId: (id: string | null) => void,
  setShowConfigPanel: (show: boolean) => void,
  handleDeleteStep: (stepId: string) => void
): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  const levels = new Map<string, number>();

  const hasConnections = steps.some(step => step.next_steps && step.next_steps.length > 0);

  // Calculate levels using BFS from start nodes
  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();

  steps.forEach(step => {
    inDegree.set(step.id, 0);
    adjacency.set(step.id, []);
  });

  steps.forEach(step => {
    if (step.next_steps) {
      step.next_steps.forEach(nextId => {
        adjacency.get(step.id)?.push(nextId);
        inDegree.set(nextId, (inDegree.get(nextId) || 0) + 1);
      });
    }
  });

  const startNodes = steps.filter(s => (inDegree.get(s.id) || 0) === 0);
  if (startNodes.length === 0 && steps.length > 0) {
    startNodes.push(steps[0]);
  }

  const queue = startNodes.map(s => ({ id: s.id, level: 0 }));
  const visited = new Set<string>();

  while (queue.length > 0) {
    const { id, level } = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    levels.set(id, Math.max(levels.get(id) || 0, level));

    const neighbors = adjacency.get(id) || [];
    neighbors.forEach(nextId => {
      if (!visited.has(nextId)) {
        queue.push({ id: nextId, level: level + 1 });
      }
    });
  }

  if (!hasConnections && steps.length > 0) {
    steps.forEach((step, index) => {
      levels.set(step.id, index);
    });
  }

  const stepsByLevel = new Map<number, SopStep[]>();
  steps.forEach(step => {
    const level = levels.get(step.id) || 0;
    if (!stepsByLevel.has(level)) {
      stepsByLevel.set(level, []);
    }
    stepsByLevel.get(level)!.push(step);
  });

  steps.forEach(step => {
    const level = levels.get(step.id) || 0;
    const stepsInLevel = stepsByLevel.get(level) || [];
    const indexInLevel = stepsInLevel.indexOf(step);

    const stepValidation = validation.stepResults.get(step.id);

    const nodeData: StepNodeData = {
      step,
      validation: stepValidation?.validation || { valid: true, errors: [] },
      isSelected: step.id === selectedStepId,
      onEdit: () => {
        setSelectedStepId(step.id);
        setShowConfigPanel(true);
      },
      onDelete: () => handleDeleteStep(step.id),
    };

    nodes.push({
      id: step.id,
      type: 'stepNode',
      position: {
        x: 40 + indexInLevel * 300,
        y: 40 + level * 170,
      },
      data: nodeData,
    });

    if (step.next_steps) {
      step.next_steps.forEach((nextStepId, idx) => {
        edges.push({
          id: `e-${step.id}-${nextStepId}-${idx}`,
          source: step.id,
          target: nextStepId,
          animated: step.type === 'condition',
          label: step.type === 'condition' ? (idx === 0 ? 'True' : 'False') : undefined,
        });
      });
    }
  });

  return { nodes, edges };
}

interface WorkflowPreviewProps {
  steps: SopStep[];
  validation: WorkflowValidationResult;
  selectedStepId: string | null;
  setSelectedStepId: (id: string | null) => void;
  setShowConfigPanel: (show: boolean) => void;
  handleDeleteStep: (stepId: string) => void;
  onConnect: (params: Connection) => void;
  onNodeClick: (_: React.MouseEvent, node: Node) => void;
  onPaneClick: () => void;
}

function WorkflowPreview({
  steps,
  validation,
  selectedStepId,
  setSelectedStepId,
  setShowConfigPanel,
  handleDeleteStep,
  onConnect,
  onNodeClick,
  onPaneClick,
}: WorkflowPreviewProps) {
  const { nodes, edges } = useMemo(
    () =>
      buildNodesAndEdges(
        steps,
        validation,
        selectedStepId,
        setSelectedStepId,
        setShowConfigPanel,
        handleDeleteStep
      ),
    [steps, validation, selectedStepId, setSelectedStepId, setShowConfigPanel, handleDeleteStep]
  );

  useEffect(() => {
    console.info('[SopFlowEditor][Preview] render', {
      steps: steps.length,
      nodes: nodes.map(node => ({ id: node.id, position: node.position })),
      edges: edges.map(edge => ({ id: edge.id, source: edge.source, target: edge.target })),
    });
  }, [steps.length, nodes, edges]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onConnect={onConnect}
      onNodeClick={onNodeClick}
      onPaneClick={onPaneClick}
      nodeTypes={nodeTypes}
      nodesDraggable={false}
      nodesConnectable
      elementsSelectable
      defaultViewport={{ x: 0, y: 0, zoom: 1 }}
      minZoom={0.25}
      maxZoom={1.5}
      className="bg-slate-50"
      defaultEdgeOptions={{
        animated: false,
        style: { strokeWidth: 2, stroke: '#64748b' },
      }}
    >
      <Controls className="!bg-white !border-slate-200 !shadow-sm" />
      <MiniMap
        className="!bg-white !border-slate-200"
        nodeColor={() => '#6366f1'}
        maskColor="rgba(148, 163, 184, 0.1)"
      />
      <Background gap={16} size={1} color="#e2e8f0" />
    </ReactFlow>
  );
}

// Inner component
function SopFlowEditorInner({
  initialSteps,
  inputsSchema,
  mcpSystems,
  mcpTools,
  onChange,
}: SopFlowEditorProps) {

  // State for steps (source of truth)
  const [steps, setSteps] = useState<SopStep[]>(() =>
    initialSteps.map(step => normalizeStep(step as unknown as Record<string, unknown>))
  );

  // Track the last logical initialSteps snapshot. Parent form state can recreate
  // the steps array after this editor calls onChange; avoid resetting local UI
  // state when the incoming steps are logically the same.
  const lastInitialStepsSignatureRef = useRef(getStepsSignature(steps));

  // Sync steps only when initialSteps changes from an external source (for
  // example switching SOPs or applying JSON editor changes), not when the parent
  // echoes back the same logical steps after an edit inside this component.
  useEffect(() => {
    const normalizedInitialSteps = initialSteps.map(step => normalizeStep(step as unknown as Record<string, unknown>));
    const nextSignature = getStepsSignature(normalizedInitialSteps);

    if (nextSignature !== lastInitialStepsSignatureRef.current) {
      lastInitialStepsSignatureRef.current = nextSignature;
      setSteps(normalizedInitialSteps);
    }
  }, [initialSteps]);

  // UI state
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [showConfigPanel, setShowConfigPanel] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // Validation state
  const [validation, setValidation] = useState<WorkflowValidationResult>({
    isValid: true,
    stepResults: new Map(),
    workflowErrors: [],
    workflowWarnings: [],
  });

  // Run validation whenever steps change
  useEffect(() => {
    const edgeList = steps.flatMap(step =>
      (step.next_steps || []).map(target => ({ source: step.id, target }))
    );
    const result = validateWorkflow(steps, edgeList, inputsSchema);
    setValidation(result);
  }, [steps, inputsSchema]);

  // Notify parent of step changes
  const prevStepsRef = useRef<SopStep[]>(steps);
  useEffect(() => {
    if (prevStepsRef.current === steps) return;
    prevStepsRef.current = steps;
    lastInitialStepsSignatureRef.current = getStepsSignature(steps);
    onChange(steps);
  }, [steps, onChange]);

  // Handle adding a new step
  const handleAddStep = useCallback((type: SopStepType) => {
    const newStep = createNewStep(type);
    setSteps(prev => [...prev, newStep]);
    setSelectedStepId(newStep.id);
    setShowConfigPanel(true);
  }, []);

  // Handle deleting a step
  const handleDeleteStep = useCallback((stepId: string) => {
    setSteps(prev => {
      const filtered = prev.filter(s => s.id !== stepId);
      return filtered.map(s => ({
        ...s,
        next_steps: s.next_steps?.filter(id => id !== stepId) || [],
      }));
    });

    setSelectedStepId(prev => (prev === stepId ? null : prev));
    setShowConfigPanel(prev => (prev ? false : prev));
  }, []);

  // Handle updating a step
  const handleUpdateStep = useCallback((updatedStep: SopStep) => {
    setSteps(prev => prev.map(s => (s.id === updatedStep.id ? updatedStep : s)));
  }, []);

  // Handle connecting nodes (drag from source to target)
  const onConnect = useCallback(
    (params: Connection) => {
      if (!params.source || !params.target) return;

      setSteps(prev =>
        prev.map(step => {
          if (step.id === params.source) {
            const nextSteps = step.next_steps || [];
            if (!nextSteps.includes(params.target)) {
              return { ...step, next_steps: [...nextSteps, params.target] };
            }
          }
          return step;
        })
      );

    },
    []
  );

  // Handle node click
  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedStepId(node.id);
    setShowConfigPanel(true);
  }, []);

  // Handle pane click (deselect)
  const onPaneClick = useCallback(() => {
    setSelectedStepId(null);
    setShowConfigPanel(false);
  }, []);

  // Get the selected step for the config panel
  const selectedStep = useMemo(
    () => steps.find(s => s.id === selectedStepId) || null,
    [steps, selectedStepId]
  );

  // Handle step click from validation panel
  const handleValidationStepClick = useCallback(
    (stepId: string) => {
      setSelectedStepId(stepId);
      setShowConfigPanel(true);

      // Focus the node
      setShowPreview(true);
    },
    []
  );

  const togglePreview = useCallback(() => {
    setShowPreview(prev => !prev);
  }, []);

  return (
    <div className="flex h-full min-h-[500px] border border-slate-200 rounded-lg overflow-hidden bg-white">
      {/* Step Library - Left Panel */}
      <StepLibrary onAddStep={handleAddStep} />

      {/* Main Canvas / Preview Area */}
      <div className="flex-1 relative flex flex-col" style={{ minWidth: 0 }}>
        {/* Toolbar */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-700">
              {showPreview ? 'Workflow Preview' : 'Step List'}
            </span>
            <span className="text-xs text-slate-500">
              ({steps.length} {steps.length === 1 ? 'step' : 'steps'})
            </span>
          </div>
          <button
            type="button"
            onClick={togglePreview}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              showPreview
                ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'
                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showPreview ? 'Hide Preview' : 'Preview Workflow'}
          </button>
        </div>

        {/* Canvas */}
        <div className="flex-1 relative bg-slate-50">
          {showPreview ? (
            <WorkflowPreview
              steps={steps}
              validation={validation}
              selectedStepId={selectedStepId}
              setSelectedStepId={setSelectedStepId}
              setShowConfigPanel={setShowConfigPanel}
              handleDeleteStep={handleDeleteStep}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onPaneClick={onPaneClick}
            />
          ) : (
            <div className="h-full overflow-y-auto p-4">
              {steps.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-4">
                  <div className="p-4 bg-slate-100 rounded-full">
                    <Plus className="w-8 h-8 text-slate-400" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">No steps yet</p>
                    <p className="text-xs mt-1">Add steps from the library, then preview the workflow.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {steps.map((step, index) => (
                    <div
                      key={step.id}
                      onClick={() => {
                        setSelectedStepId(step.id);
                        setShowConfigPanel(true);
                      }}
                      className={`p-3 rounded-lg border border-slate-200 bg-white hover:border-indigo-300 hover:shadow-sm cursor-pointer transition-all ${
                        selectedStepId === step.id ? 'ring-2 ring-indigo-500 border-indigo-300' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-slate-100 rounded-full text-xs font-medium text-slate-600">
                          {index + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">
                            {step.name || 'Unnamed Step'}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {step.type} • {step.next_steps?.length || 0} connection
                            {(step.next_steps?.length || 0) !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Validation Panel - Bottom */}
        <div className="border-t border-slate-200 p-4 bg-white">
          <ValidationPanel validation={validation} onStepClick={handleValidationStepClick} />
        </div>
      </div>

      {/* Config Panel - Right Panel (conditional) */}
      {showConfigPanel && selectedStep && (
        <StepConfigPanel
          step={selectedStep}
          availableSteps={steps}
          mcpSystems={mcpSystems}
          mcpTools={mcpTools}
          onChange={handleUpdateStep}
          onClose={() => {
            setShowConfigPanel(false);
            setSelectedStepId(null);
          }}
          onDelete={() => handleDeleteStep(selectedStep.id)}
        />
      )}
    </div>
  );
}

// Wrapper component with ReactFlowProvider
export function SopFlowEditor(props: SopFlowEditorProps) {
  return (
    <ReactFlowProvider>
      <SopFlowEditorInner {...props} />
    </ReactFlowProvider>
  );
}
