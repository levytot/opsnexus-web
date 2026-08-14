import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { X, Save, AlertCircle } from 'lucide-react';
import { api } from '../../lib/api';
import { Task, SopTemplate } from '../../types/models';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  Task?: Task | null;
}

export function TaskModal({ isOpen, onClose, Task }: TaskModalProps) {
  const queryClient = useQueryClient();

  // Form state
  const [formData, setFormData] = useState<Partial<Task>>(() => {
    if (Task) return { ...Task };
    return {
      name: '',
      description: '',
      objective: '',
      riskLevel: 'LOW',
      executionMode: 'deterministic',
      sopTemplateId: '',
      agentId: '',
      defaultInputs: {},
      timeoutSeconds: 3600,
      maxRetries: 3,
      status: 'active',
    };
  });

  const [jsonInputs, setJsonInputs] = useState({
    defaultInputs: JSON.stringify(formData.defaultInputs || {}, null, 2),
  });

  const [error, setError] = useState<string | null>(null);

  // Fetch Agent list for selection
  const { data: agents = [] } = useQuery({
    queryKey: ['agents'],
    queryFn: () => api.agents.list(),
  });

  // Fetch SOP list for selection
  const { data: sops = [] } = useQuery({
    queryKey: ['sops'],
    queryFn: () => api.sops.list(),
  });

  // Find currently selected SOP
  const selectedSop = sops.find((s: SopTemplate) => s.id === formData.sopTemplateId);
  const inputsSchema = selectedSop?.inputs_schema || {};
  const schemaProperties = (inputsSchema.properties || inputsSchema) as Record<string, Record<string, unknown>>;

  // Sync state when Task changes
  useEffect(() => {
    if (Task) {
      setFormData({ ...Task });
      setJsonInputs({
        defaultInputs: JSON.stringify(Task.defaultInputs || {}, null, 2),
      });
    } else {
      setFormData({
        name: '',
        description: '',
        objective: '',
        riskLevel: 'LOW',
        executionMode: 'deterministic',
        sopTemplateId: '',
        agentId: '',
        defaultInputs: {},
        timeoutSeconds: 3600,
        maxRetries: 3,
        status: 'active',
      });
      setJsonInputs({
        defaultInputs: '{}',
      });
    }
  }, [Task]);

  const mutation = useMutation({
    mutationFn: async () => {
      let parsedDefaults: Record<string, unknown>;

      try {
        parsedDefaults = JSON.parse(jsonInputs.defaultInputs);
      } catch {
        throw new Error('Invalid JSON format in default inputs');
      }

      const payload = {
        ...formData,
        defaultInputs: parsedDefaults,
      };

      if (Task?.id) {
        return api.tasks.updateTask(Task.id, payload);
      } else {
        return api.tasks.createTask(payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      onClose();
    },
    onError: (err: Error | { response?: { data?: { error?: string } }, message: string }) => {
      const serverError = 'response' in err ? err.response?.data?.error : undefined;
      setError(serverError || err.message || 'Failed to save task');
    }
  });

  const handleDefaultInputChange = (key: string, value: unknown) => {
    const updatedDefaults = {
      ...(formData.defaultInputs || {}),
      [key]: value,
    };
    setFormData(prev => ({
      ...prev,
      defaultInputs: updatedDefaults,
    }));
    setJsonInputs({
      defaultInputs: JSON.stringify(updatedDefaults, null, 2),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    try {
      JSON.parse(jsonInputs.defaultInputs);
    } catch {
      setError('Invalid JSON format in Default Inputs field.');
      return;
    }

    mutation.mutate();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl max-h-[95vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
          <div>
            <h2 className="text-xl font-semibold text-slate-800">
              {Task ? 'Edit Task' : 'New Task'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {Task ? `Editing ${Task.name}` : 'Define a new blueprint for background agent tasks'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-red-700">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          <form id="Task-form" onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2 col-span-2">
                <label className="block text-sm font-medium text-slate-700">Name</label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Daily DB Backup"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div className="space-y-2 col-span-2">
                <label className="block text-sm font-medium text-slate-700">Description</label>
                <textarea
                  required
                  value={formData.description || ''}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the task's general purpose"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 h-20"
                />
              </div>

              <div className="space-y-2 col-span-2">
                <label className="block text-sm font-medium text-slate-700">Objective / Goal Prompt</label>
                <textarea
                  required
                  value={formData.objective || ''}
                  onChange={e => setFormData({ ...formData, objective: e.target.value })}
                  placeholder="Define the task execution objective prompt"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 h-20"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Risk Level</label>
                <select
                  value={formData.riskLevel}
                  onChange={e => setFormData({ ...formData, riskLevel: e.target.value as Task['riskLevel'] })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Execution Mode</label>
                <select
                  value={formData.executionMode}
                  onChange={e => setFormData({ ...formData, executionMode: e.target.value as Task['executionMode'] })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                >
                  <option value="deterministic">deterministic (requires SOP template)</option>
                  <option value="autonomous">autonomous (pure agentic reasoning)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Associated Agent (Optional)</label>
                <select
                  value={formData.agentId || ''}
                  onChange={e => setFormData({ ...formData, agentId: e.target.value || undefined })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                >
                  <option value="">No custom agent profile</option>
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
              </div>

              {formData.executionMode === 'deterministic' && (
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">SOP Template</label>
                  <select
                    value={formData.sopTemplateId || ''}
                    onChange={e => setFormData({ ...formData, sopTemplateId: e.target.value || undefined })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                  >
                    <option value="">Select SOP template...</option>
                    {sops.map((sop: SopTemplate) => (
                      <option key={sop.id} value={sop.id}>{sop.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Timeout Seconds</label>
                <input
                  type="number"
                  value={formData.timeoutSeconds || 3600}
                  onChange={e => setFormData({ ...formData, timeoutSeconds: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Max Retries</label>
                <input
                  type="number"
                  value={formData.maxRetries || 3}
                  onChange={e => setFormData({ ...formData, maxRetries: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <hr className="border-slate-200" />

            {/* Parameter Inputs mapping to SOP Template inputs_schema */}
            {formData.executionMode === 'deterministic' && selectedSop && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-slate-800">SOP Inputs (Mapped to Template inputs_schema)</h3>
                <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                  {Object.keys(schemaProperties || {}).length === 0 ? (
                    <p className="text-sm text-slate-500 col-span-2">This SOP template requires no inputs.</p>
                  ) : (
                    Object.entries(schemaProperties).map(([key, prop]) => {
                      const val = (formData.defaultInputs as Record<string, unknown>)?.[key] as string || '';
                      return (
                        <div key={key} className="space-y-1">
                          <label className="block text-xs font-medium text-slate-600 capitalize">
                            {key} {prop.type ? `(${String(prop.type)})` : ''}
                          </label>
                          <input
                            type={prop.type === 'number' || prop.type === 'integer' ? 'number' : 'text'}
                            value={val}
                            placeholder={prop.description as string || `Enter value for ${key}`}
                            onChange={e => {
                              const v = prop.type === 'number' || prop.type === 'integer' ? parseFloat(e.target.value) : e.target.value;
                              handleDefaultInputChange(key, v);
                            }}
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                          />
                          {typeof prop.description === 'string' && prop.description && (
                            <span className="text-[10px] text-slate-400">{prop.description}</span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* RAW JSON Inputs */}
            <div className="space-y-2 col-span-2">
              <label className="block text-sm font-medium text-slate-700">Default Inputs (RAW JSON)</label>
              <textarea
                value={jsonInputs.defaultInputs}
                onChange={e => {
                  setJsonInputs({ defaultInputs: e.target.value });
                  try {
                    const parsed = JSON.parse(e.target.value);
                    setFormData(prev => ({ ...prev, defaultInputs: parsed }));
                    setError(null);
                  } catch {
                    // typing
                  }
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 h-28"
              />
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors border border-transparent"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="Task-form"
            disabled={mutation.isPending}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
          >
            <Save className="w-4 h-4" />
            {mutation.isPending ? 'Saving...' : 'Save Task Blueprint'}
          </button>
        </div>
      </div>
    </div>
  );
}
