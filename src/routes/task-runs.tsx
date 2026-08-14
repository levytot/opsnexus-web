import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi } from '../features/tasks/tasks.api';
import { useState, useMemo } from 'react';
import { TaskRun } from '../types/models';
import {
  Play, RefreshCw, Activity, ArrowLeft, ExternalLink,
  CheckCircle, AlertCircle, Loader2, Hourglass, ShieldCheck
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { TaskRunDetailsModal } from '../components/task-run/TaskRunDetailsModal';

interface TaskRunsSearch {
  taskId?: string;
}

export const Route = createFileRoute('/task-runs')({
  validateSearch: (search: Record<string, unknown>): TaskRunsSearch => {
    return {
      taskId: search.taskId as string | undefined,
    };
  },
  component: TaskRunsPage,
});

function TaskRunsPage() {
  const { taskId } = Route.useSearch() as TaskRunsSearch;
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // Fetch static task/blueprint definition if taskId is present
  const { data: taskBlueprint } = useQuery({
    queryKey: ['task-blueprint', taskId],
    queryFn: () => taskId ? tasksApi.getTask(taskId) : Promise.resolve(null),
    enabled: !!taskId,
  });

  // Fetch all execution runs
  const { data: runs = [], isLoading, refetch, isFetching } = useQuery<TaskRun[]>({
    queryKey: ['task-runs'],
    queryFn: () => tasksApi.list(),
    refetchInterval: 10000, // Auto-refresh runs list
  });

  // Filter runs by selected task blueprint ID if present
  const filteredRuns = useMemo(() => {
    let result = runs;
    if (taskId) {
      result = result.filter(r =>
        r.taskId === taskId ||
        r.sopTemplateId === taskId ||
        r.parentRunId === taskId ||
        r.matched_sop_id === taskId
      );
    }
    if (filterStatus !== 'all') {
      result = result.filter(r => r.status === filterStatus);
    }
    return result;
  }, [runs, taskId, filterStatus]);

  // Mutation to re-trigger / retry run
  const retryMutation = useMutation({
    mutationFn: async (goal: string) => {
      return tasksApi.submit(goal, {
        taskId: taskId || undefined,
        origin: 'manual'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-runs'] });
      alert('Triggered a new execution run successfully!');
    },
    onError: (err: Error) => {
      alert(`Failed to trigger execution run: ${err.message}`);
    }
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-1">
            <Link to="/tasks" className="hover:text-indigo-600 transition-colors flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Task Mgmt
            </Link>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-6 h-6 text-indigo-600 animate-pulse" />
            {taskBlueprint ? `Execution Runs: ${taskBlueprint.name}` : 'Execution Runs History'}
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            {taskBlueprint 
              ? `Showing execution sessions specifically triggered for the "${taskBlueprint.name}" blueprint.`
              : 'Showing all active and historical agent execution sessions across the platform.'
            }
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {taskBlueprint && (
            <Button
              className="bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5"
              onClick={() => retryMutation.mutate(`Execute Task: ${taskBlueprint.name}`)}
              disabled={retryMutation.isPending}
            >
              <Play className="w-4 h-4 fill-current" />
              Trigger Run
            </Button>
          )}
        </div>
      </div>

      {/* Filter and stats panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row justify-between items-center gap-4 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {['all', 'running', 'completed', 'suspended', 'failed', 'pending'].map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                filterStatus === status
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {status.toUpperCase()} ({
                status === 'all'
                  ? (taskId ? runs.filter((r: TaskRun) => r.taskId === taskId || r.sopTemplateId === taskId || r.parentRunId === taskId || r.matched_sop_id === taskId).length : runs.length)
                  : (taskId ? runs.filter((r: TaskRun) => (r.taskId === taskId || r.sopTemplateId === taskId || r.parentRunId === taskId || r.matched_sop_id === taskId) && r.status === status).length : runs.filter((r: TaskRun) => r.status === status).length)
              })
            </button>
          ))}
        </div>

        {taskBlueprint && (
          <div className="text-xs text-slate-400 font-medium">
            Blueprint ID: <span className="font-mono bg-slate-100 text-slate-600 px-2 py-1 rounded select-all">{taskBlueprint.id}</span>
          </div>
        )}
      </div>

      {/* Main Runs List Table */}
      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
          <span>Loading execution runs history...</span>
        </div>
      ) : filteredRuns.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center text-slate-500">
          <Activity className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-slate-700 font-semibold text-lg">No Execution Runs Found</h3>
          <p className="text-slate-400 text-sm mt-1">
            {filterStatus !== 'all' 
              ? `There are no runs with status "${filterStatus}" currently.`
              : 'This task blueprint has not been triggered yet. Click "Trigger Run" above to execute it.'
            }
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-700 text-xs font-semibold uppercase tracking-wider">
                  <th className="px-6 py-4">Session Run / ID</th>
                  <th className="px-6 py-4">Goal / Inputs</th>
                  <th className="px-6 py-4">Mode / Origin</th>
                  <th className="px-6 py-4">Execution Status</th>
                  <th className="px-6 py-4">Metrics</th>
                  <th className="px-6 py-4">Started At</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {filteredRuns.map((run) => (
                  <tr key={run.id} className="hover:bg-slate-50/50 transition-colors">
                    {/* Session ID */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-900 font-mono text-xs">
                          {run.id.split('-')[0]}...
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {run.id}
                        </span>
                      </div>
                    </td>

                    {/* Goal / User Input */}
                    <td className="px-6 py-4 max-w-sm">
                      <div className="flex flex-col">
                        <span className="text-slate-800 font-medium line-clamp-2" title={run.user_input}>
                          {run.user_input}
                        </span>
                        {run.result && (
                          <span className="text-[11px] text-slate-400 mt-1 line-clamp-1 italic font-mono bg-slate-50 px-1 py-0.5 rounded border border-slate-100">
                            Result: {typeof run.result === 'string' ? run.result : JSON.stringify(run.result)}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Mode / Origin */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="font-mono text-[10px] uppercase">
                          {run.execution_mode || 'autonomous'}
                        </Badge>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="flex items-center gap-1.5">
                        {run.status === 'completed' && <CheckCircle className="w-4 h-4 text-emerald-500" />}
                        {run.status === 'failed' && <AlertCircle className="w-4 h-4 text-red-500" />}
                        {run.status === 'suspended' && <ShieldCheck className="w-4 h-4 text-amber-500" />}
                        {run.status === 'running' && <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />}
                        {run.status === 'pending' && <Hourglass className="w-4 h-4 text-slate-400 animate-pulse" />}
                        
                        <span className={`text-xs font-bold uppercase tracking-wide ${
                          run.status === 'running' ? 'text-blue-600' :
                          run.status === 'completed' ? 'text-emerald-600' :
                          run.status === 'suspended' ? 'text-amber-600' :
                          run.status === 'failed' ? 'text-red-600' :
                          'text-slate-500'
                        }`}>
                          {run.status}
                        </span>
                      </span>
                    </td>

                    {/* Metrics / Progress */}
                    <td className="px-6 py-4 whitespace-nowrap text-xs font-mono">
                      <div className="flex flex-col gap-0.5 text-slate-500">
                        <div>Steps: <span className="text-slate-800 font-semibold">{run.completed_steps || 0}/{run.total_steps || 0}</span></div>
                        <div>Iter: <span className="text-slate-800 font-semibold">{run.iteration_count || 0}</span></div>
                        {(run.error_count || 0) > 0 && <div className="text-red-500 font-bold">Errors: {run.error_count}</div>}
                      </div>
                    </td>

                    {/* Started At */}
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500">
                      {run.created_at
                        ? new Date(run.created_at || '').toLocaleString()
                        : ''
                      }
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            setSelectedRunId(run.id);
                            setIsDetailsOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-50 text-slate-700 hover:bg-slate-100 font-semibold text-xs rounded-lg border border-slate-200 transition-all shadow-sm"
                        >
                          View Details
                        </button>
                        <Link
                          to="/trace"
                          search={{ taskId: run.id }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold text-xs rounded-lg border border-indigo-100 transition-all shadow-sm"
                        >
                          Visual Trace
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <TaskRunDetailsModal
        isOpen={isDetailsOpen}
        onClose={() => {
          setIsDetailsOpen(false);
          setSelectedRunId(null);
        }}
        runId={selectedRunId}
      />
    </div>
  );
}
