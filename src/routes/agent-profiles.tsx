import { createFileRoute } from '@tanstack/react-router'
import { AgentProfilesList } from '../features/agent-profiles/components/AgentProfilesList'

export const Route = createFileRoute('/agent-profiles')({
  component: AgentProfiles
})

function AgentProfiles() {
  return (
    <div className="p-6">
      <AgentProfilesList />
    </div>
  )
}
