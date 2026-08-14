import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Activity, MessageSquare, Box, GitCommitHorizontal, RefreshCw, Activity as ActivityIcon } from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { api } from '../../lib/api';
import { TaskRun } from '../../types/models';

export function ExecutionMonitor() {
  const queryClient = useQueryClient();

  const { data: flatTasks = [], isLoading } = useQuery<TaskRun[]>({
    queryKey: ['tasks', 'BACKGROUND'],
    queryFn: () => api.tasks.list('BACKGROUND'),
    refetchInterval: 60000 // Poll every 5s - temporarily disabled
  });

  // Group tasks by session
  const sessions = useMemo(() => {
    const groups = new Map<string, TaskRun[]>();
    
    flatTasks.forEach(task => {
      // If it doesn't have a session, treat its own ID as the session group
      const groupId = task.session_id || task.id;
      if (!groups.has(groupId)) {
        groups.set(groupId, []);
      }
      groups.get(groupId)!.push(task);
    });

    // Convert map to array and sort tasks within each group chronologically (oldest first)
    // Then sort groups by the latest activity
    return Array.from(groups.entries())
      .map(([id, tasks]) => ({
        id,
        tasks: tasks.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
        latestUpdate: Math.max(...tasks.map(t => new Date(t.updated_at).getTime()))
      }))
      .sort((a, b) => b.latestUpdate - a.latestUpdate);
  }, [flatTasks]);

  const retryMutation = useMutation({
    mutationFn: async (task: TaskRun) => {
      // Create a new task with the same goal and session id to "retry" it
      await api.tasks.submit(task.user_input, {
        sessionId: task.session_id,
        taskType: 'BACKGROUND'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });
  
  const navigate = useNavigate();

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex justify-between items-center shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Task Execution Details</h2>
          <p className="text-gray-500 text-sm mt-1">Real-time observability dashboard for Agent sessions and workflows.</p>
        </div>
      </div>

      <div className="flex flex-1 gap-6 min-h-0">
        <div className="flex-1 overflow-y-auto pr-2 space-y-8">
          {isLoading ? (
            <div className="text-center py-10 text-slate-500">Loading execution threads...</div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-10 text-slate-500">No active execution threads found.</div>
          ) : (
            sessions.map(session => (
              <div key={session.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="bg-slate-800 px-4 py-3 border-b border-slate-700 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-slate-300" />
                    <h3 className="text-sm font-semibold text-white">
                      Session Thread
                    </h3>
                    <span className="text-xs text-slate-400 ml-2 font-mono">{session.id.split('-')[0]}</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {session.tasks.length} task{session.tasks.length > 1 ? 's' : ''} in thread
                  </div>
                </div>

                <div className="p-1 space-y-1">
                  {session.tasks.map((task, index) => (
                    <div key={task.id} className="p-4 bg-white border border-gray-100 rounded-lg hover:border-blue-100 transition-colors">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-start gap-3">
                          <div className="mt-1">
                            {index === 0 ? (
                              <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                                <Box className="w-3 h-3" />
                              </div>
                            ) : (
                              <div className="w-6 h-6 flex items-center justify-center text-slate-300 relative">
                                <div className="absolute top-[-24px] bottom-full w-px bg-slate-200 -z-10" />
                                <GitCommitHorizontal className="w-4 h-4" />
                              </div>
                            )}
                          </div>
                          <div>
                            <h4 className="text-md font-medium text-gray-800 break-words">{task.user_input || task.goal}</h4>
                            <div className="flex items-center gap-3 mt-1.5 text-[11px] text-gray-500">
                              <span className="font-mono bg-slate-100 px-1.5 rounded">{task.id.split('-')[0]}</span>
                              <span className="font-medium bg-slate-50 px-1.5 border border-slate-200 rounded">{task.execution_mode}</span>
                              <span className="text-slate-400">{new Date(task.createdAt || '').toLocaleTimeString()}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => navigate({ to: '/trace', search: { taskId: task.id } })}
                            title="View Trace Data"
                            className="p-1.5 rounded-md transition-colors mr-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                          >
                            <ActivityIcon className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => retryMutation.mutate(task)}
                            disabled={retryMutation.isPending || task.status === 'running'}
                            title="Retry task"
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed mr-1"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${retryMutation.isPending && retryMutation.variables?.id === task.id ? 'animate-spin text-blue-600' : ''}`} />
                          </button>

                          {task.status === 'running' && <Activity className="w-3 h-3 text-blue-600 animate-pulse" />}
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                            task.status === 'running' ? 'bg-blue-100 text-blue-700' :
                            task.status === 'completed' ? 'bg-green-100 text-green-700' :
                            task.status === 'suspended' ? 'bg-amber-100 text-amber-700' :
                            task.status === 'failed' ? 'bg-red-100 text-red-700' :
                            'bg-gray-100 text-gray-600'
                          }`}>
                            {task.status}
                          </span>
                        </div>
                      </div>

                      {/* Execution Trace View */}
                      {task.contextSnapshot?.executionTrace && task.contextSnapshot.executionTrace.length > 0 ? (
                        <div className="mt-4 pl-9 space-y-3">
                          <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Execution Trace</h5>
                          {task.contextSnapshot.executionTrace.map((trace, idx: number) => (
                            <div key={idx} className="relative pl-4 border-l-2 border-slate-100">
                              {trace.thought && (
                                <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded mb-2 italic border border-slate-100 whitespace-pre-wrap">
                                  " {trace.thought} "
                                </div>
                              )}
                              {trace.toolCalled && (
                                <div className="bg-white border border-blue-100 rounded shadow-sm overflow-hidden text-xs">
                                  <div className="bg-blue-50/50 px-3 py-1.5 border-b border-blue-100 flex items-center justify-between">
                                    <div className="font-mono font-medium text-blue-700">{trace.toolCalled}</div>
                                    <div className="text-slate-400 text-[10px]">Iter {trace.iteration}</div>
                                  </div>
                                  {trace.toolArgs && Object.keys(trace.toolArgs).length > 0 && (
                                    <div className="px-3 py-2 border-b border-slate-50 font-mono text-[10px] text-slate-500 bg-slate-50/30 break-all whitespace-pre-wrap">
                                      {JSON.stringify(trace.toolArgs, null, 2)}
                                    </div>
                                  )}
                                  {trace.toolResult && (
                                    <div className="px-3 py-2 text-slate-600 max-h-[400px] overflow-y-auto whitespace-pre-wrap break-all font-mono text-[11px]">
                                      {trace.toolResult}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : null}

                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
