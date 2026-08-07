import { createRoute } from '@tanstack/react-router'
import { Route as rootRoute } from './__root'
import { CreateTaskForm } from '../features/tasks/components/CreateTaskForm'
import { ExecutionMonitor } from '../features/tasks/components/ExecutionMonitor'

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tasks',
  component: Tasks
})

function Tasks() {
  return (
    <div className="p-6 h-full flex flex-col">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Task Management</h2>
        <p className="text-gray-500 text-sm mt-1">Create and manage background agent tasks.</p>
      </div>
      <CreateTaskForm />
      <ExecutionMonitor />
    </div>
  )
}
