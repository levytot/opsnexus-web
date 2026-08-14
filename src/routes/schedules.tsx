import { createRoute } from '@tanstack/react-router';
import { Route as rootRoute } from './__root';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Play, Pause, RefreshCw, Clock } from 'lucide-react';
import { schedulesApi } from '../features/schedules/schedules.api';
import { Schedule } from '../types/schedule.types';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/schedules',
  component: SchedulesPage,
});

function SchedulesPage() {
  const queryClient = useQueryClient();

  const { data: schedules = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ['schedules'],
    queryFn: () => schedulesApi.list(),
  });

  const pauseMutation = useMutation({
    mutationFn: schedulesApi.pause,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['schedules'] }),
  });

  const resumeMutation = useMutation({
    mutationFn: schedulesApi.resume,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['schedules'] }),
  });

  const triggerMutation = useMutation({
    mutationFn: schedulesApi.trigger,
    onSuccess: (data) => alert(`Successfully triggered! Created Task ID: ${data.taskId}`),
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-6 h-6 text-amber-500" />
            Schedules
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Automate recurring tasks and health checks using robust cron schedules.
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button className="bg-amber-600 hover:bg-amber-700 text-white">
            + New Schedule
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-slate-400">Loading schedules...</div>
      ) : schedules.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-slate-600 font-medium text-lg">No Schedules Configured</h3>
          <p className="text-slate-400 text-sm mt-1">Configure your first recurring schedule to automate operations.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {schedules.map((sched: Schedule) => (
            <div key={sched.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-slate-900 text-base">{sched.name}</span>
                  <Badge variant={sched.status === 'active' ? 'success' : 'secondary'}>
                    {sched.status}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="font-mono bg-slate-50 border border-slate-100 px-2 py-0.5 rounded text-amber-600 font-medium">
                    cron: {sched.cronExpression}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Next: {sched.nextRunAt ? new Date(sched.nextRunAt).toLocaleString() : 'N/A'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => triggerMutation.mutate(sched.id)}
                  className="flex items-center gap-1 text-slate-700 border-slate-200 hover:bg-slate-50"
                >
                  <Play className="w-3.5 h-3.5" /> Trigger
                </Button>
                {sched.status === 'active' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => pauseMutation.mutate(sched.id)}
                    className="flex items-center gap-1 text-amber-600 border-amber-100 hover:bg-amber-50"
                  >
                    <Pause className="w-3.5 h-3.5" /> Pause
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => resumeMutation.mutate(sched.id)}
                    className="flex items-center gap-1 text-emerald-600 border-emerald-100 hover:bg-emerald-50"
                  >
                    <Play className="w-3.5 h-3.5" /> Resume
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
