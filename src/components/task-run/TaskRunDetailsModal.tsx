import { useQuery } from '@tanstack/react-query';
import { X, Activity, MessageSquare, Terminal, Eye, CheckCircle, AlertCircle, Loader2, Hourglass, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { Badge } from '../ui/Badge';
import { TaskRun } from '../../types/models';

interface TaskRunDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  runId: string | null;
}

export function TaskRunDetailsModal({ isOpen, onClose, runId }: TaskRunDetailsModalProps) {
  // Fetch detailed task run (including contextSnapshot executionTrace)
  const { data: run, isLoading } = useQuery<TaskRun | null>({
    queryKey: ['task-run-detail', runId],
    queryFn: () => runId ? api.tasks.get(runId) : Promise.resolve(null),
    enabled: !!runId && isOpen,
    refetchInterval: (query) => {
      // Keep polling if the status is still running or pending
      const data = query.state.data;
      if (data && (data.status === 'running' || data.status === 'pending')) {
        return 3000;
      }
      return false;
    }
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/60 backdrop-blur-xs">
      <div className="w-full max-w-3xl h-full bg-white shadow-2xl flex flex-col animate-slide-in">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-400 animate-pulse" />
            <div>
              <h3 className="text-lg font-bold">Execution Session Trace</h3>
              {runId && <p className="text-[10px] text-slate-400 font-mono select-all">ID: {runId}</p>}
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors p-1 rounded hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {isLoading ? (
            <div className="h-64 flex flex-col items-center justify-center gap-2 text-slate-400">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
              <span>Loading execution trace details...</span>
            </div>
          ) : !run ? (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400">
              <AlertCircle className="w-12 h-12 text-slate-300 mb-2" />
              <span>Could not load details for this session.</span>
            </div>
          ) : (
            <>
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

                {/* Sub Metadata Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-3 border-t border-slate-200/60 text-xs">
                  <div>
                    <div className="text-slate-400 font-medium mb-0.5">Execution Mode</div>
                    <div className="font-semibold text-slate-800 font-mono capitalize">{run.execution_mode || 'Autonomous'}</div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-medium mb-0.5">Origin / Context</div>
                    <div className="font-semibold text-slate-800 capitalize">via Chat</div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-medium mb-0.5">Steps Count</div>
                    <div className="font-semibold text-slate-800 font-mono">
                      {run.completed_steps || 0} / {run.total_steps || 0}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-medium mb-0.5">Iterations / Errors</div>
                    <div className="font-semibold text-slate-800 font-mono">
                      Iter: {run.iteration_count || 0} | Err: {run.error_count || 0}
                    </div>
                  </div>
                </div>

                {/* Timestamps */}
                <div className="pt-3 border-t border-slate-200/60 text-[11px] text-slate-400 flex flex-wrap gap-x-6 gap-y-1 font-medium">
                  <div>Created: <span className="text-slate-600 font-mono">{new Date(run.createdAt || run.created_at || '').toLocaleString()}</span></div>
                </div>
              </div>

              {/* Output Section (if populated) */}
              {run.result && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-slate-400" />
                    Final Output / Result
                  </h4>
                  <div className="bg-slate-900 text-slate-100 p-4 rounded-xl font-mono text-xs overflow-x-auto border border-slate-800 max-h-48 whitespace-pre-wrap">
                    {typeof run.result === 'object' ? JSON.stringify(run.result, null, 2) : String(run.result)}
                  </div>
                </div>
              )}

              {/* Live Trace Stream / Steps */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-indigo-500" />
                  Live Execution Trace / Agent Nodes
                </h4>

                {(!run.contextSnapshot?.executionTrace || run.contextSnapshot.executionTrace.length === 0) ? (
                  <div className="text-center py-10 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-slate-400 text-sm">
                    No tracing nodes recorded yet. The agent is initializing state.
                  </div>
                ) : (
                  <div className="space-y-4 pl-3 relative border-l-2 border-indigo-100/60">
                    {run.contextSnapshot.executionTrace.map((trace, idx) => (
                      <div key={idx} className="relative pl-6 pb-2 group">
                        {/* Dot indicator */}
                        <div className="absolute left-[-11px] top-1.5 w-5 h-5 rounded-full bg-indigo-50 border-2 border-indigo-500 flex items-center justify-center text-[10px] font-bold text-indigo-600 z-10 group-hover:bg-indigo-500 group-hover:text-white transition-all">
                          {trace.iteration}
                        </div>

                        <div className="bg-white border border-slate-200/80 rounded-xl shadow-xs overflow-hidden hover:border-indigo-200 transition-colors">
                          <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-700 flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                              Agent Node Thought
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {trace.timestamp ? new Date(trace.timestamp).toLocaleTimeString() : `Node ${idx + 1}`}
                            </span>
                          </div>

                          {/* Thought Content */}
                          <div className="p-4 space-y-3 text-xs text-slate-600">
                            {trace.thought && (
                              <p className="italic bg-indigo-50/20 text-indigo-950 p-3 rounded-lg border border-indigo-100/40 leading-relaxed whitespace-pre-wrap">
                                "{trace.thought}"
                              </p>
                            )}

                            {/* Tool Called Card */}
                            {trace.toolCalled && (
                              <div className="bg-slate-50 border border-slate-200 rounded-lg overflow-hidden mt-3">
                                <div className="bg-slate-100/80 px-3 py-1.5 border-b border-slate-200 flex items-center gap-1.5 font-mono text-[11px] font-bold text-slate-800">
                                  <Terminal className="w-3.5 h-3.5 text-slate-500" />
                                  Tool: {trace.toolCalled}
                                </div>
                                <div className="p-3 space-y-2">
                                  {trace.toolArgs && Object.keys(trace.toolArgs).length > 0 && (
                                    <div>
                                      <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Arguments</div>
                                      <pre className="bg-white border border-slate-150 p-2 rounded text-[10px] font-mono overflow-x-auto text-slate-700">
                                        {JSON.stringify(trace.toolArgs, null, 2)}
                                      </pre>
                                    </div>
                                  )}
                                  {trace.toolResult && (
                                    <div>
                                      <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Result Output</div>
                                      <pre className="bg-slate-900 text-emerald-400 p-2.5 rounded text-[10px] font-mono overflow-x-auto max-h-40 whitespace-pre-wrap">
                                        {trace.toolResult}
                                      </pre>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
