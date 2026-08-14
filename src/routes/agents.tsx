import { createFileRoute } from '@tanstack/react-router'
import { AgentsList } from '../components/agents/AgentsList'

export const Route = createFileRoute('/agents')({
  component: Agents
})

function Agents() {
  return (
    <div className="p-6">
      <AgentsList />
    </div>
  )
}
