'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from 'react';
import { createPortal } from 'react-dom';
import { X, Check, AlertCircle, Info } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
  isExiting?: boolean;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

const TOAST_DURATION = 4500;
const SLIDE_OUT_MS = 300;

const TOAST_CONFIG: Record<ToastType, { color: string; icon: React.ReactNode }> = {
  success: {
    color: '#4a9d6f',
    icon: <Check size={17} strokeWidth={2.5} />,
  },
  error: {
    color: '#ff6b4a',
    icon: <AlertCircle size={17} strokeWidth={2.5} />,
  },
  info: {
    color: '#4c7a92',
    icon: <Info size={17} strokeWidth={2.5} />,
  },
};

function ToastItem({
  toast,
  onClose,
}: {
  toast: Toast;
  onClose: (id: string) => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => onClose(toast.id), TOAST_DURATION);
    return () => clearTimeout(timer);
  }, [toast.id, onClose]);

  const { color, icon } = TOAST_CONFIG[toast.type];

  return (
    <div
      role="alert"
      style={{
        display: 'flex',
        alignItems: 'center',
        width: '22rem',
        maxWidth: 'calc(100vw - 3rem)',
        background: 'rgba(255, 248, 242, 0.98)',
        border: '1px solid rgba(28, 42, 50, 0.13)',
        borderRadius: '14px',
        boxShadow: '0 16px 40px rgba(28, 42, 50, 0.16)',
        overflow: 'hidden',
        animation: toast.isExiting
          ? 'toastSlideOut 0.3s ease-in both'
          : 'toastSlideIn 0.4s cubic-bezier(0.34, 1.4, 0.64, 1) both',
      }}
    >
      {/* Left accent strip — stretches full height */}
      <div
        style={{
          alignSelf: 'stretch',
          width: '5px',
          flexShrink: 0,
          backgroundColor: color,
        }}
      />

      {/* Icon */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          paddingLeft: '0.875rem',
          paddingRight: '0.5rem',
          color,
          flexShrink: 0,
        }}
      >
        {icon}
      </div>

      {/* Message — single line with ellipsis */}
      <p
        style={{
          flex: 1,
          padding: '0.875rem 0',
          fontSize: '0.875rem',
          fontWeight: 500,
          color: '#1c2a32',
          lineHeight: 1.4,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          margin: 0,
        }}
      >
        {toast.message}
      </p>

      {/* Close button — vertically centered */}
      <button
        onClick={() => onClose(toast.id)}
        aria-label="Zamknij"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          width: '2.25rem',
          height: '2.25rem',
          color: 'rgba(28, 42, 50, 0.35)',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          borderRadius: '8px',
          margin: '0 0.25rem',
          transition: 'color 0.15s ease, background 0.15s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.color = '#1c2a32';
          e.currentTarget.style.background = 'rgba(28, 42, 50, 0.07)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.color = 'rgba(28, 42, 50, 0.35)';
          e.currentTarget.style.background = 'none';
        }}
      >
        <X size={14} strokeWidth={2} />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isExiting: true } : t)),
    );
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, SLIDE_OUT_MS);
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info') => {
      const id = Math.random().toString(36).slice(2);
      setToasts((prev) => [...prev, { id, message, type }]);
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {mounted &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              bottom: '1.5rem',
              right: '1.5rem',
              zIndex: 9999,
              display: 'flex',
              flexDirection: 'column',
              gap: '0.625rem',
              alignItems: 'flex-end',
              pointerEvents: 'none',
            }}
          >
            {toasts.map((toast) => (
              <div key={toast.id} style={{ pointerEvents: 'auto' }}>
                <ToastItem toast={toast} onClose={removeToast} />
              </div>
            ))}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
}
