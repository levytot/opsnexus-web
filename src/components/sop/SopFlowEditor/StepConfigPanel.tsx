import React, { useState, useEffect, useMemo } from 'react';
import { X, Plug, Brain, ShieldCheck, GitBranch, Shuffle, AlertCircle, CheckCircle2 } from 'lucide-react';
import { SopStep, SopStepType } from '../../../types/models';
import { getStepTypeDefinition, ConfigField } from '../config/stepTypeRegistry';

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
  mcp_action: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', badge: 'bg-blue-100 text-blue-800' },
  llm_action: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', badge: 'bg-purple-100 text-purple-800' },
  approval_gate: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', badge: 'bg-amber-100 text-amber-800' },
  condition: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700', badge: 'bg-green-100 text-green-800' },
  transform: { bg: 'bg-cyan-50', border: 'border-cyan-200', text: 'text-cyan-700', badge: 'bg-cyan-100 text-cyan-800' }
};

interface StepConfigPanelProps {
  step: SopStep;
  availableSteps: SopStep[]; // Other steps for reference in conditions/next_steps
  mcpSystems: { id: string; name: string; displayName: string }[];
  mcpTools: Map<string, {
    name: string;
    description: string;
    input_schema?: Record<string, unknown>;
    output_schema?: Record<string, unknown>;
  }[]>; // systemId -> tools
  onChange: (updatedStep: SopStep) => void;
  onClose: () => void;
  onDelete: () => void;
}

