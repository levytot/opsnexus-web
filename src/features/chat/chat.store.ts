import { create } from 'zustand';

export interface Message {
  type: 'user' | 'system';
  id: string;
  text: string;
  timestamp: string;
  status?: 'processing' | 'success' | 'error' | 'pending';
  metadata?: Record<string, unknown>;
}

interface ChatState {
  messages: Message[];
  activeTaskId: string | null;
  sessionId: string;
  isConnected: boolean;
  addMessage: (msg: Message) => void;
  updateMessageStatus: (id: string, status: Message['status'], newText?: string) => void;
  setActiveTask: (id: string | null) => void;
  setConnected: (status: boolean) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  messages: [
    {
      id: '1',
      type: 'system',
      text: 'Hello! I am your OpsNexus AI Assistant. I can help you orchestrate infrastructure, manage incidents, and execute SOPs automatically. How can I help you today?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
  ],
  activeTaskId: null,
  sessionId: crypto.randomUUID(), // Automatically generate a session ID for new chat instances
  isConnected: false,
  
  addMessage: (msg) => set((state) => ({ messages: [...state.messages, msg] })),
  
  updateMessageStatus: (id, status, newText) => set((state) => ({
    messages: state.messages.map((msg) => 
      msg.id === id 
        ? { ...msg, status, ...(newText ? { text: newText } : {}) } 
        : msg
    )
  })),
  
  setActiveTask: (id) => set({ activeTaskId: id }),
  setConnected: (status) => set({ isConnected: status })
}));
