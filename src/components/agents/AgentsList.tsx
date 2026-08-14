import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Button } from '../ui/Button';
import { Users, Plus, Trash2, Edit, Eye, X, Bot, ShieldCheck, FileText, Sparkles } from 'lucide-react';
import { Agent } from '../../types/models';

export function AgentsList() {
  const [showForm, setShowForm] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [viewingPromptAgent, setViewingPromptAgent] = useState<Agent | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [allowedSystems, setAllowedSystems] = useState<string[]>([]);
  const [slug, setSlug] = useState('');
  const [maxToolCalls, setMaxToolCalls] = useState(10);
  const [maxIterations, setMaxIterations] = useState(15);
  const [modelProvider, setModelProvider] = useState('openai');
  const [modelName, setModelName] = useState('gpt-4o');

  const queryClient = useQueryClient();

  const { data: agents = [], isLoading } = useQuery({
    queryKey: ['agents'],
    queryFn: () => api.agents.list(),
  });

  const { data: systems = [] } = useQuery({
    queryKey: ['mcpSystems'],
    queryFn: api.mcp.systems.list,
  });

  const ensureArray = (val: unknown) => Array.isArray(val) ? val : [];

  const getSystemName = (systemId: string) => {
    const system = systems.find(s => s.id === systemId);
    return system?.displayName || system?.name || systemId;
  };

  const getPromptStats = (prompt: string) => {
    const trimmed = prompt.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const lines = trimmed ? trimmed.split(/\r?\n/).length : 0;
    return { chars: prompt.length, words, lines };
  };

  const createAgent = useMutation({
    mutationFn: (payload: { name: string, description?: string, systemPrompt: string, allowedMcpSystems: string[], slug?: string, maxToolCalls?: number, maxIterations?: number, modelProvider?: string, modelName?: string }) => api.agents.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
      resetForm();
    }
  });

  const updateAgent = useMutation({
    mutationFn: ({ id, payload }: { id: string, payload: { name?: string, description?: string, systemPrompt?: string, allowedMcpSystems?: string[], slug?: string, maxToolCalls?: number, maxIterations?: number, modelProvider?: string, modelName?: string } }) => api.agents.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
      resetForm();
    }
  });

  const deleteAgent = useMutation({
    mutationFn: (id: string) => api.agents.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    }
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingAgent(null);
    setName('');
    setDescription('');
    setSystemPrompt('');
    setAllowedSystems([]);
    setSlug('');
    setMaxToolCalls(10);
    setMaxIterations(15);
    setModelProvider('openai');
    setModelName('gpt-4o');
  };

  const handleEdit = (agent: Agent) => {
    setEditingAgent(agent);
    setName(agent.name);
    setDescription(agent.description || '');
    setSystemPrompt(agent.systemPrompt);
    setAllowedSystems([...ensureArray(agent.allowedMcpSystems)]);
    setSlug(agent.slug || '');
    setMaxToolCalls(agent.maxToolCalls || 10);
    setMaxIterations(agent.maxIterations || 15);
    setModelProvider(agent.modelProvider || 'openai');
    setModelName(agent.modelName || 'gpt-4o');
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name,
      description,
      systemPrompt,
      allowedMcpSystems: allowedSystems,
      slug: slug || undefined,
      maxToolCalls,
      maxIterations,
      modelProvider,
      modelName
    };

    if (editingAgent) {
      updateAgent.mutate({ id: editingAgent.id, payload });
    } else {
      createAgent.mutate(payload);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Agent Catalog
          </h2>
          <p className="text-gray-500 text-sm mt-1">Manage custom personas, model providers, and sandbox environments for ReAct Agents.</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2">
          {showForm ? 'Cancel' : <><Plus className="w-4 h-4" /> Create Agent</>}
        </Button>
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-lg font-semibold mb-4">{editingAgent ? 'Edit Agent' : 'New Agent'}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Allowed MCP Systems</label>
                <div className="border border-gray-300 rounded-md p-2 max-h-32 overflow-y-auto bg-slate-50 space-y-2">
                  {systems.map(system => (
                    <label key={system.id} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        className="rounded text-blue-600 focus:ring-blue-500"
                        checked={allowedSystems.includes(system.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setAllowedSystems([...allowedSystems, system.id]);
                          } else {
                            setAllowedSystems(allowedSystems.filter(id => id !== system.id));
                          }
                        }}
                      />
                      <span className="font-medium">{system.displayName || system.name}</span>
                      <span className="text-xs text-gray-400 font-mono">({system.id})</span>
                    </label>
                  ))}
                  {systems.length === 0 && <span className="text-sm text-gray-500 italic">No MCP systems available</span>}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Slug (Identifier)</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. k8s-operator"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Model Provider</label>
                <select
                  value={modelProvider}
                  onChange={(e) => setModelProvider(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic</option>
                  <option value="google">Google Gemini</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Model Name</label>
                <input
                  type="text"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Max Tool Calls per Run</label>
                <input
                  type="number"
                  value={maxToolCalls}
                  onChange={(e) => setMaxToolCalls(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Max Iterations per Run</label>
                <input
                  type="number"
                  value={maxIterations}
                  onChange={(e) => setMaxIterations(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="1"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">System Prompt</label>
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[150px] font-mono text-sm"
                required
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={createAgent.isPending || updateAgent.isPending}>
                {createAgent.isPending || updateAgent.isPending ? 'Saving...' : 'Save Agent'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="text-center py-10 text-slate-500">Loading Agents...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {agents.map(agent => {
            const allowedMcpSystems = ensureArray(agent.allowedMcpSystems) as string[];
            const promptStats = getPromptStats(agent.systemPrompt);

            return (
              <div
                key={agent.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg hover:border-blue-200 transition-all overflow-hidden flex flex-col"
              >
                <div className="p-5 bg-gradient-to-br from-slate-50 via-white to-blue-50/60 border-b border-slate-100">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
                        <Bot className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <h3 className="font-semibold text-slate-900 text-lg truncate">{agent.name}</h3>
                          <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-100">
                            <Sparkles className="w-3 h-3" /> Active
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 font-mono mt-1 truncate" title={agent.id}>ID: {agent.id} {agent.slug ? `(${agent.slug})` : ''}</p>
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        onClick={() => handleEdit(agent)}
                        className="p-2 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
                        title="Edit agent"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteAgent.mutate(agent.id)}
                        className="p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors"
                        title="Delete agent"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className={`mt-4 text-sm leading-6 ${agent.description ? 'text-slate-600' : 'text-slate-400 italic'}`}>
                    {agent.description || 'No description provided.'}
                  </p>

                  <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                    <span className="bg-slate-100 px-2 py-0.5 rounded font-medium capitalize">{agent.modelProvider}: {agent.modelName}</span>
                    <span>Max steps: {agent.maxIterations} iterations</span>
                  </div>
                </div>

                <div className="p-5 space-y-5 flex-1 flex flex-col">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-500" /> Allowed Systems
                      </h4>
                      <span className="text-xs text-slate-400">
                        {allowedMcpSystems.length > 0 ? `${allowedMcpSystems.length} selected` : 'Global'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                      {allowedMcpSystems.length > 0 ? (
                        allowedMcpSystems.map((sys: string) => (
                          <span
                            key={sys}
                            className="text-xs bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-1 rounded-full font-medium max-w-[180px] truncate"
                            title={sys}
                          >
                            {getSystemName(sys)}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full">
                          Global access to all MCP systems
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col rounded-xl border border-slate-200 bg-slate-950 overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between bg-slate-900">
                      <h4 className="text-[11px] uppercase tracking-wider font-semibold text-slate-300 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-blue-300" /> System Prompt
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <span>{promptStats.lines} lines</span>
                        <span>·</span>
                        <span>{promptStats.words} words</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewingPromptAgent(agent)}
                      className="relative text-left group flex-1 min-h-[144px] max-h-[176px] overflow-hidden p-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset"
                    >
                      <pre className="text-xs leading-5 text-slate-300 whitespace-pre-wrap break-words font-mono">
                        {agent.systemPrompt || 'No system prompt configured.'}
                      </pre>
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950 via-slate-950/95 to-transparent" />
                      <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-blue-500/15 border border-blue-400/30 px-2.5 py-1.5 text-xs font-medium text-blue-200 group-hover:bg-blue-500/25 transition-colors">
                        <Eye className="w-3.5 h-3.5" /> View full prompt
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewingPromptAgent && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl flex flex-col max-h-[90vh] overflow-hidden border border-slate-200">
            <div className="flex items-start justify-between gap-4 p-5 border-b bg-gradient-to-br from-slate-50 to-blue-50">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-lg text-slate-900 flex items-center gap-2">
                    System Prompt
                  </h3>
                  <p className="text-sm text-slate-600 truncate">{viewingPromptAgent.name}</p>
                  <p className="text-xs text-slate-400 font-mono mt-1 truncate">{viewingPromptAgent.id}</p>
                </div>
              </div>
              <button
                onClick={() => setViewingPromptAgent(null)}
                className="p-2 hover:bg-white/80 rounded-lg text-slate-500 hover:text-slate-700 transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-3 border-b bg-white flex flex-wrap items-center gap-3 text-xs text-slate-500">
              {(() => {
                const stats = getPromptStats(viewingPromptAgent.systemPrompt);
                const allowedMcpSystems = ensureArray(viewingPromptAgent.allowedMcpSystems) as string[];
                return (
                  <>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 border border-slate-200">
                      <FileText className="w-3.5 h-3.5" /> {stats.chars} chars
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 border border-slate-200">
                      {stats.lines} lines
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 border border-slate-200">
                      {stats.words} words
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 text-blue-700 px-2.5 py-1 border border-blue-100">
                      <ShieldCheck className="w-3.5 h-3.5" /> {allowedMcpSystems.length > 0 ? `${allowedMcpSystems.length} MCP systems` : 'Global systems'}
                    </span>
                  </>
                );
              })()}
            </div>

            <div className="overflow-y-auto bg-slate-950 flex-1 p-5">
              <pre className="text-slate-200 font-mono text-sm leading-6 whitespace-pre-wrap break-words">
                {viewingPromptAgent.systemPrompt || 'No system prompt configured.'}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
