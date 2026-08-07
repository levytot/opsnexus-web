import { useState } from 'react'
import { createRoute } from '@tanstack/react-router'
import { Route as rootRoute } from './__root'
import { useQuery } from '@tanstack/react-query'
import { FileCode2, Play, GitMerge, RefreshCw } from 'lucide-react'
import { api } from '../lib/api'
import { SopTemplate } from '../types/models'
import { SopModal } from '../features/sop/components/SopModal'

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/sop',
  component: SopPage,
})

function SopPage() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingSop, setEditingSop] = useState<SopTemplate | null>(null)
  
  const { data: templates = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ['sops'],
    queryFn: () => api.sops.list()
  })

  const handleCreate = () => {
    setEditingSop(null)
    setIsModalOpen(true)
  }

  const handleEdit = (sop: SopTemplate) => {
    setEditingSop(sop)
    setIsModalOpen(true)
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">SOP Templates</h2>
          <p className="text-slate-500 text-sm mt-1">Manage deterministic execution pipelines.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-2 px-3 py-1.5 text-sm border border-slate-200 rounded text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleCreate}
            className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            + New Template
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-slate-400">Loading SOP templates...</div>
      ) : templates.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
          <FileCode2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-slate-600 font-medium text-lg">No SOP Templates</h3>
          <p className="text-slate-400 text-sm mt-1">Create standard operating procedures to empower your agents.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {templates.map(sop => (
          <div key={sop.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow group">
            <div className="flex justify-between items-start mb-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                <FileCode2 className="w-5 h-5" />
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider
                ${sop.risk_level === 'LOW' ? 'bg-slate-50 text-slate-600 border-slate-200' : 
                  sop.risk_level === 'MEDIUM' ? 'bg-amber-50 text-amber-700 border-amber-200' : 
                  'bg-rose-50 text-rose-700 border-rose-200'}
              `}>
                {sop.risk_level}
              </span>
            </div>
            
            <h3 className="font-semibold text-slate-900 text-lg">{sop.name}</h3>
            <p className="text-slate-500 text-sm mt-1 line-clamp-2 min-h-[40px]">{sop.description}</p>
            
            <div className="mt-4 flex flex-wrap gap-1.5">
              {sop.trigger_patterns.map(p => (
                <span key={p} className="bg-slate-100 text-slate-600 text-xs px-2 py-1 rounded-md">
                  "{p}"
                </span>
              ))}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-slate-500 text-sm">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5" title="Version">
                  <GitMerge className="w-3.5 h-3.5" /> {sop.version}
                </span>
                <span className="flex items-center gap-1.5" title="Executions">
                  <Play className="w-3.5 h-3.5" /> {sop.usage_count || 0}
                </span>
              </div>
              <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => {
                    api.tasks.submit(`Execute SOP: ${sop.name}`, { taskType: 'BACKGROUND' })
                      .then(() => alert(`Triggered SOP ${sop.name}`))
                      .catch(e => alert(`Failed to trigger SOP: ${e.message}`))
                  }}
                  className="text-emerald-600 font-medium hover:text-emerald-700 flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5" /> Run
                </button>
                <button
                  onClick={() => handleEdit(sop)}
                  className="text-indigo-600 font-medium hover:text-indigo-700 flex items-center gap-1"
                >
                  <FileCode2 className="w-3.5 h-3.5" /> Edit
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
