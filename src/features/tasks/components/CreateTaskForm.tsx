import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { Task } from '../../../types/models';
import { Button } from '../../../components/ui/Button';
import { Play } from 'lucide-react';

export function CreateTaskForm() {
  const [goal, setGoal] = useState('');
  const [agentProfileId, setAgentProfileId] = useState('');
  const [sessionId, setSessionId] = useState('');
  const queryClient = useQueryClient();

  const { data: profiles = [], isLoading: loadingProfiles } = useQuery({
    queryKey: ['agentProfiles'],
    queryFn: api.agentProfiles.list,
  });

  const { data: sessions = [], isLoading: loadingSessions } = useQuery<Task[], Error, string[]>({
    queryKey: ['tasks'],
    queryFn: () => api.tasks.list('BACKGROUND'),
    select: (tasks: Task[]) => {
        const uniqueSessions = new Set(tasks.map(t => t.session_id).filter(Boolean));
        return Array.from(uniqueSessions) as string[];
    }
  });

  const createTask = useMutation({
    mutationFn: async () => {
      if (!goal.trim()) return;
      await api.tasks.submit(goal, {
        agentProfileId: agentProfileId || undefined,
        sessionId: sessionId || undefined
      });
    },
    onSuccess: () => {
      setGoal('');
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createTask.mutate();
  };

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Create New Task</h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Task Goal</label>
          <textarea
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px]"
            placeholder="E.g., Query the latest tickets from JIRA..."
            required
          />
        </div>
        
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Agent Profile (Optional)</label>
            <select
              value={agentProfileId}
              onChange={(e) => setAgentProfileId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loadingProfiles}
            >
              <option value="">-- No Profile (Default) --</option>
              {profiles.map(profile => (
                <option key={profile.id} value={profile.id}>
                  {profile.name}
                </option>
              ))}
            </select>
          </div>
          
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Continue Session (Optional)</label>
            <select
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loadingSessions}
            >
              <option value="">-- New Session --</option>
              {sessions.map((sid: string) => (
                <option key={sid} value={sid}>
                  Session {sid.substring(0, 8)}...
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <Button 
            type="submit" 
            disabled={createTask.isPending || !goal.trim()}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Play className="w-4 h-4" />
            {createTask.isPending ? 'Starting...' : 'Execute Task'}
          </Button>
        </div>
      </form>
    </div>
  );
}
