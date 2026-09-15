'use client';

import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { cn } from './utils';

export type AlertType = 'success' | 'error' | 'info';

export interface AlertInput {
  type: AlertType;
  /** Optional; defaults from alert type when omitted. */
  title?: string;
  message?: string;
  durationMs?: number;
}

interface AlertItem extends Omit<AlertInput, 'title'> {
  id: string;
  title: string;
}

type AlertListener = (alert: AlertItem) => void;

let alertListener: AlertListener | null = null;

const DEFAULT_TITLES: Record<AlertType, string> = {
  success: 'Success',
  error: 'Error',
  info: 'Info',
};

/** Imperative API — works outside React (e.g. mutation callbacks). */
export function showAlert(input: AlertInput) {
  if (!alertListener) {
    return;
  }

  alertListener({
    ...input,
    title: input.title?.trim() || DEFAULT_TITLES[input.type],
    id: crypto.randomUUID(),
  });
}

const typeStyles: Record<
  AlertType,
  { container: string; icon: typeof CheckCircle2 }
> = {
  success: {
    container:
      'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/80 dark:text-emerald-100',
    icon: CheckCircle2,
  },
  error: {
    container:
      'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/80 dark:text-rose-100',
    icon: AlertCircle,
  },
  info: {
    container:
      'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/80 dark:text-amber-100',
    icon: Info,
  },
};

const iconStyles: Record<AlertType, string> = {
  success: 'text-emerald-600 dark:text-emerald-400',
  error: 'text-rose-600 dark:text-rose-400',
  info: 'text-amber-600 dark:text-amber-400',
};

function AlertCard({
  alert,
  onDismiss,
}: {
  alert: AlertItem;
  onDismiss: (id: string) => void;
}) {
  const config = typeStyles[alert.type];
  const Icon = config.icon;

  useEffect(() => {
    const timeout = window.setTimeout(
      () => onDismiss(alert.id),
      alert.durationMs ?? 6000,
    );
    return () => window.clearTimeout(timeout);
  }, [alert.durationMs, alert.id, onDismiss]);

  return (
    <div
      role="alert"
      className={cn(
        'pointer-events-auto flex w-full max-w-sm gap-3 rounded-xl border p-4 shadow-lg backdrop-blur-sm',
        config.container,
      )}
    >
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', iconStyles[alert.type])} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{alert.title}</p>
        {alert.message ? (
          <p className="mt-1 text-sm opacity-90">{alert.message}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(alert.id)}
        className="shrink-0 rounded-md p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
        aria-label="Dismiss alert"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

interface AlertContextValue {
  show: (input: AlertInput) => void;
}

const AlertContext = createContext<AlertContextValue | undefined>(undefined);

export function AlertProvider({ children }: { children: ReactNode }) {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setAlerts((current) => current.filter((item) => item.id !== id));
  }, []);

  const show = useCallback((input: AlertInput) => {
    const item: AlertItem = {
      ...input,
      title: input.title?.trim() || DEFAULT_TITLES[input.type],
      id: crypto.randomUUID(),
    };
    setAlerts((current) => [...current, item]);
  }, []);

  useEffect(() => {
    alertListener = (item) => {
      setAlerts((current) => [...current, item]);
    };
    return () => {
      alertListener = null;
    };
  }, []);

  return (
    <AlertContext.Provider value={{ show }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-4 z-[100] flex w-full max-w-sm flex-col gap-3"
      >
        {alerts.map((alert) => (
          <AlertCard key={alert.id} alert={alert} onDismiss={dismiss} />
        ))}
      </div>
    </AlertContext.Provider>
  );
}

export function useAlert() {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error('useAlert must be used within AlertProvider');
  }
  return context;
}
