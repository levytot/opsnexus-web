import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, Check, X, CheckSquare, Loader2, History, Ban, MessageSquare } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../lib/api';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

export function ActionApproval() {
  const queryClient = useQueryClient();
  const { data: approvals = [], refetch } = useQuery({
    queryKey: ['approvals'],
    queryFn: api.approvals.list,
  });

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'rejected'>('pending');
  
  // Direct, simple inline rejection input tracking (by approval ID)
  const [inlineRejectingId, setInlineRejectingId] = useState<string | null>(null);
  const [inlineReason, setInlineReason] = useState('');

  const decideMutation = useMutation({
    mutationFn: async ({ approvalId, tenantId, approved, reason }: { approvalId: string, tenantId: string, approved: boolean, reason?: string }) => {
      await api.approvals.decide(approvalId, { 
        tenantId, 
        approved, 
        reason: reason || (approved ? 'Approved by admin' : 'Rejected by admin') 
      });
    },
    onSuccess: () => {
      refetch();
      queryClient.invalidateQueries({ queryKey: ['tasks'] }); // Invalidate tasks too since status changes
    },
    onError: (error: Error) => {
      console.error('Failed to submit decision', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosError.response?.data?.message || error.message || 'Failed to submit decision');
    }
  });

  const handleDecision = (approvalId: string, tenantId: string, approved: boolean, comment?: string) => {
    setErrorMsg(null);
    decideMutation.mutate({ approvalId, tenantId, approved, reason: comment });
    setInlineRejectingId(null);
    setInlineReason('');
  };

  const batchApproveMutation = useMutation({
    mutationFn: async () => {
      const selectedApprovals = pendingApprovals.filter(a => selectedIds.has(a.id));
      for (const approval of selectedApprovals) {
        await api.approvals.decide(approval.id, { tenantId: approval.tenantId || approval.tenant_id, approved: true, reason: 'Batch approved by admin' });
      }
    },
    onSuccess: () => {
      setSelectedIds(new Set());
      refetch();
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
    onError: (error: Error) => {
      console.error('Batch approve failed', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosError.response?.data?.message || error.message || 'Failed to process batch approval');
    }
  });

  const handleBatchApprove = () => {
    setErrorMsg(null);
    batchApproveMutation.mutate();
  };

  const toggleSelection = (id: string) => {
    const newSelection = new Set(selectedIds);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedIds(newSelection);
  };

  // Filter out chat-based approvals from the global view
  const backgroundApprovals = approvals.filter(a => (a.taskType || a.task_type) !== 'CHAT');

  const pendingApprovals = backgroundApprovals.filter(a => a.status === 'pending');
  const approvedApprovals = backgroundApprovals.filter(a => a.status === 'approved');
  const rejectedApprovals = backgroundApprovals.filter(a => a.status === 'rejected');

  const displayedApprovals = activeTab === 'pending' ? pendingApprovals :
                             activeTab === 'approved' ? approvedApprovals :
                             rejectedApprovals;

  return (
    <div className="space-y-6 max-w-5xl mx-auto px-4">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <ShieldCheck className="text-blue-600 w-6 h-6" />
              Action Approvals
            </h2>
            <p className="text-slate-500 mt-1">Review and authorize high-risk operations requested by the Agent.</p>
          </div>
          {activeTab === 'pending' && selectedIds.size > 0 && (
            <Button onClick={handleBatchApprove} className="bg-blue-600 hover:bg-blue-700 shadow-sm transition-colors" disabled={batchApproveMutation.isPending}>
              {batchApproveMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckSquare className="w-4 h-4 mr-2" />}
              {batchApproveMutation.isPending ? 'Approving...' : `Batch Approve (${selectedIds.size})`}
            </Button>
          )}
        </div>

        <div className="flex border-b border-slate-200">
          <button
            className={`px-4 py-3 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'pending' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('pending')}
          >
            <ShieldCheck className="w-4 h-4" />
            Pending ({pendingApprovals.length})
          </button>
          <button
            className={`px-4 py-3 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'approved' ? 'border-green-600 text-green-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('approved')}
          >
            <History className="w-4 h-4" />
            Approved ({approvedApprovals.length})
          </button>
          <button
            className={`px-4 py-3 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'rejected' ? 'border-red-600 text-red-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('rejected')}
          >
            <Ban className="w-4 h-4" />
            Rejected ({rejectedApprovals.length})
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start gap-3 shadow-sm">
          <X className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
          <div className="flex-1">
            <h4 className="font-semibold text-sm">Error Processing Decision</h4>
            <p className="text-xs mt-1 leading-relaxed">{errorMsg}</p>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-red-500 hover:text-red-700 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {displayedApprovals.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center text-slate-500">
          No {activeTab} approvals at this time.
        </div>
      ) : (
        <div className="grid gap-5">
          {displayedApprovals.map(approval => (
            <div key={approval.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 md:p-6 flex flex-col gap-4 hover:border-slate-300 transition-colors">
              <div className="flex flex-col lg:flex-row justify-between items-start gap-4 pb-3 border-b border-slate-100">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  {activeTab === 'pending' && (
                    <div className="mt-1.5 shrink-0">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        checked={selectedIds.has(approval.id)}
                        onChange={() => toggleSelection(approval.id)}
                      />
                    </div>
                  )}
                  <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-base md:text-lg text-slate-800 tracking-tight leading-tight">
                        Action Required for Tool: <span className="font-mono text-blue-700 bg-blue-50 px-2 py-0.5 rounded text-sm break-all">{approval.triggerTool || approval.trigger_tool || approval.triggerNode || approval.trigger_node}</span>
                      </h3>
                      <Badge className="shrink-0 text-[10px] font-bold tracking-wider" variant={
                        (approval.riskLevel || approval.risk_level) === 'CRITICAL' ? 'destructive' :
                        (approval.riskLevel || approval.risk_level) === 'HIGH' ? 'warning' : 'secondary'
                      }>
                        {(approval.riskLevel || approval.risk_level)} RISK
                      </Badge>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-slate-600">Associated Task:</span>
                        <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold">{((approval.taskId || approval.task_id || '').split('-')[0])}</span>
                      </div>
                      <div className="text-slate-300 hidden sm:block">|</div>
                      <div className="flex items-center gap-1">
                        <span className="font-medium text-slate-600">Requested:</span>
                        <span className="text-slate-500">{new Date(approval.createdAt || approval.created_at).toLocaleDateString()} {new Date(approval.createdAt || approval.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>

                    <div className="text-sm text-amber-800 bg-amber-50/70 border border-amber-100/50 rounded-lg p-2.5 mt-1">
                      <span className="font-bold text-amber-900 block text-xs uppercase tracking-wider mb-0.5">Guard Reason</span>
                      <p className="text-xs leading-relaxed">{approval.guardReason || approval.guard_reason}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 shrink-0 self-stretch lg:self-start lg:min-w-[220px] justify-between">
                  {activeTab === 'pending' ? (
                    <div className="flex flex-col gap-2 w-full">
                      {inlineRejectingId === approval.id ? (
                        <div className="flex flex-col gap-2 bg-red-50/50 border border-red-200/60 rounded-lg p-2.5 shadow-sm">
                          <input
                            type="text"
                            placeholder="Rejection comment..."
                            className="text-xs px-2.5 py-1.5 border border-slate-300 focus:border-red-500 focus:ring-1 focus:ring-red-500 rounded bg-white w-full"
                            value={inlineReason}
                            onChange={(e) => setInlineReason(e.target.value)}
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleDecision(approval.id, approval.tenantId || approval.tenant_id, false, inlineReason.trim() || 'Rejected by admin');
                              }
                            }}
                          />
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-slate-500 text-[11px] h-7 px-2 flex-1"
                              onClick={() => {
                                setInlineRejectingId(null);
                                setInlineReason('');
                              }}
                            >
                              Cancel
                            </Button>
                            <Button
                              variant="default"
                              size="sm"
                              className="bg-red-600 hover:bg-red-700 text-white text-[11px] h-7 px-2 flex-1"
                              onClick={() => handleDecision(approval.id, approval.tenantId || approval.tenant_id, false, inlineReason.trim() || 'Rejected by admin')}
                            >
                              Reject
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300 flex-1 shadow-sm transition-colors text-sm py-2"
                            onClick={() => {
                              setInlineRejectingId(approval.id);
                              setInlineReason('');
                            }}
                            disabled={decideMutation.isPending && decideMutation.variables?.approvalId === approval.id}
                          >
                            <X className="w-4 h-4 mr-1.5" />
                            Reject
                          </Button>
                          <Button
                            variant="default"
                            className="bg-green-600 hover:bg-green-700 text-white flex-1 shadow-sm transition-colors text-sm py-2"
                            onClick={() => handleDecision(approval.id, approval.tenantId || approval.tenant_id, true, 'Approved by admin')}
                            disabled={decideMutation.isPending && decideMutation.variables?.approvalId === approval.id}
                          >
                            {decideMutation.isPending && decideMutation.variables?.approvalId === approval.id && decideMutation.variables.approved ? (
                              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                            ) : (
                              <Check className="w-4 h-4 mr-1.5" />
                            )}
                            Approve
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-sm font-medium text-slate-500 flex flex-col items-end gap-1.5 bg-slate-50 p-2.5 rounded-lg border border-slate-100 shadow-inner w-full">
                      <div>
                        {activeTab === 'approved' ? (
                          <span className="flex items-center gap-1.5 text-green-600 font-bold text-xs bg-green-50 px-2.5 py-1 rounded-full"><Check className="w-3.5 h-3.5" /> APPROVED</span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-red-600 font-bold text-xs bg-red-50 px-2.5 py-1 rounded-full"><Ban className="w-3.5 h-3.5" /> REJECTED</span>
                        )}
                      </div>
                      {approval.reason && (
                        <div className="text-slate-600 text-xs italic mt-1 font-sans text-right max-w-[220px] break-words flex items-start gap-1 justify-end">
                          <MessageSquare className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" />
                          <span>"{approval.reason}"</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 font-mono text-xs overflow-x-auto text-slate-700 shadow-inner w-full min-w-0 max-w-full">
                <div className="text-slate-500 mb-2 font-sans font-semibold text-[11px] uppercase tracking-wider">Tool Execution Payload</div>
                <pre className="whitespace-pre-wrap break-all max-w-full leading-relaxed bg-slate-900 text-slate-100 p-3 rounded border border-slate-800 font-mono shadow-inner">{JSON.stringify(approval.requestedArgs || approval.requested_args || approval.requestArgs || approval.request_args || {}, null, 2)}</pre>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
