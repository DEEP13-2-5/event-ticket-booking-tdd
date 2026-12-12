import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  kind: ToastKind;
  title?: string;
  message: string;
}

interface ToastApi {
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
}

interface ToastContextValue {
  toast: ToastApi;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let toastSequence = 0;

const styles: Record<ToastKind, { wrap: string; icon: string; Icon: typeof CheckCircle2 }> = {
  success: {
    wrap: 'border-sage/50 bg-[#f4f7ec]',
    icon: 'text-[#4f6b3e]',
    Icon: CheckCircle2,
  },
  error: {
    wrap: 'border-ember/30 bg-[#fff1eb]',
    icon: 'text-ember',
    Icon: AlertTriangle,
  },
  info: {
    wrap: 'border-ink/15 bg-paper',
    icon: 'text-ink/70',
    Icon: Info,
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (kind: ToastKind, message: string, title?: string) => {
      const id = ++toastSequence;
      setItems((current) => [...current.slice(-3), { id, kind, message, title }]);
      window.setTimeout(() => dismiss(id), 4600);
    },
    [dismiss],
  );

  const toast = useMemo<ToastApi>(
    () => ({
      success: (message, title) => push('success', message, title),
      error: (message, title) => push('error', message, title),
      info: (message, title) => push('info', message, title),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        className="pointer-events-none fixed bottom-4 right-4 z-[120] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 sm:bottom-6 sm:right-6"
        aria-live="polite"
        role="status"
      >
        {items.map((item) => {
          const config = styles[item.kind];
          const Icon = config.Icon;
          return (
            <div
              key={item.id}
              className={`animate-toast-in pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-lift ${config.wrap}`}
            >
              <Icon className={`mt-0.5 size-5 shrink-0 ${config.icon}`} aria-hidden />
              <div className="min-w-0 flex-1">
                {item.title ? (
                  <p className="text-sm font-bold text-ink">{item.title}</p>
                ) : null}
                <p className={`text-sm leading-snug ${item.title ? 'mt-0.5 text-ink/65' : 'text-ink/80'}`}>
                  {item.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="rounded-full p-1 text-ink/40 transition hover:bg-ink/5 hover:text-ink"
                aria-label="Dismiss notification"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}
