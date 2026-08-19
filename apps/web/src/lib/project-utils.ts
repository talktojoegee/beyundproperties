export function getTaskStatusBadgeTone(
  status: string,
): 'gray' | 'green' | 'red' | 'amber' | 'blue' | 'brand' | 'violet' {
  const tones: Record<
    string,
    'gray' | 'green' | 'red' | 'amber' | 'blue' | 'brand' | 'violet'
  > = {
    todo: 'gray',
    in_progress: 'blue',
    review: 'amber',
    done: 'green',
    cancelled: 'red',
  };
  return tones[status] ?? 'gray';
}

export const PROJECT_STATUS_CHART_COLORS: Record<string, string> = {
  planning: '#94a3b8',
  active: '#3b82f6',
  on_hold: '#f59e0b',
  completed: '#10b981',
  cancelled: '#f87171',
};

export const PROJECT_PRIORITY_CHART_COLORS: Record<string, string> = {
  low: '#94a3b8',
  medium: '#38bdf8',
  high: '#f59e0b',
  urgent: '#ef4444',
};

export const PROJECT_TASK_STATUS_CHART_COLORS: Record<string, string> = {
  todo: '#94a3b8',
  in_progress: '#38bdf8',
  review: '#f59e0b',
  done: '#34d399',
  cancelled: '#f87171',
};

export function getProjectStatusChartColor(status: string) {
  return PROJECT_STATUS_CHART_COLORS[status] ?? '#64748b';
}

export function getProjectPriorityChartColor(priority: string) {
  return PROJECT_PRIORITY_CHART_COLORS[priority] ?? '#64748b';
}

export function getProjectTaskStatusChartColor(status: string) {
  return PROJECT_TASK_STATUS_CHART_COLORS[status] ?? '#64748b';
}

export function getTaskStatusGlassAccent(status: string): {
  glow: string;
  ring: string;
  dot: string;
  border: string;
} {
  const accents: Record<
    string,
    { glow: string; ring: string; dot: string; border: string }
  > = {
    todo: {
      glow: 'from-slate-400/30 via-slate-300/10 to-transparent',
      ring: 'ring-slate-300/30',
      dot: 'bg-slate-400 shadow-slate-400/50',
      border: 'border-l-slate-400',
    },
    in_progress: {
      glow: 'from-sky-400/35 via-sky-300/10 to-transparent',
      ring: 'ring-sky-300/35',
      dot: 'bg-sky-400 shadow-sky-400/50',
      border: 'border-l-sky-500',
    },
    review: {
      glow: 'from-amber-400/35 via-amber-300/10 to-transparent',
      ring: 'ring-amber-300/35',
      dot: 'bg-amber-400 shadow-amber-400/50',
      border: 'border-l-amber-500',
    },
    done: {
      glow: 'from-emerald-400/35 via-emerald-300/10 to-transparent',
      ring: 'ring-emerald-300/35',
      dot: 'bg-emerald-400 shadow-emerald-400/50',
      border: 'border-l-emerald-500',
    },
    cancelled: {
      glow: 'from-rose-400/35 via-rose-300/10 to-transparent',
      ring: 'ring-rose-300/35',
      dot: 'bg-rose-400 shadow-rose-400/50',
      border: 'border-l-rose-500',
    },
  };
  return accents[status] ?? accents.todo;
}
