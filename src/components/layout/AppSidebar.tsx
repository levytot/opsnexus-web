import { Link, useLocation } from '@tanstack/react-router';
import { LayoutDashboard, MessageSquare, Activity, ShieldCheck, FileCode, Server, BarChart, LucideIcon, Users, MonitorPlay } from 'lucide-react';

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
    <aside className="w-16 hover:w-56 transition-all duration-300 ease-in-out bg-zinc-900 border-r border-zinc-800 flex flex-col z-20 shadow-xl overflow-hidden fixed h-full">
      <div className="h-14 flex items-center justify-center border-b border-zinc-800 flex-shrink-0">
        <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold text-xl tracking-tighter">
          O
        </div>
        <span className="ml-3 font-bold text-white whitespace-nowrap opacity-0 group-hover:opacity-100 hidden">OpsNexus</span>
      </div>
      
      <div className="flex-1 px-2 py-4 flex flex-col gap-1 overflow-y-auto overflow-x-hidden">
        <SidebarItem to="/" icon={LayoutDashboard} label="Dashboard" />
        <SidebarItem to="/chat" icon={MessageSquare} label="Chat" />
        <SidebarItem to="/tasks" icon={Activity} label="Tasks" />
        <SidebarItem to="/trace" icon={MonitorPlay} label="Trace" />
        <SidebarItem to="/approvals" icon={ShieldCheck} label="Approvals" badge={pendingApprovalsCount} />
        <div className="h-px bg-zinc-800 my-2 mx-2"></div>
        <SidebarItem to="/agent-profiles" icon={Users} label="Agent Profiles" />
        <SidebarItem to="/sop" icon={FileCode} label="SOP Templates" />
        <SidebarItem to="/systems" icon={Server} label="Systems" />
        <SidebarItem to="/analytics" icon={BarChart} label="Analytics" />
      </div>
    </aside>
  );
}
