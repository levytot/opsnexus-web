import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Plug, Brain, ShieldCheck, GitBranch, Shuffle, AlertCircle, CheckCircle2 } from 'lucide-react';
import { SopStep, SopStepType } from '../../../types/models';
import { getStepTypeDefinition, ValidationResult } from '../config/stepTypeRegistry';

// Icon mapping for step types
const stepIcons: Record<SopStepType, React.ComponentType<{ className?: string }>> = {
  mcp_action: Plug,
  llm_action: Brain,
  approval_gate: ShieldCheck,
  condition: GitBranch,
  transform: Shuffle
};

// Color mapping for step types
const stepColors: Record<SopStepType, { bg: string; border: string; text: string; badge: string }> = {
  mcp_action: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-700',
    badge: 'bg-blue-100 text-blue-800'
  },
  llm_action: {
    bg: 'bg-purple-50',
    border: 'border-purple-200',
    text: 'text-purple-700',
    badge: 'bg-purple-100 text-purple-800'
  },
  approval_gate: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-700',
    badge: 'bg-amber-100 text-amber-800'
  },
  condition: {
    bg: 'bg-green-50',
    border: 'border-green-200',
    text: 'text-green-700',
    badge: 'bg-green-100 text-green-800'
  },
  transform: {
    bg: 'bg-cyan-50',
    border: 'border-cyan-200',
    text: 'text-cyan-700',
    badge: 'bg-cyan-100 text-cyan-800'
  }
};

export interface StepNodeData {
  step: SopStep;
  validation: ValidationResult;
  isSelected: boolean;
  onEdit: () => void;
  onDelete: () => void;
  [key: string]: unknown;
}

export type StepNodeType = NodeProps & {
  data: StepNodeData;
};

function StepNodeComponent({ data }: StepNodeType) {
  const { step, validation, isSelected, onEdit, onDelete } = data;
  const definition = getStepTypeDefinition(step.type);
  const Icon = stepIcons[step.type];
  const colors = stepColors[step.type];

  // Get summary based on step type
  const getSummary = (): string => {
    switch (step.type) {
      case 'mcp_action':
        return `${step.system || 'No system'} → ${step.action || 'No action'}`;
      case 'llm_action':
        return step.prompt ? step.prompt.substring(0, 50) + '...' : 'No prompt';
      case 'approval_gate':
        return 'Requires human approval';
      case 'condition':
        return step.condition || 'No condition';
      case 'transform':
        return `${Object.keys(step.transform || {}).length} field mappings`;
      default:
        return '';
    }
  };

  return (
    <div
      className={`
        relative min-w-[220px] max-w-[280px] rounded-lg shadow-md
        border-2 transition-all duration-200
        ${colors.bg} ${colors.border}
        ${isSelected ? 'ring-2 ring-indigo-500 ring-offset-2' : ''}
        ${!validation.valid ? 'border-red-300' : ''}
      `}
    >
      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-slate-400 !w-3 !h-3 !border-2 !border-white"
      />

      {/* Header */}
      <div className={`px-3 py-2 rounded-t-md ${colors.bg} border-b ${colors.border}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`p-1 rounded ${colors.badge}`}>
              <Icon className="w-4 h-4" />
            </div>
            <span className={`text-xs font-medium ${colors.badge} px-2 py-0.5 rounded`}>
              {definition.label}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="p-1 rounded hover:bg-white/50 text-slate-500 hover:text-slate-700 transition-colors"
              title="Edit step"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="p-1 rounded hover:bg-red-100 text-slate-500 hover:text-red-600 transition-colors"
              title="Delete step"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="px-3 py-2 bg-white">
        <h4 className="text-sm font-medium text-slate-800 truncate" title={step.name}>
          {step.name || 'Unnamed Step'}
        </h4>
        <p className="text-xs text-slate-500 mt-1 truncate" title={getSummary()}>
          {getSummary()}
        </p>
        
        {/* Step ID */}
        <div className="mt-2 flex items-center gap-1">
          <span className="text-xs text-slate-400 font-mono bg-slate-100 px-1.5 py-0.5 rounded">
            {step.id}
          </span>
        </div>
      </div>

      {/* Footer - Validation Status */}
      <div className={`px-3 py-1.5 rounded-b-md border-t ${colors.border} ${colors.bg}`}>
        {validation.valid ? (
          <div className="flex items-center gap-1 text-green-600">
            <CheckCircle2 className="w-3 h-3" />
            <span className="text-xs font-medium">Valid</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 text-red-600" title={validation.errors.join(', ')}>
            <AlertCircle className="w-3 h-3" />
            <span className="text-xs font-medium truncate">
              {validation.errors[0]}
            </span>
          </div>
        )}
      </div>

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-slate-400 !w-3 !h-3 !border-2 !border-white"
      />
    </div>
  );
}

export const StepNode = memo(StepNodeComponent);
