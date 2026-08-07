import React, { useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  Node,
  Edge,
  MarkerType,
  Panel
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { TraceEntry } from '../../../types/models';
import { Brain, Wrench, ShieldAlert, CheckCircle2, Play } from 'lucide-react';

interface LangGraphViewerProps {
  executionTrace?: TraceEntry[];
  status?: string;
}

export const LangGraphViewer: React.FC<LangGraphViewerProps> = ({ executionTrace, status }) => {
  const { nodes, edges } = useMemo(() => {
    if (!executionTrace || executionTrace.length === 0) {
      return { nodes: [], edges: [] };
    }

    const n: Node[] = [];
    const e: Edge[] = [];
    const START_X = 250;
    const Y_SPACING = 150;

    // Start Node
    n.push({
      id: 'start',
      position: { x: START_X, y: 50 },
      data: {
        label: (
          <div className="flex flex-col items-center p-2">
            <Play className="w-5 h-5 text-emerald-600 mb-1" />
            <span className="font-bold text-slate-700 text-sm">Task Started</span>
          </div>
        )
      },
      style: {
        background: '#ecfdf5', // emerald-50
        border: '2px solid #10b981', // emerald-500
        borderRadius: '8px',
        width: 180,
      }
    });

    let lastNodeId = 'start';
    let currentY = 50 + Y_SPACING;

    executionTrace.forEach((trace, index) => {
      const nodeId = `trace-${index}`;
      
      let icon = <Brain className="w-5 h-5 text-blue-600 mb-2" />;
      let title = "Reasoning";
      let details = trace.thought || "Analyzing...";
      let bgColor = '#eff6ff'; // blue-50
      let borderColor = '#3b82f6'; // blue-500

      if (trace.toolCalled) {
        icon = <Wrench className="w-5 h-5 text-amber-600 mb-2" />;
        title = `Tool: ${trace.toolCalled}`;
        details = JSON.stringify(trace.toolArgs || {});
        bgColor = '#fffbeb'; // amber-50
        borderColor = '#f59e0b'; // amber-500
        
        // Truncate details if too long
        if (details.length > 50) {
           details = details.substring(0, 47) + '...';
        }
      }

      n.push({
        id: nodeId,
        position: { x: START_X, y: currentY },
        data: {
          label: (
            <div className="flex flex-col items-center p-2 text-center">
              {icon}
              <span className="font-bold text-slate-800 text-xs">{title}</span>
              <span className="text-[10px] text-slate-500 mt-1 break-all w-full leading-tight">
                {details}
              </span>
            </div>
          )
        },
        style: {
          background: bgColor,
          border: `2px solid ${borderColor}`,
          borderRadius: '8px',
          width: 220,
        }
      });

      e.push({
        id: `e-${lastNodeId}-${nodeId}`,
        source: lastNodeId,
        target: nodeId,
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' },
        style: { stroke: '#94a3b8', strokeWidth: 2 }
      });

      lastNodeId = nodeId;
      currentY += Y_SPACING;
    });

    // End / Status Node
    if (status && ['COMPLETED', 'FAILED', 'SUSPENDED'].includes(status.toUpperCase())) {
      let endIcon = <CheckCircle2 className="w-5 h-5 text-emerald-600 mb-1" />;
      let endTitle = "Task Completed";
      let endBg = '#ecfdf5';
      let endBorder = '#10b981';

      if (status.toUpperCase() === 'FAILED') {
        endIcon = <ShieldAlert className="w-5 h-5 text-red-600 mb-1" />;
        endTitle = "Task Failed";
        endBg = '#fef2f2';
        endBorder = '#ef4444';
      } else if (status.toUpperCase() === 'SUSPENDED') {
        endIcon = <ShieldAlert className="w-5 h-5 text-orange-600 mb-1" />;
        endTitle = "Suspended (Waiting for Approval)";
        endBg = '#fff7ed';
        endBorder = '#f97316';
      }

      n.push({
        id: 'end',
        position: { x: START_X, y: currentY },
        data: {
          label: (
            <div className="flex flex-col items-center p-2">
              {endIcon}
              <span className="font-bold text-slate-700 text-sm">{endTitle}</span>
            </div>
          )
        },
        style: {
          background: endBg,
          border: `2px solid ${endBorder}`,
          borderRadius: '8px',
          width: 180,
        }
      });

      e.push({
        id: `e-${lastNodeId}-end`,
        source: lastNodeId,
        target: 'end',
        animated: false,
        markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' },
        style: { stroke: '#94a3b8', strokeWidth: 2 }
      });
    }

    return { nodes: n, edges: e };
  }, [executionTrace, status]);

  if (!executionTrace || executionTrace.length === 0) {
    return (
      <div className="h-full w-full flex items-center justify-center border border-slate-200 rounded-lg bg-slate-50 text-slate-400 text-sm min-h-[400px]">
        No execution trace available yet.
      </div>
    );
  }

  return (
    <div className="h-full w-full border border-slate-200 rounded-lg bg-slate-50 overflow-hidden relative min-h-[400px]">
      <ReactFlow nodes={nodes} edges={edges} fitView minZoom={0.5} maxZoom={1.5}>
        <Background color="#cbd5e1" gap={16} />
        <Controls showInteractive={false} />
        <Panel position="top-left" className="bg-white/80 p-2 rounded text-xs font-semibold text-slate-600 shadow-sm border border-slate-200">
          Agent Execution Graph
        </Panel>
      </ReactFlow>
    </div>
  );
};
