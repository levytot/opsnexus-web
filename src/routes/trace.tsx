import { createRoute } from '@tanstack/react-router'
import { Route as rootRoute } from './__root'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { LangGraphViewer } from '../features/tasks/components/LangGraphViewer'
import { TaskEventsGraph } from '../features/tasks/components/TaskEventsGraph'
import { TraceTaskList } from '../features/trace/components/TraceTaskList'
import { TraceChatList } from '../features/trace/components/TraceChatList'
import { Activity } from 'lucide-react'

interface TraceSearch {
  taskId?: string
}

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/trace',
  validateSearch: (search: Record<string, unknown>): TraceSearch => {
    return {
      taskId: search.taskId as string | undefined,
    }
  },
  component: Trace
})

function Trace() {
  const { taskId } = Route.useSearch()

  const { data: task, isLoading } = useQuery({
    queryKey: ['task', taskId],
    queryFn: () => taskId ? api.tasks.get(taskId) : Promise.reject('No task ID'),
    enabled: !!taskId,
    refetchInterval: 5000 // Poll every 5s for updates
  })

  return (
    <div className="p-6 h-full flex flex-col space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Activity className="w-6 h-6 text-indigo-600" />
          Task Trace
        </h2>
        <p className="text-gray-500 text-sm mt-1">Visualize agent execution workflows and event traces.</p>
      </div>

      {!taskId ? (
        <div className="flex-1 flex items-center justify-center bg-gray-50 rounded-xl border border-gray-200">
          <div className="text-center text-gray-500">
            <Activity className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p>Select a task from the Tasks page to view Trace data.</p>
          </div>
        </div>
      ) : isLoading ? (
        <div className="flex-1 flex items-center justify-center bg-gray-50 rounded-xl border border-gray-200">
          <div className="text-center text-gray-500">Loading task data...</div>
        </div>
      ) : !task ? (
        <div className="flex-1 flex items-center justify-center bg-gray-50 rounded-xl border border-gray-200">
          <div className="text-center text-red-500">Task not found.</div>
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-1 xl:grid-cols-3 gap-6 min-h-[500px]">
          {/* Main LangGraph Visualization */}
          <div className="xl:col-span-2 flex flex-col bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center shrink-0">
              <h3 className="font-semibold text-gray-700 text-sm">Agent Workflow DAG</h3>
              <div className="flex items-center gap-2 text-xs">
                <span className={`px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                  task.status === 'running' ? 'bg-blue-100 text-blue-700' :
                  task.status === 'completed' ? 'bg-green-100 text-green-700' :
                  task.status === 'suspended' ? 'bg-amber-100 text-amber-700' :
                  task.status === 'failed' ? 'bg-red-100 text-red-700' :
                  'bg-gray-100 text-gray-600'
                }`}>
                  {task.status}
                </span>
                <span className="text-gray-400 font-mono">ID: {task.id.split('-')[0]}</span>
              </div>
            </div>
            <div className="flex-1 min-h-[400px]">
              <LangGraphViewer
                executionTrace={task.contextSnapshot?.executionTrace as unknown as import('../types/models').TraceEntry[]}
                status={task.status}
              />
            </div>
          </div>

          {/* Side Panel for Event Details */}
          <div className="xl:col-span-1 flex flex-col gap-6">
             <div className="shrink-0 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
                <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 shrink-0">
                  <h3 className="font-semibold text-gray-700 text-sm">Task Details</h3>
                </div>
                <div className="p-4">
                   <div className="space-y-4">
                     <div>
                       <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Goal / Input</div>
                       <div className="text-sm text-gray-800 break-words">{task.user_input}</div>
                     </div>
                     <div>
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Session Thread</div>
                        <div className="text-sm font-mono text-gray-600 break-all">{task.session_id || 'N/A'}</div>
                     </div>
                   </div>
                </div>
             </div>

            <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col min-h-0">
              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 shrink-0 z-10 relative">
                <h3 className="font-semibold text-gray-700 text-sm">Event Timeline</h3>
              </div>
              <div className="flex-1 p-4 overflow-y-auto max-h-[500px]">
                <TaskEventsGraph taskId={task.id} />
              </div>
           </div>
         </div>
       </div>
     )}

      {/* Task List Section */}
      <div className="mt-8 pt-8 border-t border-gray-200 flex flex-col gap-8">
        <div>
          <h3 className="text-xl font-bold text-gray-800 mb-4">Background Tasks</h3>
          <TraceTaskList currentTaskId={taskId} />
        </div>
        
        <div>
          <h3 className="text-xl font-bold text-gray-800 mb-4">Chat History</h3>
          <TraceChatList currentTaskId={taskId} />
        </div>
      </div>
    </div>
  )
}
