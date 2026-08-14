import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Clock, Activity, Loader2, ChevronDown } from 'lucide-react';
import { useChatStore, Message } from '../../features/chat/chat.store';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { api } from '../../lib/api';
import { useQuery } from '@tanstack/react-query';
import { TaskRun } from '../../types/models';

interface SystemMessage {
  type: 'system';
  id: string;
  timestamp: string;
  status: 'processing' | 'success' | 'error' | 'pending';
  text: string;
  metadata?: {
    confidence?: number;
    mode?: string;
    matchedSop?: string;
    intent?: string;
    taskId?: string;
  };
}

export function ChatInterface() {
  const { messages, isConnected, sessionId, addMessage, updateMessageStatus, setActiveTask } = useChatStore();
  const [inputValue, setInputValue] = useState('');
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { data: agentProfiles = [] } = useQuery({
    queryKey: ['agentProfiles'],
    queryFn: () => api.agents.list(),
  });

  const { data: approvals = [], refetch: refetchApprovals } = useQuery({
    queryKey: ['approvals'],
    queryFn: api.approvals.list,
    refetchInterval: 3000 // Poll for approvals periodically in chat
  });

  useEffect(() => {
    if (agentProfiles.length > 0 && !selectedProfileId) {
      setSelectedProfileId(agentProfiles[0].id);
    }
  }, [agentProfiles, selectedProfileId]);

  const activeTaskId = useChatStore(state => state.activeTaskId);
  
  const activeTaskApprovals = approvals.filter(a =>
    activeTaskId && a.task_id === activeTaskId && a.status === 'pending'
  );

  const { data: activeTask } = useQuery<TaskRun | null>({
    queryKey: ['task', activeTaskId],
    queryFn: () => activeTaskId ? api.tasks.get(activeTaskId) : null,
    enabled: !!activeTaskId,
    refetchInterval: (query) => {
      const state = query.state.data?.status?.toUpperCase();
      return state === 'COMPLETED' || state === 'FAILED' ? false : 2000;
    }
  });

  useEffect(() => {
    if (activeTask) {
      const systemMsg = messages.find(m => m.metadata?.taskId === activeTask.id);
      if (!systemMsg) return;

      const status = activeTask.status?.toUpperCase();

      if (status === 'COMPLETED' && systemMsg.status !== 'success') {
        let aiResponseText = 'Task completed successfully.';
        
        // Handle string results directly (which is common for final_output)
        if (typeof activeTask.result === 'string') {
          try {
            // Attempt to parse if it's a JSON stringified array
            const parsed = JSON.parse(activeTask.result);
            if (Array.isArray(parsed)) {
              activeTask.result = parsed;
            } else if (parsed && typeof parsed === 'object') {
              aiResponseText = parsed.content || parsed.text || parsed.output || JSON.stringify(parsed);
            } else {
              aiResponseText = activeTask.result;
            }
          } catch {
            // It's just a raw string
            aiResponseText = activeTask.result;
          }
        } else if (activeTask.result && typeof activeTask.result === 'object' && !Array.isArray(activeTask.result)) {
           aiResponseText = activeTask.result.content || activeTask.result.text || activeTask.result.output || JSON.stringify(activeTask.result);
        }

        if (Array.isArray(activeTask.result)) {
          // Attempt to extract the last AI message from the LangChain messages array
          const aiMessages = activeTask.result.filter((m: unknown) => {
            const msg = m as Record<string, unknown>;
            const kwargs = msg?.kwargs as Record<string, unknown> | undefined;
            const idArray = msg?.id as string[] | undefined;
            return (idArray && Array.isArray(idArray) && idArray[idArray.length-1] === 'AIMessage') ||
                   msg?.type === 'ai' ||
                   kwargs?.type === 'ai' ||
                   msg?.role === 'ai';
          });
          const lastAiMsg = aiMessages[aiMessages.length - 1];
          
          if (lastAiMsg) {
             aiResponseText = lastAiMsg.content || lastAiMsg.kwargs?.content || lastAiMsg.text || aiResponseText;
          } else {
             // Fallback if we can't find an AI message type, just get the very last message
             const veryLast = activeTask.result[activeTask.result.length - 1];
             if (veryLast) {
               aiResponseText = typeof veryLast === 'string' ? veryLast : (veryLast.content || veryLast.kwargs?.content || veryLast.text || JSON.stringify(veryLast));
             }
          }
        }
        updateMessageStatus(systemMsg.id, 'success', aiResponseText);
        setActiveTask(null); // Clear active task since it's done
      } else if (status === 'FAILED' && systemMsg.status !== 'error') {
        let errorText = 'Task failed: Unknown error occurred.';
        
        if (typeof activeTask.result === 'string') {
           errorText = activeTask.result;
        } else if (activeTask.result && typeof activeTask.result === 'object') {
           errorText = activeTask.result.error || activeTask.result.reason || JSON.stringify(activeTask.result);
        }
        
        updateMessageStatus(systemMsg.id, 'error', errorText);
        setActiveTask(null);
      } else if (status === 'SUSPENDED' && systemMsg.status !== 'pending') {
        updateMessageStatus(systemMsg.id, 'pending', 'Task suspended, awaiting approval...');
      }
    }
  }, [activeTask, messages, updateMessageStatus, setActiveTask]);

  const handleDecision = async (approvalId: string, tenantId: string, approved: boolean) => {
    try {
      await api.approvals.decide(approvalId, { tenantId, approved, reason: approved ? 'Approved via chat' : 'Rejected via chat' });
      refetchApprovals();
    } catch (error) {
      console.error('Failed to submit decision', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    const userMessageId = Date.now().toString();
    const systemMessageId = (Date.now() + 1).toString();
    const currentInput = inputValue;

    addMessage({
      type: 'user',
      id: userMessageId,
      text: currentInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });

    setInputValue('');

    const sysMsg: SystemMessage = {
      type: 'system',
      id: systemMessageId,
      text: "Analyzing request...",
      status: 'processing',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    addMessage(sysMsg);

    try {
      const res = await api.tasks.submit(currentInput, {
        agentProfileId: selectedProfileId || undefined,
        taskType: 'CHAT',
        sessionId: sessionId
      });
      setActiveTask(res.taskId);
      
      updateMessageStatus(systemMessageId, 'processing', `Task ${res.taskId} started. Analyzing intent...`);
      // Important: Add taskId to metadata so the polling useEffect can find it
      useChatStore.setState(state => ({
        messages: state.messages.map(m => m.id === systemMessageId ? { ...m, metadata: { taskId: res.taskId } } : m)
      }));
    } catch {
      updateMessageStatus(systemMessageId, 'error', 'Failed to submit task to platform.');
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex h-full flex-col bg-white rounded-xl shadow-sm border border-slate-200">
      {/* Chat Header */}
      <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 rounded-t-xl shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-blue-100 p-2 rounded-lg">
            <Bot className="text-blue-600 w-5 h-5" />
          </div>
          <div>
            <h2 className="font-semibold text-slate-800">OpsNexus Agent</h2>
            <p className="text-xs text-slate-500">Multimodal Operations Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={isConnected ? "success" : "secondary"}>
            <Activity className="w-3 h-3 mr-1" />
            {isConnected ? 'Connected' : 'Connecting...'}
          </Badge>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 p-6 overflow-y-auto bg-slate-50/30 space-y-6">
        {messages.map((msg: Message, idx: number) => (
          <div key={msg.id || idx} className={`flex gap-4 ${msg.type === 'user' ? 'flex-row-reverse' : ''}`}>
            {msg.type === 'system' ? (
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 border border-blue-200">
                <Bot className="w-4 h-4 text-blue-600" />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center shrink-0 border border-slate-300">
                <User className="w-4 h-4 text-slate-500" />
              </div>
            )}
            
            <div className={`max-w-[80%] flex flex-col ${msg.type === 'user' ? 'items-end' : 'items-start'}`}>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-slate-500">{msg.type === 'user' ? 'You' : 'OpsNexus'}</span>
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {msg.timestamp}
                </span>
              </div>
              
              <div className={`p-3.5 rounded-2xl whitespace-pre-wrap ${
                msg.type === 'user' 
                  ? 'bg-blue-600 text-white rounded-tr-sm shadow-sm' 
                  : msg.status === 'error'
                    ? 'bg-red-50 border border-red-200 text-red-800 rounded-tl-sm shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-sm'
              }`}>
                {msg.text}
                
                {msg.type === 'system' && (msg.status === 'processing' || msg.status === 'pending') && (
                  <div className={`mt-3 flex items-center gap-2 text-sm font-medium p-2 rounded-lg border ${msg.status === 'pending' ? 'bg-orange-50 text-orange-600 border-orange-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                    {msg.status === 'processing' && <Loader2 className="w-4 h-4 animate-spin" />}
                    {msg.status === 'pending' ? 'Awaiting human approval...' : 'Executing workflow...'}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        
        {activeTaskApprovals.map(approval => (
          <div key={approval.id} className="flex gap-4">
            <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center shrink-0 border border-orange-200">
              <Bot className="w-4 h-4 text-orange-600" />
            </div>
            <div className="max-w-[85%] flex flex-col items-start">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-slate-500">OpsNexus (Action Required)</span>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-orange-200 text-slate-800 rounded-tl-sm shadow-sm flex flex-col gap-3 w-full">
                <div>
                  <p className="text-sm font-medium mb-1">I need your approval to execute a high-risk action:</p>
                  <p className="text-sm text-slate-600 font-mono bg-slate-50 p-2 rounded border border-slate-100">{approval.trigger_tool || approval.trigger_node}</p>
                </div>
                <div className="text-xs text-orange-600 bg-orange-50 p-2 rounded border border-orange-100">
                  <span className="font-semibold">Reason:</span> {approval.guard_reason}
                </div>
                
                <div className="bg-slate-50 p-2 rounded text-xs font-mono overflow-x-auto border border-slate-100">
                  <pre>{JSON.stringify(approval.requested_args, null, 2)}</pre>
                </div>

                <div className="flex gap-2 mt-2">
                  <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleDecision(approval.id, approval.tenant_id, false)}>
                    Reject
                  </Button>
                  <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => handleDecision(approval.id, approval.tenant_id, true)}>
                    Approve
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-slate-100 bg-white rounded-b-xl shrink-0">
        <div className="mb-3 flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Agent Profile:</span>
          <div className="relative">
            <select
              className="appearance-none bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-md py-1.5 pl-3 pr-8 focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={selectedProfileId}
              onChange={(e) => setSelectedProfileId(e.target.value)}
            >
              <option value="">Default Profile</option>
              {agentProfiles.map(profile => (
                <option key={profile.id} value={profile.id}>{profile.name}</option>
              ))}
            </select>
            <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
        <form onSubmit={handleSubmit} className="flex gap-3">
          <Input
            value={inputValue}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInputValue(e.target.value)}
            placeholder="Describe your operations intent... (e.g. 'Restart the payment-service pod in production')"
            className="flex-1"
          />
          <Button type="submit" disabled={!inputValue.trim()}>
            <Send className="w-4 h-4 mr-2" />
            Send
          </Button>
        </form>
        <div className="mt-2 text-center">
          <span className="text-[10px] text-slate-400">Powered by OpsNexus Reasoning Engine</span>
        </div>
      </div>
    </div>
  );
}
