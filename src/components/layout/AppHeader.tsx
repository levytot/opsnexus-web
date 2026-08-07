import { Search, ChevronDown, Bell, User } from 'lucide-react';

export function AppHeader() {
  const hasNotifications = true;

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-10">
      {/* Search Bar */}
      <div className="flex items-center flex-1">
        <div className="relative w-96 flex items-center group">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 group-focus-within:text-blue-500" />
          <input 
            type="text" 
            placeholder="Search commands, SOPs, tasks... (⌘K)" 
            className="w-full pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
          <div className="absolute right-3 flex gap-1">
            <kbd className="text-[10px] font-sans px-1.5 py-0.5 rounded border border-slate-200 bg-white text-slate-400">⌘</kbd>
            <kbd className="text-[10px] font-sans px-1.5 py-0.5 rounded border border-slate-200 bg-white text-slate-400">K</kbd>
          </div>
        </div>
      </div>

      {/* Right Toolbar */}
      <div className="flex items-center gap-6">
        {/* Tenant Selector */}
        <div className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 px-2 py-1 rounded-md transition-colors">
          <div className="w-5 h-5 rounded bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold">
            A
          </div>
          <span className="text-sm font-medium text-slate-700">Acme Corp (Prod)</span>
          <ChevronDown className="w-4 h-4 text-slate-400" />
        </div>

        {/* Notifications */}
        <div className="relative cursor-pointer text-slate-500 hover:text-slate-800 transition-colors">
          <Bell className="w-5 h-5" />
          {hasNotifications && (
            <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
          )}
        </div>

        {/* User Profile */}
        <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden border border-slate-300 cursor-pointer">
          <User className="w-4 h-4 text-slate-500" />
        </div>
      </div>
    </header>
  );
}
