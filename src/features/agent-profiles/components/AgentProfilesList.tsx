import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { Button } from '../../../components/ui/Button';
import { Users, Plus, Trash2, Edit, Eye, X } from 'lucide-react';
import { AgentProfile } from '../../../types/models';

export function AgentProfilesList() {
  const [showForm, setShowForm] = useState(false);
  const [editingProfile, setEditingProfile] = useState<AgentProfile | null>(null);
  const [viewingPrompt, setViewingPrompt] = useState<string | null>(null);
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [allowedSystems, setAllowedSystems] = useState<string[]>([]);

  const queryClient = useQueryClient();

  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ['agentProfiles'],
    queryFn: api.agentProfiles.list,
  });

  const { data: systems = [] } = useQuery({
    queryKey: ['mcpSystems'],
    queryFn: api.mcp.systems.list,
  });

  const ensureArray = (val: unknown) => Array.isArray(val) ? val : [];

  const createProfile = useMutation({
    mutationFn: (payload: { name: string, description?: string, systemPrompt: string, allowedMcpSystems: string[] }) => api.agentProfiles.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agentProfiles'] });
      resetForm();
    }
  });

  const updateProfile = useMutation({
    mutationFn: ({ id, payload }: { id: string, payload: { name?: string, description?: string, systemPrompt?: string, allowedMcpSystems?: string[] } }) => api.agentProfiles.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agentProfiles'] });
      resetForm();
    }
  });

  const deleteProfile = useMutation({
    mutationFn: (id: string) => api.agentProfiles.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agentProfiles'] });
    }
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingProfile(null);
    setName('');
    setDescription('');
    setSystemPrompt('');
    setAllowedSystems([]);
  };

  const handleEdit = (profile: AgentProfile) => {
    setEditingProfile(profile);
    setName(profile.name);
    setDescription(profile.description || '');
    setSystemPrompt(profile.systemPrompt);
    setAllowedSystems([...ensureArray(profile.allowedMcpSystems)]);
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name,
      description,
      systemPrompt,
      allowedMcpSystems: allowedSystems
    };

    if (editingProfile) {
      updateProfile.mutate({ id: editingProfile.id, payload });
    } else {
      createProfile.mutate(payload);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Agent Profiles
          </h2>
          <p className="text-gray-500 text-sm mt-1">Manage custom personas and sandbox environments for ReAct Agents.</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2">
          {showForm ? 'Cancel' : <><Plus className="w-4 h-4" /> Create Profile</>}
        </Button>
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-lg font-semibold mb-4">{editingProfile ? 'Edit Profile' : 'New Profile'}</h3>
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
              <Button type="submit" disabled={createProfile.isPending || updateProfile.isPending}>
                {createProfile.isPending || updateProfile.isPending ? 'Saving...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="text-center py-10 text-slate-500">Loading profiles...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {profiles.map(profile => (
            <div key={profile.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
              <div className="px-5 py-4 border-b border-gray-100 flex justify-between items-start bg-slate-50 shrink-0">
                <div>
                  <h3 className="font-bold text-gray-800">{profile.name}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{profile.id}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleEdit(profile)} className="text-slate-400 hover:text-blue-600 transition-colors">
                    <Edit className="w-4 h-4" />
                  </button>
                  <button onClick={() => deleteProfile.mutate(profile.id)} className="text-slate-400 hover:text-red-600 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="p-5 space-y-4 flex flex-col flex-1">
                {profile.description && (
                  <div className="shrink-0">
                    <h4 className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-1">Description</h4>
                    <p className="text-sm text-slate-700">{profile.description}</p>
                  </div>
                )}
                <div className="shrink-0">
                  <h4 className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-1">Allowed Systems</h4>
                  <div className="flex flex-wrap gap-1 min-h-[24px]">
                    {profile.allowedMcpSystems?.length > 0 ? (
                      profile.allowedMcpSystems.map((sys: string) => {
                        const systemName = systems.find(s => s.id === sys)?.displayName || systems.find(s => s.id === sys)?.name || sys;
                        return (
                          <span key={sys} className="text-xs bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded font-mono" title={sys}>
                            {systemName}
                          </span>
                        );
                      })
                    ) : (
                      <span className="text-xs text-slate-400 italic">Global (All Systems)</span>
                    )}
                  </div>
                </div>
                <div className="mt-auto flex flex-col h-full justify-end">
                  <div className="flex items-center justify-between mb-1 shrink-0">
                    <h4 className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">System Prompt</h4>
                    <button
                      onClick={() => setViewingPrompt(profile.systemPrompt)}
                      className="text-[10px] text-blue-600 hover:text-blue-800 flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" /> View
                    </button>
                  </div>
                  <div className="bg-slate-800 text-slate-300 text-xs p-3 rounded font-mono overflow-hidden h-20 text-ellipsis opacity-80 cursor-pointer" onClick={() => setViewingPrompt(profile.systemPrompt)}>
                    {profile.systemPrompt}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewingPrompt && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <Eye className="w-5 h-5 text-blue-600" /> System Prompt
              </h3>
              <button onClick={() => setViewingPrompt(null)} className="p-1 hover:bg-slate-100 rounded-md text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto bg-slate-900 text-slate-300 font-mono text-sm whitespace-pre-wrap flex-1 rounded-b-xl">
              {viewingPrompt}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
