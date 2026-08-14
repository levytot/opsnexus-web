import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useNavigate } from '@tanstack/react-router';
import { Activity, Clock } from 'lucide-react';
import { TaskRun } from '../../types/models';

export function TraceTaskList({ currentTaskId }: { currentTaskId?: string }) {
  const { data: tasks = [], isLoading } = useQuery<TaskRun[]>({
    queryKey: ['tasks', 'BACKGROUND'],
    queryFn: () => api.tasks.list('BACKGROUND'),
    refetchInterval: 15000 // Refresh list periodically
  });

  const navigate = useNavigate();
  const [showAll, setShowAll] = useState(false);

  const displayedTasks = showAll ? tasks : tasks.slice(0, 10);

  if (isLoading) {
    return <div className="p-8 text-center text-gray-500">Loading tasks...</div>;
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Task ID</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Session</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Input / Goal</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
              <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {displayedTasks.map((task) => (
              <tr key={task.id} className={`hover:bg-gray-50 transition-colors ${currentTaskId === task.id ? 'bg-indigo-50/40' : ''}`}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500">
                  {task.id.split('-')[0]}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500">
                  {task.session_id ? task.session_id.split('-')[0] : '-'}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900 max-w-md truncate" title={task.user_input || task.goal}>
                  {task.user_input || task.goal}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2.5 py-1 inline-flex text-[10px] leading-4 font-bold uppercase tracking-wider rounded-full ${
                    task.status === 'running' ? 'bg-blue-100 text-blue-800' :
                    task.status === 'completed' ? 'bg-green-100 text-green-800' :
                    task.status === 'suspended' ? 'bg-amber-100 text-amber-800' :
                    task.status === 'failed' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {task.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                    {task.created_at ? new Date(task.created_at || '').toLocaleString(undefined, {
                      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                    }) : ''}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => navigate({ to: '/trace', search: { taskId: task.id } })}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 border border-transparent text-xs font-medium rounded-md transition-colors ${
                      currentTaskId === task.id
                        ? 'text-indigo-700 bg-indigo-100 cursor-default'
                        : 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100'
                    }`}
                    disabled={currentTaskId === task.id}
                  >
                    <Activity className="w-3.5 h-3.5" />
                    {currentTaskId === task.id ? 'Viewing' : 'View Data'}
                  </button>
                </td>
              </tr>
            ))}
            {tasks.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-gray-500">
                  <Activity className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                  <p>No monitoring tasks found.</p>
                </td>
              </tr>
            )}
            {!showAll && tasks.length > 10 && (
              <tr>
                <td colSpan={6} className="px-6 py-4 text-center">
                  <button
                    onClick={() => setShowAll(true)}
                    className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                  >
                    Show more...
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
