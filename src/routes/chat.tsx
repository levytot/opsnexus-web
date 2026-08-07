import { createFileRoute } from '@tanstack/react-router'
import { ChatInterface } from '../features/chat/components/ChatInterface'

export const Route = createFileRoute('/chat')({
  component: Chat
})

function Chat() {
  return (
    <div className="h-full p-4 max-w-5xl mx-auto">
      <ChatInterface />
    </div>
  )
}
