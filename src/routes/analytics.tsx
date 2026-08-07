import { createRoute } from '@tanstack/react-router'
import { Route as rootRoute } from './__root'

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/analytics',
  component: AnalyticsPage,
})

function AnalyticsPage() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-zinc-500 py-12">
      <h2 className="text-xl font-medium text-zinc-800 mb-2">Analytics</h2>
      <p>The analytics dashboard is currently under construction.</p>
    </div>
  )
}
