import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { FileCode2, GitMerge, RefreshCw, Trash2, Edit, Shield, CheckCircle } from 'lucide-react'
import { api } from '../../lib/api'
import { SopTemplate } from '../../types/models'
import { SopModal } from './SopModal'

export function SopPage() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingSop, setEditingSop] = useState<SopTemplate | null>(null)
  
  const queryClient = useQueryClient()

  const { data: templates = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ['sops'],
    queryFn: () => api.sops.list()
  })

  const deleteSopMutation = useMutation({
    mutationFn: (id: string) => api.sops.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sops'] })
    }
  })

  const handleCreate = () => {
    setEditingSop(null)
    setIsModalOpen(true)
  }

  const handleEdit = (sop: SopTemplate) => {
    setEditingSop(sop)
    setIsModalOpen(true)
  }

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to delete the SOP template "${name}"?`)) {
      deleteSopMutation.mutate(id)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header section with gradient border and premium alignment */}
      <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-slate-200/80 shadow-sm">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FileCode2 className="w-6 h-6 text-indigo-600" />
            SOP Templates
          </h2>
          <p className="text-slate-500 text-sm mt-1">Manage standard operating procedures and deterministic execution pipelines for agents.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-all disabled:opacity-50"
            title="Refresh SOP list"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleCreate}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-sm shadow-indigo-100 flex items-center gap-2"
          >
            + New Template
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
          <p className="text-slate-500 font-medium">Loading SOP templates...</p>
        </div>
      ) : templates.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-slate-200 rounded-2xl bg-white max-w-4xl mx-auto px-6">
          <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 mx-auto mb-4 border border-slate-100 shadow-inner">
            <FileCode2 className="w-8 h-8" />
          </div>
          <h3 className="text-slate-800 font-semibold text-xl">No SOP Templates Found</h3>
          <p className="text-slate-500 text-sm mt-2 max-w-md mx-auto">
            Standard operating procedures empower ReAct agents with safe, guided, and deterministic flows. Start by creating your first template.
          </p>
          <button
            onClick={handleCreate}
            className="mt-6 bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors inline-flex items-center gap-2"
          >
            + Create Template
          </button>
        </div>
      ) : (
        /* Grid layout redesigned to premium cards matching current system UI specs */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {templates.map((sop: SopTemplate) => (
            <div
              key={sop.id}
              className="bg-white border border-slate-200/80 rounded-2xl shadow-sm hover:shadow-lg hover:border-indigo-200 transition-all overflow-hidden flex flex-col"
            >
              <div className="p-5 border-b border-slate-100 bg-gradient-to-br from-slate-50/50 to-white flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm">
                    <FileCode2 className="w-5 h-5" />
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider flex items-center gap-1
                    ${sop.risk_level === 'LOW' ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60' : 
                      sop.risk_level === 'MEDIUM' ? 'bg-amber-50 text-amber-700 border-amber-200/60' : 
                      'bg-rose-50 text-rose-700 border-rose-200/60'}
                  `}>
                    <Shield className="w-3 h-3" />
                    {sop.risk_level}
                  </span>
                </div>
                
                <h3 className="font-semibold text-slate-900 text-lg group-hover:text-indigo-600 transition-colors">{sop.name}</h3>
                <p className="text-slate-500 text-sm mt-1.5 leading-relaxed line-clamp-2 min-h-[40px]" title={sop.description}>
                  {sop.description || <span className="italic text-slate-400 text-xs">No description provided.</span>}
                </p>
                
                {/* Trigger patterns styled inside interactive chips */}
                <div className="mt-4 flex flex-wrap gap-1.5 min-h-[28px] items-center">
                  {sop.trigger_patterns && sop.trigger_patterns.length > 0 ? (
                    sop.trigger_patterns.map((p: string) => (
                      <span key={p} className="bg-slate-100 text-slate-600 border border-slate-200/50 text-[11px] font-medium px-2 py-0.5 rounded-md">
                        "{p}"
                      </span>
                    ))
                  ) : (
                    <span className="text-xs italic text-slate-400">No trigger patterns</span>
                  )}
                </div>

                {/* Steps indicator */}
                <div className="mt-4 flex items-center gap-1 text-xs text-slate-500 font-medium">
                  <CheckCircle className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{sop.steps?.length || 0} Steps configured</span>
                </div>
              </div>

              {/* Action footer with Edit and Delete options aligned together */}
              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-slate-500 text-sm">
                <span className="flex items-center gap-1.5 text-xs text-slate-400 font-mono font-medium" title="Version branch">
                  <GitMerge className="w-3.5 h-3.5" /> v{sop.version || '1.0.0'}
                </span>
                
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleEdit(sop)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors flex items-center gap-1 text-xs font-medium"
                    title="Edit template steps"
                  >
                    <Edit className="w-4 h-4" /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(sop.id, sop.name)}
                    disabled={deleteSopMutation.isPending}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors flex items-center gap-1 text-xs font-medium disabled:opacity-50"
                    title="Delete template"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <SopModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          sop={editingSop}
        />
      )}
    </div>
  )
}
