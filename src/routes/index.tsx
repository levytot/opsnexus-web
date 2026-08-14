import { createRoute } from '@tanstack/react-router'
import { Route as rootRoute } from './__root'
import { Dashboard } from '../components/dashboard/Dashboard'

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: () => (
    <div className="p-6 h-full overflow-y-auto bg-slate-50/50">
      <Dashboard />
    </div>
  ),
})
