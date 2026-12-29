import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info' | 'error';
}

interface ToastProps {
  toast: ToastMessage | null;
}

export const Toast: React.FC<ToastProps> = ({ toast }) => {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[82px] left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[398px] z-50 pointer-events-none"
    >
      <div
        className={`toast-enter rounded-2xl px-4 py-3 shadow-lg flex items-center gap-2.5 text-[13px] font-medium leading-snug ${
          toast.tone === 'error'
            ? 'bg-[#7F1D1D] text-white'
            : 'bg-[#13201C] text-white'
        }`}
      >
        {toast.tone === 'error' ? (
          <AlertCircle className="w-4 h-4 text-[#FCA5A5] shrink-0" />
        ) : toast.tone === 'info' ? (
          <Info className="w-4 h-4 text-[#9FD3C3] shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-[#7ADCB9] shrink-0" />
        )}
        <span>{toast.text}</span>
      </div>
    </div>
  );
};
