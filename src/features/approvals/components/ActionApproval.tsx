import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, Check, X, CheckSquare, Loader2, History, Ban } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../../lib/api';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';

export function ActionApproval() {
  const queryClient = useQueryClient();
  const { data: approvals = [], refetch } = useQuery({
    queryKey: ['approvals'],
    queryFn: api.approvals.list,
  });

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'rejected'>('pending');

  const decideMutation = useMutation({
    mutationFn: async ({ approvalId, tenantId, approved }: { approvalId: string, tenantId: string, approved: boolean }) => {
      await api.approvals.decide(approvalId, { tenantId, approved, reason: approved ? 'Approved by admin' : 'Rejected by admin' });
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

  const handleDecision = (approvalId: string, tenantId: string, approved: boolean) => {
    setErrorMsg(null);
    decideMutation.mutate({ approvalId, tenantId, approved });
  };

  const batchApproveMutation = useMutation({
    mutationFn: async () => {
      const selectedApprovals = pendingApprovals.filter(a => selectedIds.has(a.id));
      for (const approval of selectedApprovals) {
        await api.approvals.decide(approval.id, { tenantId: approval.tenant_id, approved: true, reason: 'Batch approved by admin' });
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
  const backgroundApprovals = approvals.filter(a => a.task_type !== 'CHAT');

  const pendingApprovals = backgroundApprovals.filter(a => a.status === 'pending');
  const approvedApprovals = backgroundApprovals.filter(a => a.status === 'approved');
  const rejectedApprovals = backgroundApprovals.filter(a => a.status === 'rejected');

  const displayedApprovals = activeTab === 'pending' ? pendingApprovals :
                             activeTab === 'approved' ? approvedApprovals :
                             rejectedApprovals;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col gap-4">
        <div className="flex justify-between items-end">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <ShieldCheck className="text-blue-600" />
              Action Approvals
            </h2>
            <p className="text-slate-500 mt-1">Review and authorize high-risk operations requested by the Agent.</p>
          </div>
          {activeTab === 'pending' && selectedIds.size > 0 && (
            <Button onClick={handleBatchApprove} className="bg-blue-600 hover:bg-blue-700" disabled={batchApproveMutation.isPending}>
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
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start gap-3">
          <X className="w-5 h-5 text-red-500 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-semibold">Error Processing Decision</h4>
            <p className="text-sm mt-1">{errorMsg}</p>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-red-500 hover:text-red-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {displayedApprovals.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center text-slate-500">
          No {activeTab} approvals at this time.
        </div>
      ) : (
        <div className="grid gap-4">
          {displayedApprovals.map(approval => (
            <div key={approval.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col gap-4">
              <div className="flex justify-between items-start">
                <div className="flex items-start gap-3">
                  {activeTab === 'pending' && (
                    <div className="mt-1">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        checked={selectedIds.has(approval.id)}
                        onChange={() => toggleSelection(approval.id)}
                      />
                    </div>
                  )}
                  <div className="flex flex-col gap-1 mt-[-2px]">
                    <div className="flex items-center gap-3">
                      <h3 className="font-bold text-lg text-slate-800">
                        Action Required for Tool: <span className="font-mono text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">{approval.trigger_tool || approval.trigger_node}</span>
                      </h3>
                      <Badge variant={
                        approval.risk_level === 'CRITICAL' ? 'destructive' :
                        approval.risk_level === 'HIGH' ? 'warning' : 'secondary'
                      }>
                        {approval.risk_level} RISK
                      </Badge>
                    </div>
                    
                    <div className="text-sm text-slate-500 flex items-center gap-2 mt-1">
                      <span className="font-medium text-slate-700">Associated Task:</span>
                      <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-xs">{approval.task_id.split('-')[0]}</span>
                    </div>

                    <p className="text-sm text-red-600 font-medium mt-1">Guard Reason: {approval.guard_reason}</p>
                  </div>
                </div>
                {activeTab === 'pending' ? (
                  <div className="flex flex-col gap-2 shrink-0">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        className="text-red-600 border-red-200 hover:bg-red-50 flex-1"
                        onClick={() => handleDecision(approval.id, approval.tenant_id, false)}
                        disabled={decideMutation.isPending && decideMutation.variables?.approvalId === approval.id}
                      >
                        {(decideMutation.isPending && decideMutation.variables?.approvalId === approval.id && !decideMutation.variables.approved) ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <X className="w-4 h-4 mr-2" />
                        )}
                        Reject
                      </Button>
                      <Button
                        variant="default"
                        className="bg-green-600 hover:bg-green-700 flex-1"
                        onClick={() => handleDecision(approval.id, approval.tenant_id, true)}
                        disabled={decideMutation.isPending && decideMutation.variables?.approvalId === approval.id}
                      >
                        {(decideMutation.isPending && decideMutation.variables?.approvalId === approval.id && decideMutation.variables.approved) ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4 mr-2" />
                        )}
                        Approve
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="shrink-0 text-sm font-medium text-slate-500 flex flex-col items-end">
                    <span className="mb-1">
                      {activeTab === 'approved' ? (
                        <span className="flex items-center gap-1 text-green-600"><Check className="w-4 h-4" /> Approved</span>
                      ) : (
                        <span className="flex items-center gap-1 text-red-600"><Ban className="w-4 h-4" /> Rejected</span>
                      )}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(approval.created_at).toLocaleDateString()} {new Date(approval.created_at).toLocaleTimeString()}
                    </span>
                  </div>
                )}
              </div>
              
              <div className="mt-2 bg-slate-50 border border-slate-200 rounded-lg p-3 font-mono text-xs overflow-x-auto text-slate-700 shadow-inner">
                <div className="text-slate-500 mb-1.5 font-sans font-medium text-[11px] uppercase tracking-wider">Tool Execution Payload</div>
                <pre>{JSON.stringify(approval.requested_args, null, 2)}</pre>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
