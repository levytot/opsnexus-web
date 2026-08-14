import { createRoute } from '@tanstack/react-router'
import { Route as rootRoute } from './__root'
import { SopPage } from '../components/sop/SopPage'

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/sop',
  component: SopPage,
})
