import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Save, AlertCircle } from 'lucide-react';
import { api } from '../../../lib/api';
import { SopTemplate } from '../../../types/models';

interface SopModalProps {
  isOpen: boolean;
  onClose: () => void;
  sop?: SopTemplate | null;
}

export function SopModal({ isOpen, onClose, sop }: SopModalProps) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<Partial<SopTemplate>>(() => {
    if (sop) return { ...sop };
    return {
      template_id: '',
      name: '',
      description: '',
      version: '1.0',
      risk_level: 'LOW',
      status: 'active',
      trigger_patterns: [],
      inputs_schema: {},
      steps: [],
      guard_overrides: {}
    };
  });

  const [jsonInputs, setJsonInputs] = useState({
    trigger_patterns: JSON.stringify(formData.trigger_patterns || [], null, 2),
    inputs_schema: JSON.stringify(formData.inputs_schema || {}, null, 2),
    steps: JSON.stringify(formData.steps || [], null, 2),
    guard_overrides: JSON.stringify(formData.guard_overrides || {}, null, 2),
  });
  
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      // Parse JSON fields before sending
      const payload = {
        ...formData,
        trigger_patterns: JSON.parse(jsonInputs.trigger_patterns),
        inputs_schema: JSON.parse(jsonInputs.inputs_schema),
        steps: JSON.parse(jsonInputs.steps),
        guard_overrides: JSON.parse(jsonInputs.guard_overrides),
      };

      if (sop?.id) {
        return api.sops.update(sop.id, payload);
      } else {
        return api.sops.create(payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sops'] });
      onClose();
    },
    onError: (err: Error | { response?: { data?: { error?: string } }, message: string }) => {
      const serverError = 'response' in err ? err.response?.data?.error : undefined;
      setError(serverError || err.message || 'Failed to save SOP template');
    }
  });

  const handleJsonChange = (field: keyof typeof jsonInputs, value: string) => {
    setJsonInputs(prev => ({ ...prev, [field]: value }));
    try {
      JSON.parse(value);
      setError(null);
    } catch {
      // Don't show error immediately while typing, but prevent submission
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      JSON.parse(jsonInputs.trigger_patterns);
      JSON.parse(jsonInputs.inputs_schema);
      JSON.parse(jsonInputs.steps);
      JSON.parse(jsonInputs.guard_overrides);
    } catch {
      setError('Invalid JSON format in one or more configuration fields.');
      return;
    }
    mutation.mutate();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
          <div>
            <h2 className="text-xl font-semibold text-slate-800">
              {sop ? 'Edit SOP Template' : 'New SOP Template'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {sop ? `Editing ${sop.template_id}` : 'Define a new deterministic execution flow'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-red-700">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          <form id="sop-form" onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Template ID</label>
                <input
                  type="text"
                  required
                  value={formData.template_id}
                  onChange={e => setFormData({ ...formData, template_id: e.target.value })}
                  placeholder="e.g. restart-pod"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  disabled={!!sop}
                />
                <p className="text-xs text-slate-500">Unique identifier for this template.</p>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Display Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Restart Kubernetes Pod"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div className="col-span-2 space-y-2">
                <label className="block text-sm font-medium text-slate-700">Description</label>
                <input
                  type="text"
                  required
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of what this SOP does"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Risk Level</label>
                <select
                  value={formData.risk_level}
                  onChange={e => setFormData({ ...formData, risk_level: e.target.value as SopTemplate['risk_level'] })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>
              
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Version</label>
                <input
                  type="text"
                  required
                  value={formData.version}
                  onChange={e => setFormData({ ...formData, version: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <hr className="border-slate-200" />

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">Configuration</h3>
              
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Trigger Patterns (JSON Array)</label>
                <textarea
                  value={jsonInputs.trigger_patterns}
                  onChange={e => handleJsonChange('trigger_patterns', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 h-24"
                />
                <p className="text-xs text-slate-500">Regex patterns that trigger this SOP.</p>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Inputs Schema (JSON Schema)</label>
                <textarea
                  value={jsonInputs.inputs_schema}
                  onChange={e => handleJsonChange('inputs_schema', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 h-32"
                />
                <p className="text-xs text-slate-500">JSON schema defining required parameters for execution.</p>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Steps (JSON Array of Steps)</label>
                <textarea
                  value={jsonInputs.steps}
                  onChange={e => handleJsonChange('steps', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 h-48"
                />
                <p className="text-xs text-slate-500">The deterministic execution pipeline definition.</p>
              </div>
            </div>
          </form>
        </div>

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
            form="sop-form"
            disabled={mutation.isPending}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {mutation.isPending ? 'Saving...' : 'Save Template'}
          </button>
        </div>
      </div>
    </div>
  );
}
