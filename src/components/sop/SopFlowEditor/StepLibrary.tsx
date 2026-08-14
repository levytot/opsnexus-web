import React from 'react';
import { Plug, Brain, ShieldCheck, GitBranch, Shuffle, Plus } from 'lucide-react';
import { SopStepType } from '../../../types/models';
import { getStepTypeOptions } from '../config/stepTypeRegistry';

interface StepLibraryProps {
  onAddStep: (type: SopStepType) => void;
}

// Icon mapping for step types
const stepIcons: Record<SopStepType, React.ComponentType<{ className?: string }>> = {
  mcp_action: Plug,
  llm_action: Brain,
  approval_gate: ShieldCheck,
  condition: GitBranch,
  transform: Shuffle
};

// Color mapping for step types
const stepColors: Record<SopStepType, { bg: string; border: string; text: string; hoverBg: string; iconBg: string }> = {
  mcp_action: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-700',
    hoverBg: 'hover:bg-blue-100',
    iconBg: 'bg-blue-100'
  },
  llm_action: {
    bg: 'bg-purple-50',
    border: 'border-purple-200',
    text: 'text-purple-700',
    hoverBg: 'hover:bg-purple-100',
    iconBg: 'bg-purple-100'
  },
  approval_gate: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-700',
    hoverBg: 'hover:bg-amber-100',
    iconBg: 'bg-amber-100'
  },
  condition: {
    bg: 'bg-green-50',
    border: 'border-green-200',
    text: 'text-green-700',
    hoverBg: 'hover:bg-green-100',
    iconBg: 'bg-green-100'
  },
  transform: {
    bg: 'bg-cyan-50',
    border: 'border-cyan-200',
    text: 'text-cyan-700',
    hoverBg: 'hover:bg-cyan-100',
    iconBg: 'bg-cyan-100'
  }
};

export function StepLibrary({ onAddStep }: StepLibraryProps) {
  const stepTypes = getStepTypeOptions();

  return (
    <div className="w-64 bg-white border-r border-slate-200 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
        <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Step Library
        </h3>
        <p className="text-xs text-slate-500 mt-1">Click to add a step to your workflow</p>
      </div>

      {/* Step Types List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
        {stepTypes.map(stepType => {
          const Icon = stepIcons[stepType.value];
          const colors = stepColors[stepType.value];

          return (
            <button
              key={stepType.value}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onAddStep(stepType.value);
              }}
              className={`
                w-full text-left p-3 rounded-lg border transition-all duration-200
                ${colors.bg} ${colors.border} ${colors.hoverBg}
                hover:shadow-sm hover:border-opacity-100
                active:scale-[0.98]
              `}
            >
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg ${colors.iconBg}`}>
                  <Icon className={`w-5 h-5 ${colors.text}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className={`text-sm font-medium ${colors.text}`}>
                    {stepType.label}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                    {stepType.description}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer with help text */}
      <div className="px-4 py-3 border-t border-slate-200 bg-slate-50">
        <div className="text-xs text-slate-500 space-y-1">
          <p className="font-medium text-slate-600">Tips:</p>
          <ul className="list-disc list-inside space-y-0.5 text-[11px]">
            <li>Click a step type to add it</li>
            <li>Connect steps by dragging from bottom to top handles</li>
            <li>Click a step to edit its configuration</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
