import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Server, Wrench, RefreshCw, Plus, Edit2, Check, X } from 'lucide-react';
import { toast } from '../../../components/ui/Toast';
import { api } from '../../../lib/api';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../../components/ui/Card';
import { McpSystem, McpTool } from '../../../types/models';

export function MCPSystemsList() {
  const [selectedSystem, setSelectedSystem] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSystem, setNewSystem] = useState({ name: '', display_name: '', description: '', url: '' });
  const [editingSystem, setEditingSystem] = useState<string | null>(null);
  const [editSystemForm, setEditSystemForm] = useState<Partial<McpSystem>>({});
  const [discoveredTools, setDiscoveredTools] = useState<Record<string, unknown>[] | null>(null);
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

  const addSystemMutation = useMutation({
    mutationFn: api.mcp.systems.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mcp-systems'] });
      setShowAddForm(false);
      setNewSystem({ name: '', display_name: '', description: '', url: '' });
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
    mutationFn: ({ systemId, name, description, input_schema, output_schema, is_destructive, requires_approval, category }: { systemId: string, name: string, description: string, input_schema?: Record<string, unknown>, output_schema?: Record<string, unknown>, is_destructive?: boolean, requires_approval?: boolean, category?: string }) =>
      api.mcp.tools.add(systemId, { name, description, input_schema, output_schema, is_destructive, requires_approval, category }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mcp-tools', selectedSystem] });
    }
  });

  const updateSystemMutation = useMutation({
    mutationFn: ({ id, data }: { id: string, data: Partial<McpSystem> }) => api.mcp.systems.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mcp-systems'] });
      setEditingSystem(null);
    }
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSystem.name || !newSystem.url) return;
    addSystemMutation.mutate(newSystem);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Server className="text-blue-600" />
            MCP Integrations
          </h2>
          <p className="text-slate-500 mt-1">Manage connected Model Context Protocol servers and their exposed tools.</p>
        </div>
        <Button onClick={() => setShowAddForm(!showAddForm)}>
          {showAddForm ? 'Cancel' : <><Plus className="w-4 h-4 mr-2" /> Add Integration</>}
        </Button>
      </div>

      {showAddForm && (
        <Card className="mb-6 bg-slate-50 border-blue-100">
          <CardHeader>
            <CardTitle className="text-lg">Register New MCP Server</CardTitle>
            <CardDescription>Connect a new Model Context Protocol server to the OpsNexus Agent</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">System Key Name *</label>
                  <input required placeholder="e.g. jira-mcp" className="w-full px-3 py-2 border rounded-md" value={newSystem.name} onChange={e => setNewSystem({...newSystem, name: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Display Name</label>
                  <input placeholder="e.g. Jira Production" className="w-full px-3 py-2 border rounded-md" value={newSystem.display_name} onChange={e => setNewSystem({...newSystem, display_name: e.target.value})} />
                </div>
                <div className="space-y-2 col-span-2">
                  <label className="text-sm font-medium text-slate-700">SSE URL Endpoint *</label>
                  <input required placeholder="e.g. http://localhost:3001/sse" type="url" className="w-full px-3 py-2 border rounded-md" value={newSystem.url} onChange={e => setNewSystem({...newSystem, url: e.target.value})} />
                </div>
                <div className="space-y-2 col-span-2">
                  <label className="text-sm font-medium text-slate-700">Description</label>
                  <textarea placeholder="Describe what tools this server provides..." className="w-full px-3 py-2 border rounded-md" value={newSystem.description} onChange={e => setNewSystem({...newSystem, description: e.target.value})} />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={addSystemMutation.isPending}>
                  {addSystemMutation.isPending ? 'Connecting...' : 'Register Server'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Systems List */}
        <div className="col-span-1 space-y-4">
          <h3 className="font-semibold text-slate-700 uppercase text-xs tracking-wider">Connected Servers</h3>
          {loadingSystems ? (
             <div className="text-sm text-slate-500">Loading...</div>
          ) : (
            systems.map(system => (
              <Card
                key={system.id}
                className={`transition-all ${selectedSystem === system.id ? 'border-blue-500 ring-1 ring-blue-500/20 shadow-md' : 'hover:border-blue-300 hover:shadow-sm'}`}
              >
                <CardContent className="p-4 flex flex-col gap-2">
                  <div
                    className="flex items-start gap-3 cursor-pointer"
                    onClick={() => setSelectedSystem(system.id)}
                  >
                    <div className="bg-slate-100 p-2 rounded-lg mt-1">
                      <Server className="w-5 h-5 text-slate-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-slate-800 truncate">{system.display_name}</h4>
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${system.status === 'active' ? 'bg-green-500' : 'bg-red-500'}`} />
                          <button
                            className="text-slate-400 hover:text-blue-600"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingSystem(system.id);
                              setEditSystemForm(system);
                            }}
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 truncate font-mono">{system.name}</p>
                    </div>
                  </div>
                  
                  {editingSystem === system.id ? (
                    <div className="mt-3 p-3 bg-slate-50 rounded border text-sm space-y-3" onClick={e => e.stopPropagation()}>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600">Display Name</label>
                        <input
                          className="w-full px-2 py-1 border rounded"
                          value={editSystemForm.display_name || ''}
                          onChange={e => setEditSystemForm({...editSystemForm, display_name: e.target.value})}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600">URL</label>
                        <input
                          className="w-full px-2 py-1 border rounded"
                          value={editSystemForm.url || ''}
                          onChange={e => setEditSystemForm({...editSystemForm, url: e.target.value})}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600">Description</label>
                        <textarea
                          className="w-full px-2 py-1 border rounded text-xs"
                          value={editSystemForm.description || ''}
                          onChange={e => setEditSystemForm({...editSystemForm, description: e.target.value})}
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2"
                          onClick={() => setEditingSystem(null)}
                        >
                          <X className="w-3 h-3 mr-1"/> Cancel
                        </Button>
                        <Button
                          size="sm"
                          className="h-7 px-2"
                          disabled={updateSystemMutation.isPending}
                          onClick={() => updateSystemMutation.mutate({ id: system.id, data: editSystemForm })}
                        >
                          <Check className="w-3 h-3 mr-1"/> Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 truncate ml-11 cursor-pointer" onClick={() => setSelectedSystem(system.id)}>
                      {system.url}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Tools Viewer */}
        <div className="col-span-2">
          <Card className="h-full min-h-[400px] flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-blue-600" />
                  Exposed Tools
                </CardTitle>
                <CardDescription>
                  {selectedSystem ? 'Capabilities provided by this integration' : 'Select a server to view its tools'}
                </CardDescription>
              </div>
              {selectedSystem && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => discoverMutation.mutate(selectedSystem)}
                  disabled={discoverMutation.isPending}
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${discoverMutation.isPending ? 'animate-spin' : ''}`} />
                  {discoverMutation.isPending ? 'Discovering...' : 'Discover Tools'}
                </Button>
              )}
            </CardHeader>
            <CardContent className="flex-1 p-0 flex flex-col">
              {!selectedSystem ? (
                <div className="flex-1 flex items-center justify-center text-slate-400 p-8 text-center">
                  Select an MCP Server from the list to view the tools it exposes to the Agent.
                </div>
              ) : loadingTools ? (
                <div className="flex-1 p-8 text-center text-slate-500">Loading tools...</div>
              ) : (
                <div className="flex-1 overflow-y-auto">
                  {discoveredTools && (
                    <div className="bg-blue-50 border-b border-blue-100 p-4">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="text-sm font-semibold text-blue-800">Discovered from remote server:</h4>
                        <Button variant="ghost" size="sm" onClick={() => setDiscoveredTools(null)}>Close</Button>
                      </div>
                      <div className="space-y-2">
                        {discoveredTools.map((t, idx) => {
                          const name = String(t.name);
                          const desc = String(t.description || '');
                          const isAlreadyAdded = tools.some(existing => existing.name === name);
                          return (
                            <div key={idx} className="bg-white p-3 rounded border flex justify-between items-center">
                              <div>
                                <div className="font-mono text-sm font-bold">{name}</div>
                                <div className="text-xs text-slate-500">{desc}</div>
                              </div>
                              <Button
                                size="sm"
                                disabled={isAlreadyAdded || addToolMutation.isPending}
                                onClick={() => {
                                  const nameLower = name.toLowerCase();
                                  const descLower = desc.toLowerCase();
                                  const is_destructive = /(delete|remove|drop|truncate|kill|restart|reboot|shutdown|stop|destroy)/.test(nameLower) || /(delete|remove|drop|truncate|kill|restart|reboot|shutdown|stop|destroy)/.test(descLower);
                                  const requires_approval = is_destructive || /(update|modify|change|edit|create|add|insert|upsert|execute|run|apply|start|deploy)/.test(nameLower) || /(update|modify|change|edit|create|add|insert|upsert|execute|run|apply|start|deploy)/.test(descLower);
                                  const category = is_destructive ? 'admin' : (requires_approval ? 'write' : 'read');

                                  addToolMutation.mutate({
                                    systemId: selectedSystem!,
                                    name,
                                    description: desc,
                                    input_schema: (t.inputSchema as Record<string, unknown>) || {},
                                    output_schema: (t.outputSchema as Record<string, unknown>) || undefined,
                                    is_destructive,
                                    requires_approval,
                                    category
                                  });
                                }}
                              >
                                {isAlreadyAdded ? 'Added' : 'Add to DB'}
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="p-4 bg-slate-50 border-b font-semibold text-sm text-slate-700">
                    Saved Tools in OpsNexus
                  </div>
                  <div className="divide-y divide-slate-100">
                    {tools.length === 0 && (
                      <div className="p-8 text-center text-sm text-slate-500">No tools added yet. Discover and add them above.</div>
                    )}
                    {tools.map(tool => (
                      <div key={tool.id} className="p-4 hover:bg-slate-50 transition-colors group">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-bold text-slate-800 font-mono text-sm">{tool.name}</h4>
                          <div className="flex gap-2">
                            <label className="flex items-center gap-1 text-xs text-slate-500 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={tool.requires_approval}
                                onChange={(e) => {
                                  api.mcp.tools.update(tool.id, { requires_approval: e.target.checked })
                                    .then(() => queryClient.invalidateQueries({ queryKey: ['mcp-tools', selectedSystem] }));
                                }}
                              />
                              Requires Approval
                            </label>
                            <label className="flex items-center gap-1 text-xs text-slate-500 cursor-pointer ml-2">
                              <input
                                type="checkbox"
                                checked={tool.is_destructive}
                                onChange={(e) => {
                                  api.mcp.tools.update(tool.id, { is_destructive: e.target.checked })
                                    .then(() => queryClient.invalidateQueries({ queryKey: ['mcp-tools', selectedSystem] }));
                                }}
                              />
                              Destructive
                            </label>
                          </div>
                        </div>
                        <p className="text-sm text-slate-600 mb-3">{tool.description}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-400">Category:</span>
                          <select
                            className="text-xs border rounded p-1"
                            value={tool.category || 'read'}
                            onChange={(e) => {
                              api.mcp.tools.update(tool.id, { category: e.target.value })
                                .then(() => queryClient.invalidateQueries({ queryKey: ['mcp-tools', selectedSystem] }));
                            }}
                          >
                            <option value="read">Read</option>
                            <option value="write">Write</option>
                            <option value="admin">Admin</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