export function StepConfigPanel({
  step,
  availableSteps,
  mcpSystems,
  mcpTools,
  onChange,
  onClose,
  onDelete
}: StepConfigPanelProps) {
  // If next_steps is empty or missing, and there is a subsequent step in availableSteps, pre-populate it as the default selection
  const initializedStep = useMemo(() => {
    if (!step.next_steps || step.next_steps.length === 0) {
      const currentIdx = availableSteps.findIndex(s => s.id === step.id);
      if (currentIdx !== -1 && currentIdx < availableSteps.length - 1) {
        const nextStepNode = availableSteps[currentIdx + 1];
        return {
          ...step,
          next_steps: [nextStepNode.id]
        };
      }
    }
    return step;
  }, [step, availableSteps]);

  const [localStep, setLocalStep] = useState<SopStep>(initializedStep);
  const [jsonDrafts, setJsonDrafts] = useState<Record<string, string>>({});
  const [jsonErrors, setJsonErrors] = useState<Record<string, string>>({});

  // Resolve active MCP tool when system/action are configured
  const activeTool = useMemo(() => {
    if (localStep.type !== 'mcp_action' || !localStep.system || !localStep.action) return null;
    const sys = mcpSystems.find(
      s => s.id === localStep.system || s.name === localStep.system || s.displayName === localStep.system
    );
    if (!sys) return null;
    const tools = mcpTools.get(sys.id) || [];
    return tools.find(t => t.name === localStep.action) || null;
  }, [localStep.type, localStep.system, localStep.action, mcpSystems, mcpTools]);

  // Parse input properties from tool schema
  const inputProperties = useMemo(() => {
    const rawSchema = activeTool ? (activeTool.input_schema || (activeTool as Record<string, unknown>).inputSchema) : null;
    if (!rawSchema) return [];
    const schema = rawSchema as Record<string, unknown>;
    const properties = (schema.properties as Record<string, unknown>) || {};
    const requiredFields = (schema.required as string[]) || [];

    return Object.entries(properties).map(([key, val]) => {
      const propVal = (val as Record<string, unknown>) || {};
      return {
        name: key,
        type: (propVal.type as string) || 'any',
        description: (propVal.description as string) || '',
        required: requiredFields.includes(key)
      };
    });
  }, [activeTool]);
  
  const definition = getStepTypeDefinition(step.type);
  const Icon = stepIcons[step.type];
  const colors = stepColors[step.type];

  const formatJsonValue = (value: unknown): string => {
    if (value === undefined || value === null || value === '') return '';
    return JSON.stringify(value, null, 2);
  };
  
  // Sync local state only when switching to another selected step.
  // Do not sync on every prop object change, otherwise parent updates can reset the form while typing.
  useEffect(() => {
    setLocalStep(initializedStep);
    setJsonDrafts(
      definition.configSchema
        .filter(field => field.type === 'json')
        .reduce<Record<string, string>>((drafts, field) => {
          drafts[field.name] = formatJsonValue((initializedStep as unknown as Record<string, unknown>)[field.name]);
          return drafts;
        }, {})
    );
    setJsonErrors({});
  }, [definition.configSchema, initializedStep, initializedStep.id]);

  const handleFieldChange = (fieldName: string, value: unknown) => {
    setLocalStep(prev => {
      let nextStep = {
        ...prev,
        [fieldName]: value,
        ...(fieldName === 'system' ? { action: '' } : {}),
      };

      // Automatically pre-populate default parameters when action is selected/changed for mcp_action type
      if (prev.type === 'mcp_action' && fieldName === 'action' && value) {
        const sys = mcpSystems.find(
          s => s.id === prev.system || s.name === prev.system || s.displayName === prev.system
        );
        if (sys) {
          const tools = mcpTools.get(sys.id) || [];
          const selectedTool = tools.find(t => t.name === value);
          if (selectedTool) {
            const schema = (selectedTool.input_schema || (selectedTool as Record<string, unknown>).inputSchema) as Record<string, unknown>;
            const properties = (schema?.properties as Record<string, unknown>) || {};
            const defaultParams: Record<string, unknown> = {};
            Object.keys(properties).forEach(key => {
              defaultParams[key] = '';
            });
            nextStep = {
              ...nextStep,
              params: defaultParams
            };

            // Sync the json draft state for the 'params' field so the textarea shows the newly populated JSON immediately!
            setJsonDrafts(drafts => ({
              ...drafts,
              params: JSON.stringify(defaultParams, null, 2)
            }));
            // Clear any previous validation errors for params
            setJsonErrors(errors => {
              const next = { ...errors };
              delete next.params;
              return next;
            });
          }
        }
      }

      onChange(nextStep);
      return nextStep;
    });
  };

  const handleJsonFieldChange = (fieldName: string, value: string) => {
    setJsonDrafts(prev => ({ ...prev, [fieldName]: value }));

    if (value.trim() === '') {
      setLocalStep(prev => {
        const nextStep = { ...prev, [fieldName]: {} };
        onChange(nextStep);
        return nextStep;
      });
      setJsonErrors(prev => {
        const next = { ...prev };
        delete next[fieldName];
        return next;
      });
      return;
    }

    try {
      const parsed = JSON.parse(value);
      setLocalStep(prev => {
        const nextStep = { ...prev, [fieldName]: parsed };
        onChange(nextStep);
        return nextStep;
      });
      setJsonErrors(prev => {
        const next = { ...prev };
        delete next[fieldName];
        return next;
      });
    } catch {
      setJsonErrors(prev => ({ ...prev, [fieldName]: 'Invalid JSON format' }));
    }
  };

  const handleNameChange = (name: string) => {
    setLocalStep(prev => {
      const nextStep = { ...prev, name };
      onChange(nextStep);
      return nextStep;
    });
  };

  // Resolve system object by system value (either id or name)
  const getSystem = (systemValue?: string) => {
    if (!systemValue) return null;
    return mcpSystems.find(
      sys => sys.id === systemValue || sys.name === systemValue || sys.displayName === systemValue
    ) || null;
  };

  // Get available actions for selected MCP system
  const getAvailableActions = (systemValue: string): { value: string; label: string }[] => {
    const sys = getSystem(systemValue);
    if (!sys) return [];
    // Retrieve tools using the system's id, as mcpTools is keyed by systemId
    const tools = mcpTools.get(sys.id) || [];
    return tools.map(tool => ({
      value: tool.name,
      label: tool.name
    }));
  };

  // Get available steps for next_steps selection (excluding current step)
  const getAvailableNextSteps = (): { value: string; label: string }[] => {
    return availableSteps
      .filter(s => s.id !== step.id)
      .map(s => ({
        value: s.id,
        label: `${s.name} (${s.id})`
      }));
  };

  // Render a config field based on its type
  const renderField = (field: ConfigField) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const value = (localStep as any)[field.name];

    switch (field.type) {
      case 'text': {
        return (
          <input
            type="text"
            value={(value as string) || ''}
            onChange={e => handleFieldChange(field.name, e.target.value)}
            placeholder={field.placeholder}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        );
      }

      case 'textarea': {
        return (
          <textarea
            value={(value as string) || ''}
            onChange={e => handleFieldChange(field.name, e.target.value)}
            placeholder={field.placeholder}
            rows={4}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-y"
          />
        );
      }

      case 'select': {
        let options = field.options || [];
        let selectValue = (value as string) || '';

        // Dynamic options based on field name
        if (field.name === 'system') {
          // Simplify: the select options value is strictly sys.name
          options = mcpSystems.map(sys => ({ value: sys.name, label: sys.displayName || sys.name }));
          const sys = getSystem(selectValue);
          selectValue = sys ? sys.name : '';
        } else if (field.name === 'action' && localStep.system) {
          options = getAvailableActions(localStep.system);
          if (selectValue && !options.some(opt => opt.value === selectValue)) {
            options = [{ value: selectValue, label: selectValue }, ...options];
          }
        }

        return (
          <select
            value={selectValue}
            onChange={e => handleFieldChange(field.name, e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
          >
            <option value="">{field.placeholder || 'Select...'}</option>
            {options.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        );
      }

      case 'multiselect': {
        let multiOptions = field.options || [];
        
        // Dynamic options for next_steps
        if (field.name === 'next_steps') {
          multiOptions = getAvailableNextSteps();
        }

        const selectedValues = (value as string[]) || [];

        const toggleSelection = (optValue: string) => {
          const nextSelected = selectedValues.includes(optValue)
            ? selectedValues.filter(val => val !== optValue)
            : [...selectedValues, optValue];
          handleFieldChange(field.name, nextSelected);
        };

        return (
          <div className="space-y-2 border border-slate-200 rounded-lg p-3 bg-slate-50/50 max-h-48 overflow-y-auto custom-scrollbar">
            {multiOptions.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No available steps to connect</p>
            ) : (
              <div className="space-y-1.5">
                {multiOptions.map(opt => {
                  const isChecked = selectedValues.includes(opt.value);
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-md border text-xs cursor-pointer transition-all ${
                        isChecked
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-medium'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelection(opt.value)}
                        className="w-3.5 h-3.5 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                      />
                      <span className="truncate">{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        );
      }

      case 'json': {
        const jsonValue = jsonDrafts[field.name] ?? formatJsonValue(value);
        const hasError = jsonErrors[field.name];
        return (
          <div className="space-y-1">
            <textarea
              value={jsonValue}
              onChange={e => handleJsonFieldChange(field.name, e.target.value)}
              placeholder={field.placeholder}
              rows={5}
              className={`w-full px-3 py-2 border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-y ${
                hasError ? 'border-red-300 bg-red-50' : 'border-slate-300'
              }`}
            />
            {hasError && (
              <p className="text-xs text-red-600 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {hasError}
              </p>
            )}
          </div>
        );
      }

      case 'boolean': {
        return (
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={(value as boolean) || false}
              onChange={e => handleFieldChange(field.name, e.target.checked)}
              className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
            />
            <span className="text-sm text-slate-700">{field.label}</span>
          </label>
        );
      }

      case 'variable-ref': {
        return (
          <input
            type="text"
            value={(value as string) || ''}
            onChange={e => handleFieldChange(field.name, e.target.value)}
            placeholder={field.placeholder || '${inputs.xxx} or ${steps.step-id.output.xxx}'}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        );
      }

      default:
        return null;
    }
  };

  // Calculate validation status
  const validation = definition.validate(localStep);

  return (
    <div className="w-80 bg-white border-l border-slate-200 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className={`px-4 py-3 border-b ${colors.border} ${colors.bg}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded ${colors.badge}`}>
              <Icon className="w-4 h-4" />
            </div>
            <span className={`text-sm font-medium ${colors.badge} px-2 py-1 rounded`}>
              {definition.label}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onDelete}
              className="p-1.5 rounded hover:bg-red-100 text-slate-500 hover:text-red-600 transition-colors"
              title="Delete step"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded hover:bg-white/50 text-slate-500 hover:text-slate-700 transition-colors"
              title="Close panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {/* Step Name */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">Step Name</label>
          <input
            type="text"
            value={localStep.name}
            onChange={e => handleNameChange(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Enter step name..."
          />
        </div>

        {/* Step ID (read-only) */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">Step ID</label>
          <div className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm font-mono text-slate-600">
            {localStep.id}
          </div>
          <p className="text-xs text-slate-500">Unique identifier for this step. Used in variable references.</p>
        </div>

        {/* Type-specific fields */}
        {definition.configSchema.map(field => (
          <div key={field.name} className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            {renderField(field)}
            {field.helpText && (
              <p className="text-xs text-slate-500">{field.helpText}</p>
            )}
          </div>
        ))}

        {/* MCP Action Schema Preview */}
        {localStep.type === 'mcp_action' && activeTool && (
          <div className="border border-indigo-100 rounded-xl bg-indigo-50/30 p-3.5 space-y-3 mt-4">
            <div className="flex items-center gap-2 border-b border-indigo-100/60 pb-2">
              <Plug className="w-4 h-4 text-indigo-500" />
              <h4 className="text-xs font-semibold text-indigo-800 uppercase tracking-wider">
                MCP Tool Specifications
              </h4>
            </div>

            {/* Tool Description */}
            {activeTool.description && (
              <div className="text-xs text-slate-600 bg-white border border-slate-100 p-2 rounded-lg leading-relaxed">
                <span className="font-semibold text-slate-700 block mb-0.5">Description:</span>
                {activeTool.description}
              </div>
            )}

            {/* Input Parameter Schema */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                <span>Input Parameters:</span>
                {inputProperties.length > 0 && (
                  <span className="bg-indigo-100 text-indigo-800 text-[10px] font-medium px-2 py-0.5 rounded-full border border-indigo-200">
                    {inputProperties.length} fields
                  </span>
                )}
              </span>

              {inputProperties.length > 0 ? (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {inputProperties.map(({ name: propName, type, description, required }) => (
                    <div key={propName} className="bg-white border border-slate-100 p-2 rounded-lg text-xs hover:border-indigo-100 transition-colors">
                      <div className="flex items-center justify-between font-mono mb-1">
                        <span className="font-bold text-indigo-600 truncate flex items-center gap-1">
                          {propName}
                          {required && <span className="text-red-500" title="Required">*</span>}
                        </span>
                        <span className="text-[10px] text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">
                          {type}
                        </span>
                      </div>
                      {description && (
                        <p className="text-slate-500 text-[11px] leading-normal">{description}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 italic bg-white border border-dashed border-slate-200 p-2 rounded-lg text-center">
                  No input parameters required
                </p>
              )}
            </div>

            {/* Output Schema (if available) */}
            {activeTool.output_schema && (
              <div className="space-y-1 pt-1.5 border-t border-indigo-100/30">
                <span className="text-xs font-semibold text-slate-700 block">Output Schema:</span>
                <div className="text-[10px] font-mono bg-slate-800 text-slate-200 p-2.5 rounded-lg max-h-36 overflow-y-auto custom-scrollbar">
                  <pre className="whitespace-pre-wrap">{JSON.stringify(activeTool.output_schema, null, 2)}</pre>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Next Steps (Dependencies / Connections) - Always configurable if not already defined in schema */}
        {!definition.configSchema.some(f => f.name === 'next_steps') && (
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Next Steps (Connections)</label>
            {renderField({
              name: 'next_steps',
              label: 'Next Steps',
              type: 'multiselect',
              required: false,
              helpText: 'Select the steps that depend on and run after this step.'
            })}
            <p className="text-xs text-slate-500">Select the steps that depend on and run after this step.</p>
          </div>
        )}
      </div>

      {/* Footer - Validation Status */}
      <div className="px-4 py-3 border-t border-slate-200 bg-slate-50">
        {validation.valid ? (
          <div className="flex items-center gap-2 text-green-600">
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-sm font-medium">Step configuration is valid</span>
          </div>
        ) : (
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-red-600">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm font-medium">Validation errors</span>
            </div>
            <ul className="list-disc list-inside text-xs text-red-600 space-y-0.5">
              {validation.errors.map((error, idx) => (
                <li key={idx}>{error}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
