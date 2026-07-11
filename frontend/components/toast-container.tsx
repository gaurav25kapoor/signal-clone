'use client';

import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToastStore } from '../store/useToastStore';

export default function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[70] flex w-[320px] max-w-[calc(100vw-2rem)] flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon = toast.kind === 'success' ? CheckCircle2 : toast.kind === 'error' ? XCircle : Info;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 24, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.98 }}
              className="pointer-events-auto rounded-lg border border-gray-200 bg-white p-3 shadow-xl shadow-black/10 dark:border-zinc-800 dark:bg-[#1d1f23]"
            >
              <div className="flex items-start gap-3">
                <Icon className={`mt-0.5 h-4 w-4 ${toast.kind === 'error' ? 'text-red-500' : toast.kind === 'success' ? 'text-green-500' : 'text-[#2c6bed]'}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-gray-900 dark:text-white">{toast.title}</p>
                  {toast.description && (
                    <p className="mt-0.5 truncate text-xs font-medium text-gray-500 dark:text-gray-400">
                      {toast.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-zinc-800 dark:hover:text-gray-200"
                  title="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
