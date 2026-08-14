import { useQuery } from '@tanstack/react-query';
import { Activity, Clock, CheckCircle2, XCircle, AlertCircle, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import { TaskEvent } from '../../types/models';

export function TaskEventsGraph({ taskRunId }: { taskRunId: string }) {
  const { data: events = [], isLoading } = useQuery({
    queryKey: ['taskEvents', taskRunId],
    queryFn: () => api.tasks.events(taskRunId),
    refetchInterval: 3000
  });

  if (isLoading) {
    return <div className="flex items-center justify-center p-6 text-slate-400 text-xs"><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Loading execution events...</div>;
  }

  if (events.length === 0) {
    return <div className="text-center p-4 text-xs text-slate-500">No telemetry events recorded for this task.</div>;
  }

  // Calculate durations
  const timeline: (TaskEvent & { durationMs?: number })[] = [];
  
  for (let i = 0; i < events.length; i++) {
    const event: TaskEvent & { durationMs?: number } = { ...events[i] };
    if (event.eventType === 'step_completed' || event.eventType === 'step_failed') {
      // Find the corresponding step_started event
      const startEvent = [...events].reverse().slice(events.length - i).find(e =>
        e.eventType === 'step_started' && e.emittedBy === event.emittedBy && e.payload?.iteration === event.payload?.iteration
      );
      if (startEvent) {
        event.durationMs = new Date(event.createdAt).getTime() - new Date(startEvent.createdAt).getTime();
      }
    }
    timeline.push(event);
  }

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'started': return <Activity className="w-4 h-4 text-blue-500" />;
      case 'step_started': return <Clock className="w-4 h-4 text-slate-400" />;
      case 'step_completed': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'step_failed': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'hitl_requested': return <AlertCircle className="w-4 h-4 text-orange-500" />;
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-blue-600" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-600" />;
      default: return <Activity className="w-4 h-4 text-slate-400" />;
    }
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  return (
    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
        <Activity className="w-3.5 h-3.5" /> 
        Execution Telemetry & Performance
      </h4>
      <div className="space-y-3 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
        {timeline.map((event) => (
          <div key={event.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
            <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white bg-white text-slate-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
              {getEventIcon(event.eventType)}
            </div>
            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-3 rounded-md shadow-sm border border-slate-100 flex flex-col">
              <div className="flex justify-between items-center mb-1">
                <span className="font-semibold text-slate-700 text-xs">
                  {event.emittedBy || 'system'} <span className="font-normal text-slate-400 text-[10px]">[{event.eventType}]</span>
                </span>
                <time className="text-[10px] text-slate-400 font-mono">{new Date(event.createdAt).toLocaleTimeString([], {hour12: false, hour:'2-digit', minute:'2-digit', second:'2-digit'})}</time>
              </div>
              
              {event.durationMs !== undefined && (
                <div className="text-[10px] text-indigo-600 font-mono mb-2 bg-indigo-50 inline-block px-1.5 py-0.5 rounded border border-indigo-100 self-start">
                  Latency: {formatDuration(event.durationMs)}
                </div>
              )}

              <div className="text-[10px] text-slate-500 font-mono break-all whitespace-pre-wrap max-h-32 overflow-y-auto bg-slate-50 p-2 rounded">
                {JSON.stringify(event.payload, null, 2)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
