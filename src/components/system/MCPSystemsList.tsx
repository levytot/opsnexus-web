import { useState, type FormEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Server,
  Wrench,
  RefreshCw,
  Plus,
  Edit2,
  Check,
  X,
  Activity,
  ShieldAlert,
  Database,
  Globe2,
  Boxes,
  Sparkles,
  Search,
  Settings2,
  Eye,
} from 'lucide-react';
import { toast } from '../ui/Toast';
import { api } from '../../lib/api';
import { Button } from '../ui/Button';
import { McpSystem, McpTool } from '../../types/models';

type NewSystemForm = {
  name: string;
  display_name: string;
  description: string;
  url: string;
};

const emptyNewSystem: NewSystemForm = { name: '', display_name: '', description: '', url: '' };

const riskWords = /(delete|remove|drop|truncate|kill|restart|reboot|shutdown|stop|destroy)/;
const writeWords = /(update|modify|change|edit|create|add|insert|upsert|execute|run|apply|start|deploy)/;

export function MCPSystemsList() {
  const [selectedSystem, setSelectedSystem] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSystem, setNewSystem] = useState<NewSystemForm>(emptyNewSystem);
  const [editingSystem, setEditingSystem] = useState<string | null>(null);
  const [editSystemForm, setEditSystemForm] = useState<Partial<McpSystem>>({});
  const [discoveredTools, setDiscoveredTools] = useState<Record<string, unknown>[] | null>(null);
  const [viewingTool, setViewingTool] = useState<McpTool | null>(null);
  const queryClient = useQueryClient();

  const { data: systems = [], isLoading: loadingSystems } = useQuery({
    queryKey: ['mcp-systems'],
    queryFn: async (): Promise<McpSystem[]> => {
      const res = await api.mcp.systems.list();
      return (res as unknown as { systems: McpSystem[] }).systems || res || [];
    }
  });

  const { data: tools = [], isLoading: loadingTools } = useQuery({
    queryKey: ['mcp-tools', selectedSystem],
    queryFn: async (): Promise<McpTool[]> => {
      if (!selectedSystem) return [];
      const res = await api.mcp.tools.list(selectedSystem);
      return (res as unknown as { tools: McpTool[] }).tools || res || [];
    },
    enabled: !!selectedSystem
  });

  const { data: totalTools = 0, isLoading: loadingTotalTools } = useQuery({
    queryKey: ['mcp-tools-total', systems.map(system => system.id).join(',')],
    queryFn: async (): Promise<number> => {
      const toolLists = await Promise.all(
        systems.map(async system => {
          try {
            const res = await api.mcp.tools.list(system.id);
            return (res as unknown as { tools: McpTool[] }).tools || res || [];
          } catch {
            return [] as McpTool[];
          }
        })
      );
      return toolLists.reduce((count, list) => count + list.length, 0);
    },
    enabled: systems.length > 0,
  });

  const selectedSystemData = systems.find(system => system.id === selectedSystem) || null;
  const activeSystems = systems.filter(system => system.status === 'active').length;
  const riskyTools = tools.filter(tool => tool.isDestructive || tool.requiresApproval).length;

  const addSystemMutation = useMutation({
    mutationFn: api.mcp.systems.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mcp-systems'] });
      setShowAddForm(false);
      setNewSystem(emptyNewSystem);
      toast.success('MCP integration registered');
    },
    onError: (error: Error & { response?: { data?: { error?: string } } }) => {
      toast.error(error.response?.data?.error || error.message);
    }
  });

  const discoverMutation = useMutation({
    mutationFn: (sysId: string) => api.mcp.tools.discover(sysId),
    onSuccess: (tools) => {
      setDiscoveredTools(tools);
      toast.success('Successfully connected and discovered tools');
    },
    onError: (error: Error & { response?: { data?: { error?: string } } }) => {
      toast.error(error.response?.data?.error || error.message);
    }
  });

  const addToolMutation = useMutation({
    mutationFn: ({ systemId, name, description, input_schema, output_schema, isDestructive, requiresApproval, category }: { systemId: string, name: string, description: string, input_schema?: Record<string, unknown>, output_schema?: Record<string, unknown>, isDestructive?: boolean, requiresApproval?: boolean, category?: string }) =>
      api.mcp.tools.add(systemId, { name, description, input_schema, output_schema, isDestructive, requiresApproval, category }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mcp-tools', selectedSystem] });
      queryClient.invalidateQueries({ queryKey: ['mcp-tools-total'] });
      toast.success('Tool added to OpsNexus');
    },
    onError: (error: Error & { response?: { data?: { error?: string } } }) => {
      toast.error(error.response?.data?.error || error.message);
    }
  });

  const updateSystemMutation = useMutation({
    mutationFn: ({ id, data }: { id: string, data: Partial<McpSystem> }) => api.mcp.systems.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mcp-systems'] });
      setEditingSystem(null);
      toast.success('Integration updated');
    },
    onError: (error: Error & { response?: { data?: { error?: string } } }) => {
      toast.error(error.response?.data?.error || error.message);
    }
  });

  const updateTool = (toolId: string, data: Partial<McpTool>) => {
    api.mcp.tools.update(toolId, data)
      .then(() => queryClient.invalidateQueries({ queryKey: ['mcp-tools', selectedSystem] }))
      .catch((error: Error & { response?: { data?: { error?: string } } }) => {
        toast.error(error.response?.data?.error || error.message);
      });
  };

  const getStatusStyle = (status: McpSystem['status']) => {
    if (status === 'active') return 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/10';
    if (status === 'unhealthy') return 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-500/10';
    return 'bg-slate-100 text-slate-600 border-slate-200 ring-slate-500/10';
  };

  const getToolCategoryStyle = (category?: string) => {
    if (category === 'admin') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (category === 'write') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-blue-50 text-blue-700 border-blue-200';
  };

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newSystem.name || !newSystem.url) return;
    addSystemMutation.mutate(newSystem);
  };

  const handleDiscoveredToolAdd = (tool: Record<string, unknown>) => {
    if (!selectedSystem) return;

    const name = String(tool.name || '');
    const desc = String(tool.description || '');
    const nameLower = name.toLowerCase();
    const descLower = desc.toLowerCase();
    const isDestructive = riskWords.test(nameLower) || riskWords.test(descLower);
    const requiresApproval = isDestructive || writeWords.test(nameLower) || writeWords.test(descLower);
    const category = isDestructive ? 'admin' : (requiresApproval ? 'write' : 'read');

    addToolMutation.mutate({
      systemId: selectedSystem,
      name,
      description: desc,
      input_schema: (tool.inputSchema as Record<string, unknown>) || {},
      output_schema: (tool.outputSchema as Record<string, unknown>) || undefined,
      isDestructive,
      requiresApproval,
      category
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white via-blue-50/70 to-slate-50 p-6 text-slate-900 shadow-sm overflow-hidden relative">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-blue-200/50 blur-3xl" />
        <div className="absolute right-24 bottom-0 h-32 w-32 rounded-full bg-cyan-100/60 blur-2xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white border border-blue-500 flex items-center justify-center shadow-sm">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight">MCP Integrations</h2>
              <p className="text-sm text-slate-500 mt-1 max-w-2xl">
                Connect external Model Context Protocol servers, discover their capabilities, and control how OpsNexus agents use each tool.
              </p>
            </div>
          </div>
          <Button onClick={() => setShowAddForm(!showAddForm)} className="bg-slate-900 text-white hover:bg-slate-800 border-0 shadow-sm">
            {showAddForm ? 'Cancel' : <><Plus className="w-4 h-4 mr-2" /> Add Integration</>}
          </Button>
        </div>

        <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
          <div className="rounded-xl bg-white/80 border border-slate-200 px-4 py-3 shadow-sm">
            <div className="text-xs uppercase tracking-wider text-slate-500">Connected Servers</div>
            <div className="text-2xl font-semibold mt-1 text-slate-900">{systems.length}</div>
          </div>
          <div className="rounded-xl bg-white/80 border border-slate-200 px-4 py-3 shadow-sm">
            <div className="text-xs uppercase tracking-wider text-slate-500">Active</div>
            <div className="text-2xl font-semibold mt-1 text-emerald-600">{activeSystems}</div>
          </div>
          <div className="rounded-xl bg-white/80 border border-slate-200 px-4 py-3 shadow-sm">
            <div className="text-xs uppercase tracking-wider text-slate-500">Total Tools</div>
            <div className="text-2xl font-semibold mt-1 text-blue-600">{loadingTotalTools ? '…' : totalTools}</div>
          </div>
        </div>
      </div>

      {showAddForm && (
        <div className="bg-white rounded-2xl border border-blue-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 bg-blue-50/70 border-b border-blue-100 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Register New MCP Server</h3>
              <p className="text-sm text-slate-500">Connect a remote capability provider to the OpsNexus agent runtime.</p>
            </div>
          </div>
          <form onSubmit={handleAddSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">System Key Name *</label>
                <input
                  required
                  placeholder="e.g. jira-mcp"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={newSystem.name}
                  onChange={e => setNewSystem({ ...newSystem, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Display Name</label>
                <input
                  placeholder="e.g. Jira Production"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={newSystem.display_name}
                  onChange={e => setNewSystem({ ...newSystem, display_name: e.target.value })}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium text-slate-700">SSE URL Endpoint *</label>
                <input
                  required
                  placeholder="e.g. http://localhost:3001/sse"
                  type="url"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={newSystem.url}
                  onChange={e => setNewSystem({ ...newSystem, url: e.target.value })}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium text-slate-700">Description</label>
                <textarea
                  placeholder="Describe what tools this server provides..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-h-[88px]"
                  value={newSystem.description}
                  onChange={e => setNewSystem({ ...newSystem, description: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={addSystemMutation.isPending}>
                {addSystemMutation.isPending ? 'Connecting...' : 'Register Server'}
              </Button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Boxes className="w-4 h-4 text-blue-600" /> Connected Servers
            </h3>
            <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full">{systems.length} total</span>
          </div>

          {loadingSystems ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading integrations...</div>
          ) : systems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <Server className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="font-medium text-slate-700">No integrations yet</p>
              <p className="text-sm text-slate-500 mt-1">Register an MCP server to expose tools to agents.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {systems.map(system => {
                const isSelected = selectedSystem === system.id;
                const title = system.displayName || system.name;
                return (
                  <div
                    key={system.id}
                    className={`rounded-2xl border bg-white shadow-sm transition-all overflow-hidden ${isSelected ? 'border-blue-300 ring-4 ring-blue-500/10 shadow-md' : 'border-slate-200 hover:border-blue-200 hover:shadow-md'}`}
                  >
                    <button
                      type="button"
                      className="w-full text-left p-4"
                      onClick={() => setSelectedSystem(system.id)}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                          <Server className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="font-semibold text-slate-900 truncate">{title}</h4>
                              <p className="text-xs text-slate-400 font-mono truncate mt-0.5">{system.name}</p>
                            </div>
                            <span className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ring-2 ${getStatusStyle(system.status)}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${system.status === 'active' ? 'bg-emerald-500' : system.status === 'unhealthy' ? 'bg-amber-500' : 'bg-slate-400'}`} />
                              {system.status}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600 line-clamp-2 mt-3">
                            {system.description || 'No description provided.'}
                          </p>
                          <div className="flex items-center gap-1.5 mt-3 text-xs text-slate-500 min-w-0">
                            <Globe2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="font-mono truncate">{system.url}</span>
                          </div>
                        </div>
                      </div>
                    </button>

                    <div className="px-4 pb-4 flex justify-end">
                      <button
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-700 rounded-lg px-2 py-1 hover:bg-blue-50 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingSystem(system.id);
                          setEditSystemForm(system);
                        }}
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Edit connection
                      </button>
                    </div>

                    {editingSystem === system.id && (
                      <div className="border-t border-slate-100 bg-slate-50 p-4 text-sm space-y-3">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-600">Display Name</label>
                          <input
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={editSystemForm.displayName || ''}
                            onChange={e => setEditSystemForm({ ...editSystemForm, displayName: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-600">URL</label>
                          <input
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={editSystemForm.url || ''}
                            onChange={e => setEditSystemForm({ ...editSystemForm, url: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-600">Description</label>
                          <textarea
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={editSystemForm.description || ''}
                            onChange={e => setEditSystemForm({ ...editSystemForm, description: e.target.value })}
                          />
                        </div>
                        <div className="flex justify-end gap-2 pt-1">
                          <Button variant="ghost" size="sm" className="h-8 px-3" onClick={() => setEditingSystem(null)}>
                            <X className="w-3.5 h-3.5 mr-1" /> Cancel
                          </Button>
                          <Button
                            size="sm"
                            className="h-8 px-3"
                            disabled={updateSystemMutation.isPending}
                            onClick={() => updateSystemMutation.mutate({ id: system.id, data: editSystemForm })}
                          >
                            <Check className="w-3.5 h-3.5 mr-1" /> Save
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="xl:col-span-8 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden min-h-[560px] flex flex-col">
          <div className="p-5 border-b border-slate-200 bg-gradient-to-br from-white to-slate-50 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Wrench className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">Exposed Tools</h3>
                  <p className="text-sm text-slate-500">
                    {selectedSystemData ? `Capabilities provided by ${selectedSystemData.displayName || selectedSystemData.name}` : 'Select a server to inspect and manage its tools'}
                  </p>
                </div>
              </div>
            </div>
            {selectedSystem && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => discoverMutation.mutate(selectedSystem)}
                disabled={discoverMutation.isPending}
                className="shrink-0"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${discoverMutation.isPending ? 'animate-spin' : ''}`} />
                {discoverMutation.isPending ? 'Discovering...' : 'Discover Tools'}
              </Button>
            )}
          </div>

          {!selectedSystem ? (
            <div className="flex-1 flex items-center justify-center p-10 text-center bg-slate-50/50">
              <div className="max-w-sm">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
                  <Search className="w-7 h-7" />
                </div>
                <h4 className="font-semibold text-slate-800">Choose an MCP server</h4>
                <p className="text-sm text-slate-500 mt-2">Select a connected server from the left panel to discover and configure its tool catalog.</p>
              </div>
            </div>
          ) : loadingTools ? (
            <div className="flex-1 p-8 text-center text-slate-500">Loading tools...</div>
          ) : (
            <div className="flex-1 overflow-y-auto bg-slate-50/50">
              {selectedSystemData && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-5 border-b border-slate-200 bg-white">
                  <div className="rounded-xl border border-slate-200 p-3">
                    <div className="text-xs text-slate-500 flex items-center gap-1.5"><Database className="w-3.5 h-3.5" /> Saved Tools</div>
                    <div className="text-xl font-semibold text-slate-900 mt-1">{tools.length}</div>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3">
                    <div className="text-xs text-slate-500 flex items-center gap-1.5"><ShieldAlert className="w-3.5 h-3.5" /> Approval/Risk</div>
                    <div className="text-xl font-semibold text-amber-700 mt-1">{riskyTools}</div>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3">
                    <div className="text-xs text-slate-500 flex items-center gap-1.5"><Activity className="w-3.5 h-3.5" /> Status</div>
                    <div className="text-sm font-semibold text-slate-900 mt-2 capitalize">{selectedSystemData.status}</div>
                  </div>
                </div>
              )}

              {discoveredTools && (
                <div className="m-5 rounded-2xl border border-blue-200 bg-blue-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-blue-100 flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold text-blue-900 flex items-center gap-2">
                        <Sparkles className="w-4 h-4" /> Discovered from remote server
                      </h4>
                      <p className="text-xs text-blue-700/80 mt-0.5">Review, add, or update schemas for capabilities in the OpsNexus tool registry.</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setDiscoveredTools(null)}>Close</Button>
                  </div>
                  <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {discoveredTools.map((tool, idx) => {
                      const name = String(tool.name || 'Unnamed Tool');
                      const desc = String(tool.description || 'No description provided.');
                      const existingTool = tools.find(existing => existing.name === name);
                      const isAlreadyAdded = !!existingTool;
                      return (
                        <div key={`${name}-${idx}`} className="bg-white p-4 rounded-xl border border-blue-100 shadow-sm flex flex-col gap-3">
                          <div className="min-w-0">
                            <div className="font-mono text-sm font-semibold text-slate-900 truncate">{name}</div>
                            <div className="text-xs text-slate-500 mt-1 line-clamp-3">{desc}</div>
                          </div>
                          <div className="flex justify-between items-center mt-auto pt-2 border-t border-slate-100">
                            <span className="text-[10px] text-slate-400 font-mono">
                              {isAlreadyAdded ? 'Synced status: registered' : 'Not registered'}
                            </span>
                            <div className="flex gap-2">
                              {isAlreadyAdded ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 text-xs border-amber-200 text-amber-700 hover:bg-amber-50"
                                  onClick={() => {
                                    updateTool(existingTool.id, {
                                      input_schema: (tool.inputSchema as Record<string, unknown>) || {},
                                      output_schema: (tool.outputSchema as Record<string, unknown>) || undefined,
                                    });
                                    toast.success(`Successfully updated ${name} schemas!`);
                                  }}
                                >
                                  Update Schema
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  disabled={addToolMutation.isPending}
                                  onClick={() => handleDiscoveredToolAdd(tool)}
                                >
                                  Add to DB
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-semibold text-slate-800 flex items-center gap-2">
                    <Settings2 className="w-4 h-4 text-blue-600" /> Saved Tools in OpsNexus
                  </h4>
                  <span className="text-xs text-slate-500">Category and guardrail settings</span>
                </div>

                {tools.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                    <Wrench className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                    <p className="font-medium text-slate-700">No tools added yet</p>
                    <p className="text-sm text-slate-500 mt-1">Use Discover Tools to import capabilities from this MCP server.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {tools.map(tool => (
                      <div key={tool.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md hover:border-blue-200 transition-all">
                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-semibold text-slate-900 font-mono text-sm">{tool.name}</h4>
                              <span className={`text-[11px] border px-2 py-0.5 rounded-full font-medium capitalize ${getToolCategoryStyle(tool.category)}`}>
                                {tool.category || 'read'}
                              </span>
                              {tool.requiresApproval && (
                                <span className="text-[11px] border border-amber-200 bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                                  Requires approval
                                </span>
                              )}
                              {tool.isDestructive && (
                                <span className="text-[11px] border border-rose-200 bg-rose-50 text-rose-700 px-2 py-0.5 rounded-full font-medium">
                                  Destructive
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-slate-600 mt-2 leading-6">{tool.description || 'No description provided.'}</p>
                            
                            <div className="mt-3">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setViewingTool(tool)}
                                className="h-7 px-2.5 text-xs text-blue-600 border-blue-200 hover:bg-blue-50"
                              >
                                <Eye className="w-3.5 h-3.5 mr-1" /> View details
                              </Button>
                            </div>
                          </div>

                          <div className="flex flex-wrap lg:justify-end gap-3 shrink-0">
                            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                              <input
                                type="checkbox"
                                checked={tool.requiresApproval}
                                onChange={(e) => updateTool(tool.id, { requiresApproval: e.target.checked })}
                              />
                              Approval
                            </label>
                            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                              <input
                                type="checkbox"
                                checked={tool.isDestructive}
                                onChange={(e) => updateTool(tool.id, { isDestructive: e.target.checked })}
                              />
                              Destructive
                            </label>
                            <select
                              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                              value={tool.category || 'read'}
                              onChange={(e) => updateTool(tool.id, { category: e.target.value })}
                            >
                              <option value="read">Read</option>
                              <option value="write">Write</option>
                              <option value="admin">Admin</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {viewingTool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-mono">{viewingTool.name}</h3>
                <p className="text-xs text-slate-500 mt-1">Saved configuration and schema specifications</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingTool(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Description</span>
                <p className="text-sm text-slate-700 mt-1.5 leading-6 bg-slate-50 rounded-xl p-3 border border-slate-100">{viewingTool.description || 'No description provided.'}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Input Schema</span>
                  <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 text-slate-100 font-mono text-xs overflow-auto max-h-[300px]">
                    <pre>{JSON.stringify(viewingTool.inputSchema || {}, null, 2)}</pre>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Output Schema</span>
                  <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 text-slate-100 font-mono text-xs overflow-auto max-h-[300px]">
                    <pre>{JSON.stringify(viewingTool.outputSchema || {}, null, 2)}</pre>
                  </div>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-end">
              <Button onClick={() => setViewingTool(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
