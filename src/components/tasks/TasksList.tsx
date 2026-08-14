import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ListTodo, RefreshCw, Sparkles, CheckCircle, Play, History, Settings } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { tasksApi } from '../../features/tasks/tasks.api';
import { Task } from '../../types/models';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { TaskModal } from './TaskModal';
import { api } from '../../lib/api';

export function TasksList() {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  
  const { data: tasks = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => tasksApi.listTasks(),
  });

  const filtered = tasks.filter(d =>
    (d.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (d.description && d.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ListTodo className="w-6 h-6 text-indigo-500" />
            Task Management
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Define declarative blueprints and monitor background execution runs for AI orchestration.
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
            onClick={() => {
              setSelectedTask(null);
              setIsModalOpen(true);
            }}
          >
            + New Task
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-slate-200">
        <input
          type="text"
          placeholder="Search tasks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-slate-400">Loading tasks...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
          <ListTodo className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-slate-600 font-medium text-lg">No Tasks Found</h3>
          <p className="text-slate-400 text-sm mt-1">Create standard blueprints to enable precise AI execution.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-700 text-xs font-semibold uppercase tracking-wider">
                  <th className="px-6 py-4">Name / Blueprint</th>
                  <th className="px-6 py-4">Objective / Description</th>
                  <th className="px-6 py-4">Mode / Risk</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {filtered.map((sop: Task) => (
                  <tr key={sop.id} className="hover:bg-slate-50/50 transition-colors">
                    {/* Name */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-900 text-sm">
                            {sop.name || 'Unnamed Task'}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            ID: {sop.id ? (typeof sop.id === 'string' && sop.id.includes('-') ? sop.id.split('-')[0] : String(sop.id)) : 'N/A'}...
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Objective / Description */}
                    <td className="px-6 py-4 max-w-xs">
                      <div className="flex flex-col">
                        <span className="text-slate-800 font-medium line-clamp-1">
                          {sop.objective || 'No Objective'}
                        </span>
                        {sop.description && (
                          <span className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                            {sop.description}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Mode / Risk */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="font-mono text-[10px] uppercase">
                          {sop.executionMode || 'pending'}
                        </Badge>
                        <Badge variant={sop.riskLevel === 'HIGH' || sop.riskLevel === 'CRITICAL' ? 'destructive' : 'secondary'}>
                          {sop.riskLevel}
                        </Badge>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-xs font-semibold text-slate-700">Active</span>
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs text-emerald-600 hover:text-emerald-700 flex items-center gap-1 border-emerald-200 hover:bg-emerald-50"
                          onClick={() => {
                            api.tasks.submit("", { taskId: sop.id, origin: 'manual' })
                              .then(() => alert(`Triggered Task Task: ${sop.name}`))
                              .catch(e => alert(`Failed to trigger Task Task: ${e.message}`));
                          }}
                        >
                          <Play className="w-3 h-3 fill-current" />
                          Run
                        </Button>

                        <Link
                          to="/task-runs"
                          search={{ taskId: sop.id }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-50 text-slate-700 hover:bg-slate-100 font-semibold text-xs rounded-lg border border-slate-200 transition-all shadow-sm"
                        >
                          <History className="w-3 h-3" />
                          Runs
                        </Link>

                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                          onClick={() => {
                            setSelectedTask(sop);
                            setIsModalOpen(true);
                          }}
                        >
                          <Settings className="w-3 h-3" />
                          Edit
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <TaskModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedTask(null);
        }}
        Task={selectedTask}
      />
    </div>
  );
}
