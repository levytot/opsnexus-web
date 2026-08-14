import { createRoute } from '@tanstack/react-router'
import { Route as rootRoute } from './__root'
import { TasksList } from '../components/tasks/TasksList'

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tasks',
  component: Tasks
})

function Tasks() {
  return (
    <TasksList />
  )
}
