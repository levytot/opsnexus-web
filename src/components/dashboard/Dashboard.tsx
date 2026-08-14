import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Activity, Server, Users, CheckSquare, GitCommitHorizontal, Clock, Wrench, Flame, Layout } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { TaskRun, Task } from '../../types/models';

export function Dashboard() {
  const { data: allTasks = [] } = useQuery<TaskRun[]>({ queryKey: ['tasks'], queryFn: () => api.tasks.list() });
  const { data: blueprints = [] } = useQuery<Task[]>({ queryKey: ['blueprints'], queryFn: () => api.tasks.listTasks() });
  const { data: approvals = [] } = useQuery({ queryKey: ['approvals'], queryFn: api.approvals.list });
  const { data: systems = [] } = useQuery({ queryKey: ['mcpSystems'], queryFn: api.mcp.systems.list });
  const { data: agents = [] } = useQuery({ queryKey: ['agents'], queryFn: () => api.agents.list() });

  // Compute stats
  const pendingApprovals = approvals.filter(a => a.status === 'pending').length;
  const activeTaskRuns = allTasks.filter(t => t.status === 'running' || t.status === 'pending').length;

  // Process data for Activity Chart (Tasks by Date) - Fix last 7 calendar days correctly
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return d;
  }).reverse();

  const activityData = last7Days.map(date => {
    const dateStr = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const count = allTasks.filter(task => {
      const taskDateVal = task.created_at || task.createdAt;
      if (!taskDateVal) return false;
      const tDate = new Date(taskDateVal);
      return tDate.toDateString() === date.toDateString();
    }).length;

    return {
      date: dateStr,
      tasks: count
    };
  });

  // Process data for Status Distribution Chart
  const statusCounts = allTasks.reduce((acc, task) => {
    acc[task.status] = (acc[task.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statusData = Object.entries(statusCounts).map(([name, count]) => ({ name, count }));

  // Aggregate MCP Tool Calls for intensity heatmap/hotspots
  const toolCallMap = allTasks.reduce((acc, task) => {
    let traces: Array<{ toolCalled?: string }> = [];
    if (task.contextSnapshot?.executionTrace) {
      traces = task.contextSnapshot.executionTrace;
    } else if (task.events) {
      traces = task.events
        .filter(e => e.eventType === 'step_started' || e.eventType === 'step_completed' || e.eventType === 'step_failed')
        .map(e => ({
          toolCalled: (e.payload?.toolName || e.payload?.action || e.emittedBy) as string | undefined
        }));
    }

    traces.forEach(trace => {
      if (trace.toolCalled) {
        acc[trace.toolCalled] = (acc[trace.toolCalled] || 0) + 1;
      }
    });
    return acc;
  }, {} as Record<string, number>);

  const toolIntensityData = Object.entries(toolCallMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  // Status Badge Colors
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'completed': return 'bg-green-100 text-green-700 border-green-200';
      case 'failed': return 'bg-red-100 text-red-700 border-red-200';
      case 'suspended': return 'bg-amber-100 text-amber-700 border-amber-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  // Helper to get heatmap tile class based on usage intensity
  const getHeatmapColorClass = (count: number) => {
    if (count === 0) return 'bg-slate-50 text-slate-400 border-slate-200';
    if (count <= 3) return 'bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100';
    if (count <= 10) return 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100';
    return 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 font-semibold';
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Dashboard</h2>
          <p className="text-slate-500 mt-1 text-sm">System overview and aggregated execution metrics.</p>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="bg-white border-slate-200 shadow-sm hover:shadow transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Tasks</CardTitle>
            <Layout className="h-4 w-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800">{blueprints.length}</div>
            <p className="text-xs text-slate-500 mt-1">SOP blueprints configured</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm hover:shadow transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Activity Tasks</CardTitle>
            <Activity className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800">{allTasks.length}</div>
            <p className="text-xs text-slate-500 mt-1">{activeTaskRuns} currently active</p>
          </CardContent>
        </Card>
        
        <Card className="bg-white border-slate-200 shadow-sm hover:shadow transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Pending Approvals</CardTitle>
            <CheckSquare className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800">{pendingApprovals}</div>
            <p className="text-xs text-slate-500 mt-1">Requires human review</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm hover:shadow transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Connected Systems</CardTitle>
            <Server className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800">{systems.length}</div>
            <p className="text-xs text-slate-500 mt-1">Active MCP Servers</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm hover:shadow transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Agent Catalog</CardTitle>
            <Users className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800">{agents.length}</div>
            <p className="text-xs text-slate-500 mt-1">Configured Personas</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-slate-800">Task Activity (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Line type="monotone" dataKey="tasks" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6', strokeWidth: 0 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-slate-800">Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis type="number" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} width={80} />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="count" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* MCP Tools Calling Intensity Heatmap Section */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
          <CardTitle className="text-base font-semibold text-slate-800 flex items-center gap-2">
            <Wrench className="w-5 h-5 text-indigo-500" />
            MCP Tools Calling Hotspots (Intensity Heatmap)
          </CardTitle>
          <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
            {toolIntensityData.length} Tools Invoked
          </Badge>
        </CardHeader>
        <CardContent className="pt-6">
          {toolIntensityData.length > 0 ? (
            <div className="space-y-6">
              {/* Heatmap Grid Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {toolIntensityData.map(({ name, count }) => (
                  <div
                    key={name}
                    className={`p-3 rounded-lg border text-center transition-all ${getHeatmapColorClass(count)}`}
                  >
                    <div className="text-xs font-mono truncate mb-1" title={name}>
                      {name}
                    </div>
                    <div className="text-lg font-bold">{count} calls</div>
                  </div>
                ))}
              </div>

              {/* Intensity Scale Legend */}
              <div className="flex items-center gap-4 text-xs text-slate-500 justify-end border-t border-slate-100 pt-3">
                <span className="font-medium">Intensity:</span>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-slate-50 border border-slate-200" />
                  <span>Inactive (0)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-emerald-50 border border-emerald-100" />
                  <span>Low (1-3)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-amber-50 border border-amber-200" />
                  <span>Medium (4-10)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-rose-50 border border-rose-200" />
                  <span>High (11+)</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-slate-500 text-sm">
              No MCP tool invocations recorded.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Activity Table */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="text-base font-semibold text-slate-800 flex items-center gap-2">
            <Clock className="w-5 h-5 text-slate-400" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100 max-h-[400px] overflow-y-auto">
            {allTasks.slice(0, 10).map((task) => (
              <div key={task.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
                <div className="flex items-center gap-4 overflow-hidden">
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                    <GitCommitHorizontal className="w-4 h-4 text-slate-500" />
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-sm font-medium text-slate-800 truncate">{task.user_input}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-slate-400 font-mono">{task.id.split('-')[0]}</span>
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-medium border border-slate-200">
                        {task.taskType || 'BACKGROUND'}
                      </span>
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-medium border border-slate-200">
                        {task.execution_mode || 'pending'}
                      </span>
                      <span className="text-xs text-slate-400">
                        {task.created_at ? new Date(task.created_at).toLocaleString(undefined, {
                          month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'
                        }) : ''}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="shrink-0 ml-4">
                  <Badge className={`uppercase text-[10px] font-bold px-2 py-0.5 border ${getStatusColor(task.status)}`}>
                    {task.status}
                  </Badge>
                </div>
              </div>
            ))}
            {allTasks.length === 0 && (
              <div className="p-8 text-center text-slate-500 text-sm">
                No recent task activity found.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
