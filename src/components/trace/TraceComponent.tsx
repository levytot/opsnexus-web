import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { LangGraphViewer } from './LangGraphViewer'
import { TaskEventsGraph } from './TaskEventsGraph'
import {
  Activity, CheckCircle,
  AlertCircle, Loader2, Hourglass, ShieldCheck
} from 'lucide-react'
import { Badge } from '../ui/Badge'

interface TraceComponentProps {
  taskRunId?: string
}

export function TraceComponent({ taskRunId }: TraceComponentProps) {
  // Try finding by runId first (using api.tasks.get(runId))
  const { data: taskRun, isLoading } = useQuery<import('../../types/models').TaskRun | null>({
    queryKey: ['taskRun', taskRunId],
    queryFn: async () => {
      if (!taskRunId) return null;
      try {
        // Try direct fetch (treat taskRunId as execution runId)
        return await api.tasks.get(taskRunId);
      } catch (err) {
        // If that fails, query all runs and filter for the latest run associated with this blueprint taskRunId
        try {
          const runs = await api.tasks.list();
          const matched = runs.filter(r => 
            r.id === taskRunId
          );
          if (matched.length > 0) {
            // Sort by createdAt descending to get the newest run
            matched.sort((a, b) => new Date(b.createdAt || b.created_at || 0).getTime() - new Date(a.createdAt || a.created_at || 0).getTime());
            return matched[0];
          }
        } catch (e) {
          console.error(e);
        }
        throw err;
      }
    },
    enabled: !!taskRunId,
    refetchInterval: 5000 // Poll every 5s for updates
  })

  if (!taskRunId) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 rounded-xl border border-gray-200 min-h-[400px]">
        <div className="text-center text-gray-500">
          <Activity className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p>Select a task from the Tasks page to view Trace data.</p>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 rounded-xl border border-gray-200 min-h-[400px]">
        <div className="text-center text-gray-500">Loading task data...</div>
      </div>
    )
  }

  if (!taskRun) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 rounded-xl border border-gray-200 min-h-[400px]">
        <div className="text-center text-red-500">Task Run not found.</div>
      </div>
    )
  }

  const run = taskRun as import('../../types/models').TaskRun;
  
  // Fallback to construct trace entries from runs.events (telemetry events) if executionTrace is empty/missing
  const executionTrace = (() => {
    if (run.contextSnapshot?.executionTrace && run.contextSnapshot.executionTrace.length > 0) {
      return run.contextSnapshot.executionTrace as import('../../types/models').TraceEntry[];
    }
    if (run.events && run.events.length > 0) {
      // Filter events and convert them into TraceEntry-compatible objects
      return run.events
        .filter(evt => evt.eventType === 'step_started' || evt.eventType === 'step_completed' || evt.eventType === 'step_failed' || evt.eventType === 'hitl_requested')
        .map((evt, index) => {
          const payload = evt.payload || {};
          return {
            iteration: (payload.iteration as number) || index + 1,
            mode: (payload.mode || 'autonomous') as 'deterministic' | 'autonomous',
            thought: (payload.thought || payload.reason || evt.eventType) as string,
            toolCalled: (payload.toolName || payload.action || evt.emittedBy) as string,
            toolArgs: (payload.toolArgs || payload.params) as Record<string, unknown>,
            toolResult: payload.result ? (typeof payload.result === 'object' ? JSON.stringify(payload.result) : String(payload.result)) : undefined,
            timestamp: new Date(evt.createdAt).getTime()
          } as import('../../types/models').TraceEntry;
        });
    }
    return undefined;
  })();

  return (
    <>
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-3 gap-6 min-h-[500px]">
        {/* Main LangGraph Visualization */}
        <div className="xl:col-span-2 flex flex-col bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center shrink-0">
            <h3 className="font-semibold text-gray-700 text-sm">Agent Workflow DAG</h3>
            <div className="flex items-center gap-2 text-xs">
              <span className={`px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                run.status === 'running' ? 'bg-blue-100 text-blue-700' :
                run.status === 'completed' ? 'bg-green-100 text-green-700' :
                run.status === 'suspended' ? 'bg-amber-100 text-amber-700' :
                run.status === 'failed' ? 'bg-red-100 text-red-700' :
                'bg-gray-100 text-gray-600'
              }`}>
                {run.status}
              </span>
              <span className="text-gray-400 font-mono">ID: {run.id.split('-')[0]}</span>
            </div>
          </div>
          <div className="flex-1 min-h-[400px]">
            <LangGraphViewer
              executionTrace={executionTrace || []}
              status={run.status}
            />
          </div>
        </div>

        {/* Side Panel for Event Details */}
        <div className="xl:col-span-1 flex flex-col gap-6">
          <div className="shrink-0 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 shrink-0">
              <h3 className="font-semibold text-gray-700 text-sm">Task Details</h3>
            </div>
            <div className="p-4">
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Goal / Input</div>
                  <div className="text-sm text-gray-800 break-words">{run.user_input || run.goal}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Session Thread</div>
                  <div className="text-sm font-mono text-gray-600 break-all">{run.session_id || 'N/A'}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col min-h-0">
            <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 shrink-0 z-10 relative">
              <h3 className="font-semibold text-gray-700 text-sm">Event Timeline</h3>
            </div>
            <div className="flex-1 p-4 overflow-y-auto max-h-[500px]">
              <TaskEventsGraph taskRunId={run.id} />
            </div>
          </div>
        </div>
      </div>

      {/* Task Run Details (Inline Execution Session Trace) */}
      <div className="mt-8 pt-8 border-t border-gray-200 space-y-6">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-indigo-600" />
          <h3 className="text-lg font-bold text-gray-800">Execution Session Trace & Details</h3>
        </div>

        {/* Top Summary Info */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex justify-between items-start gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Goal / Input Request</span>
              <h4 className="text-md font-semibold text-slate-900 whitespace-pre-wrap">{run.user_input || run.goal}</h4>
            </div>
            
            <div className="shrink-0 flex items-center gap-1.5">
              {run.status === 'completed' && <CheckCircle className="w-4 h-4 text-emerald-500" />}
              {run.status === 'failed' && <AlertCircle className="w-4 h-4 text-red-500" />}
              {run.status === 'suspended' && <ShieldCheck className="w-4 h-4 text-amber-500" />}
              {run.status === 'running' && <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />}
              {run.status === 'pending' && <Hourglass className="w-4 h-4 text-slate-400 animate-pulse" />}
              
              <Badge className={`uppercase text-xs font-bold tracking-wide ${
                run.status === 'completed' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                run.status === 'failed' ? 'bg-red-100 text-red-800 border-red-200' :
                run.status === 'suspended' ? 'bg-amber-100 text-amber-800 border-amber-200' :
                run.status === 'running' ? 'bg-blue-100 text-blue-800 border-blue-200 animate-pulse' :
                'bg-slate-100 text-slate-800 border-slate-200'
              }`}>
                {run.status}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-slate-200/60 text-xs">
            <div>
              <span className="text-slate-400 font-medium">Run ID</span>
              <p className="font-mono text-slate-700 mt-0.5 break-all">{run.id}</p>
            </div>
            <div>
              <span className="text-slate-400 font-medium">Task Definition</span>
              <p className="font-mono text-slate-700 mt-0.5 break-all">{run.taskId || run.sopTemplateId || 'N/A'}</p>
            </div>
            <div>
              <span className="text-slate-400 font-medium">Created At</span>
              <p className="text-slate-700 mt-0.5">{run.createdAt || run.created_at ? new Date(run.createdAt || run.created_at).toLocaleString() : 'N/A'}</p>
            </div>
            <div>
              <span className="text-slate-400 font-medium">Updated At</span>
              <p className="text-slate-700 mt-0.5">{run.updated_at ? new Date(run.updated_at).toLocaleString() : 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Final Execution Output Block */}
        {run.status === 'completed' && run.result && (
          <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-5 space-y-2">
            <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              Final Execution Output Result
            </h4>
            <div className="text-slate-800 text-sm whitespace-pre-wrap leading-relaxed bg-white p-4 rounded-lg border border-emerald-100/70 font-mono">
              {typeof run.result === 'object' ? JSON.stringify(run.result, null, 2) : String(run.result)}
            </div>
          </div>
        )}

        {/* Detailed Timeline of Trace Entries */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Agent Execution Node Timeline</h4>
          {!executionTrace ? (
            <div className="text-center py-8 text-slate-400 text-sm border border-dashed border-slate-200 bg-slate-50/30 rounded-xl">
              No detailed trace nodes recorded for this run.
            </div>
          ) : (
            <div className="relative border-l border-indigo-100 ml-4 pl-6 space-y-6">
              {executionTrace.map((trace, idx) => (
                <div key={idx} className="relative group">
                  {/* Timeline Dot */}
                  <div className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-white border-2 border-indigo-500 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping absolute opacity-75" />
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                  </div>

                  <div className="bg-white border border-slate-200/80 hover:border-indigo-200 rounded-xl p-4 transition-all shadow-sm space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-800 flex items-center gap-1">
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">Node #{idx + 1}</span>
                        {trace.toolCalled || 'Agent Node'}
                      </span>
                      {trace.timestamp && (
                        <span className="text-slate-400 font-mono">{new Date(trace.timestamp).toLocaleTimeString()}</span>
                      )}
                    </div>

                    {trace.thought && (
                      <div className="bg-amber-50/40 border border-amber-100/70 p-3 rounded-lg text-xs leading-relaxed text-amber-900">
                        <span className="font-bold block text-amber-800 mb-1">Agent Thought & Plan:</span>
                        <div className="whitespace-pre-wrap">{trace.thought}</div>
                      </div>
                    )}

                    {trace.toolCalled && (
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Tool Invocations</span>
                        <div className="bg-slate-50 border border-slate-100 rounded-lg overflow-hidden text-xs">
                          <div className="bg-slate-100/60 px-3 py-1.5 border-b border-slate-100 font-mono text-slate-700 font-bold flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-indigo-500" />
                            {trace.toolCalled}
                          </div>
                          <div className="p-3 font-mono space-y-2 max-h-48 overflow-y-auto">
                            {trace.toolArgs && (
                              <div>
                                <span className="text-slate-400 text-[10px] block font-sans font-semibold uppercase">Arguments</span>
                                <pre className="text-[11px] text-slate-700 bg-white p-2 rounded border border-slate-100/80 mt-1 overflow-x-auto">
                                  {JSON.stringify(trace.toolArgs, null, 2)}
                                </pre>
                              </div>
                            )}
                            {trace.toolResult && (
                              <div>
                                <span className="text-slate-400 text-[10px] block font-sans font-semibold uppercase">Output Result</span>
                                <pre className="text-[11px] text-emerald-700 bg-emerald-50/20 p-2 rounded border border-emerald-100/50 mt-1 overflow-x-auto whitespace-pre-wrap">
                                  {typeof trace.toolResult === 'object' ? JSON.stringify(trace.toolResult, null, 2) : String(trace.toolResult)}
                                </pre>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
