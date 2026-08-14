import { createRoute } from '@tanstack/react-router'
import { Route as rootRoute } from './__root'
import { TraceComponent } from '../components/trace/TraceComponent'
import { Activity } from 'lucide-react'

interface TraceSearch {
  taskRunId?: string
  taskId?: string
}

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/trace',
  validateSearch: (search: Record<string, unknown>): TraceSearch => {
    return {
      taskRunId: (search.taskRunId || search.taskId || search.id) as string | undefined,
      taskId: (search.taskId || search.taskRunId || search.id) as string | undefined,
    }
  },
  component: Trace
})

function Trace() {
  const { taskRunId, taskId } = Route.useSearch()
  const effectiveId = taskRunId || taskId

  return (
    <div className="p-6 h-full flex flex-col space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Activity className="w-6 h-6 text-indigo-600" />
          Task Trace
        </h2>
        <p className="text-gray-500 text-sm mt-1">Visualize agent execution workflows and event traces.</p>
      </div>

      <TraceComponent taskRunId={effectiveId} />
    </div>
  )
}
