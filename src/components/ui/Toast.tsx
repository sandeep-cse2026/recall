import React, { useEffect } from 'react';
import { ToastMessage } from '../../types/note';
import { X, CheckCircle, Info, AlertTriangle } from 'lucide-react';

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  return (
    <div
      className="fixed z-50 flex flex-col space-y-2 pointer-events-none left-3 right-3 sm:left-auto sm:right-6 max-w-sm w-auto sm:w-full"
      style={{ bottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

const ToastItem: React.FC<{ toast: ToastMessage; onDismiss: (id: string) => void }> = ({
  toast,
  onDismiss,
}) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <div className="pointer-events-auto flex items-center justify-between p-3.5 bg-zinc-900/95 dark:bg-zinc-100/95 text-zinc-100 dark:text-zinc-900 rounded-xl shadow-xl text-xs sm:text-sm border border-zinc-800 dark:border-zinc-200 transition-all duration-200 animate-in fade-in slide-in-from-bottom-2">
      <div className="flex items-center space-x-2.5 min-w-0 pr-2">
        {toast.type === 'success' && (
          <CheckCircle className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
        )}
        {toast.type === 'warning' && (
          <AlertTriangle className="w-4 h-4 text-amber-400 dark:text-amber-600 shrink-0" />
        )}
        {(!toast.type || toast.type === 'info') && (
          <Info className="w-4 h-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
        )}
        <span className="truncate">{toast.message}</span>
      </div>

      <div className="flex items-center space-x-2 shrink-0">
        {toast.action && (
          <button
            onClick={() => {
              toast.action?.onClick();
              onDismiss(toast.id);
            }}
            className="px-2 py-1 text-xs font-semibold rounded bg-zinc-800 dark:bg-zinc-200 hover:bg-zinc-700 dark:hover:bg-zinc-300 text-zinc-200 dark:text-zinc-800 transition-colors"
          >
            {toast.action.label}
          </button>
        )}
        <button
          onClick={() => onDismiss(toast.id)}
          className="text-zinc-400 hover:text-zinc-200 dark:text-zinc-500 dark:hover:text-zinc-800 p-1 rounded-md"
          aria-label="Dismiss toast"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
