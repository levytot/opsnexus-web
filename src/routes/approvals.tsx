import { createFileRoute } from '@tanstack/react-router'
import { ActionApproval } from '../features/approvals/components/ActionApproval'

export const Route = createFileRoute('/approvals')({
  component: Approvals
})

function Approvals() {
  return (
    <div className="p-6">
      <ActionApproval />
    </div>
  )
}
