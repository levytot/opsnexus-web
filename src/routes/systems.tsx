import { createFileRoute } from '@tanstack/react-router'
import { MCPSystemsList } from '../components/system/MCPSystemsList'

export const Route = createFileRoute('/systems')({
  component: Systems
})

function Systems() {
  return (
    <div className="p-6">
      <MCPSystemsList />
    </div>
  )
}
