import { XCircle, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { useState, useEffect } from 'react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastOptions {
  message: string;
  type?: ToastType;
  duration?: number;
}

interface Toast extends ToastOptions {
  id: string;
}

// Global state for toasts (simple pub/sub without heavy libraries)
let toasts: Toast[] = [];
type Listener = (toasts: Toast[]) => void;
const listeners = new Set<Listener>();

const notify = (toastsUpdate: Toast[]) => {
  toasts = toastsUpdate;
  listeners.forEach(listener => listener(toasts));
};

export const toast = {
  show: ({ message, type = 'info', duration = 4000 }: ToastOptions) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast = { id, message, type, duration };
    notify([...toasts, newToast]);

    if (duration > 0) {
      setTimeout(() => {
        toast.dismiss(id);
      }, duration);
    }
  },
  error: (message: string, duration?: number) => toast.show({ message, type: 'error', duration }),
  success: (message: string, duration?: number) => toast.show({ message, type: 'success', duration }),
  warning: (message: string, duration?: number) => toast.show({ message, type: 'warning', duration }),
  info: (message: string, duration?: number) => toast.show({ message, type: 'info', duration }),
  dismiss: (id: string) => {
    notify(toasts.filter(t => t.id !== id));
  }
};

const icons = {
  success: <CheckCircle2 className="w-5 h-5 text-emerald-500" />,
  error: <XCircle className="w-5 h-5 text-red-500" />,
  warning: <AlertTriangle className="w-5 h-5 text-amber-500" />,
  info: <Info className="w-5 h-5 text-blue-500" />
};

const styles = {
  success: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  error: 'bg-red-50 text-red-900 border-red-200',
  warning: 'bg-amber-50 text-amber-900 border-amber-200',
  info: 'bg-blue-50 text-blue-900 border-blue-200'
};

export function ToastContainer() {
  const [currentToasts, setCurrentToasts] = useState<Toast[]>(toasts);

  useEffect(() => {
    const listener = (newToasts: Toast[]) => setCurrentToasts(newToasts);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  if (currentToasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {currentToasts.map(t => (
        <div 
          key={t.id}
          className={`flex items-start gap-3 p-4 border rounded-lg shadow-lg max-w-md w-full pointer-events-auto transform transition-all duration-300 animate-in slide-in-from-right-full ${styles[t.type || 'info']}`}
        >
          <div className="shrink-0 mt-0.5">
            {icons[t.type || 'info']}
          </div>
          <div className="flex-1 text-sm font-medium">
            {t.message}
          </div>
          <button 
            onClick={() => toast.dismiss(t.id)}
            className="shrink-0 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <XCircle className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
