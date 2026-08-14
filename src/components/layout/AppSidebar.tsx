import { Link, useLocation } from '@tanstack/react-router';
import { LayoutDashboard, MessageSquare, Activity, ShieldCheck, Workflow, Server, BarChart, LucideIcon, Waypoints, Bot, ListTodo } from 'lucide-react';

const SidebarItem = ({ to, icon: Icon, label, badge }: { to: string, icon: LucideIcon, label: string, badge?: number }) => {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      className={`group flex items-center px-3 py-3 my-1 rounded-lg transition-colors overflow-hidden ${
        isActive ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
      }`}
      title={label}
    >
      <Icon className="w-5 h-5 flex-shrink-0" />
      <span className="ml-3 font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 w-0 group-hover:w-auto">
        {label}
      </span>
      {badge !== undefined && badge > 0 && (
        <span className="ml-auto bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0">
          {badge}
        </span>
      )}
    </Link>
  );
};

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function AppSidebar() {
  const { data: approvals = [] } = useQuery({
    queryKey: ['approvals'],
    queryFn: api.approvals.list,
    refetchInterval: 5000,
  });

  const pendingApprovalsCount = approvals.filter(a => a.status === 'pending').length;

  return (
    <aside className="group w-16 hover:w-56 transition-all duration-300 ease-in-out bg-zinc-900 border-r border-zinc-800 flex flex-col z-20 shadow-xl overflow-hidden fixed h-full">
      <div className="h-16 flex items-center gap-3 px-3 border-b border-zinc-800/80 flex-shrink-0">
        <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-blue-400 shadow-sm flex-shrink-0">
          <Waypoints className="w-5 h-5" />
        </div>
        <div className="min-w-0 opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 whitespace-nowrap">
          <div className="text-sm font-semibold text-white tracking-tight leading-5">OpsNexus</div>
          <div className="text-[11px] font-medium text-zinc-500 leading-4">Agentic Ops Platform</div>
        </div>
      </div>
      
      <div className="flex-1 px-2 py-4 flex flex-col gap-1 overflow-y-auto overflow-x-hidden">
        <SidebarItem to="/" icon={LayoutDashboard} label="Dashboard" />
        <SidebarItem to="/chat" icon={MessageSquare} label="Chat" />
        <SidebarItem to="/trace" icon={Activity} label="Trace" />
        <SidebarItem to="/approvals" icon={ShieldCheck} label="Approvals" badge={pendingApprovalsCount} />
        <SidebarItem to="/tasks" icon={ListTodo} label="Tasks Mgmt" />
        <div className="h-px bg-zinc-800 my-2 mx-2"></div>
        <SidebarItem to="/agents" icon={Bot} label="Agents" />
        <SidebarItem to="/sop" icon={Workflow} label="SOP Templates" />
        {/* <SidebarItem to="/schedules" icon={Calendar} label="Schedules" /> */}
        <SidebarItem to="/systems" icon={Server} label="Systems" />
        <SidebarItem to="/analytics" icon={BarChart} label="Analytics" />
      </div>
    </aside>
  );
}
