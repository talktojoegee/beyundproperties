import {
  CRM_LEAD_SOURCES,
  CRM_PIPELINE_COLORS,
  CRM_PAYMENT_METHODS,
  CRM_ACTIVITY_TYPES,
} from '@saas/constants';
import type {
  CrmLeadSourceStatDto,
  CrmPipelineStageStatDto,
} from '@saas/types';
import { resolveApiAssetUrl } from './property-utils';

export function resolveContactImageUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }
  return resolveApiAssetUrl(url);
}

export function getContactTypeAccent(type: string): {
  frame: string;
  glow: string;
  avatar: string;
  badge: 'gray' | 'green' | 'red' | 'amber' | 'blue' | 'brand' | 'violet';
} {
  switch (type) {
    case 'client':
      return {
        frame: 'from-emerald-400 to-teal-600',
        glow: 'bg-emerald-400',
        avatar: 'bg-gradient-to-br from-emerald-500 to-teal-600',
        badge: 'green',
      };
    case 'vendor':
      return {
        frame: 'from-amber-400 to-orange-500',
        glow: 'bg-amber-400',
        avatar: 'bg-gradient-to-br from-amber-500 to-orange-500',
        badge: 'amber',
      };
    case 'lead':
      return {
        frame: 'from-brand-500 to-violet-600',
        glow: 'bg-brand-500',
        avatar: 'bg-gradient-to-br from-brand-500 to-violet-600',
        badge: 'violet',
      };
    default:
      return {
        frame: 'from-sky-400 to-blue-600',
        glow: 'bg-sky-400',
        avatar: 'bg-gradient-to-br from-sky-500 to-blue-600',
        badge: 'blue',
      };
  }
}

export function getLeadSourceLabel(source: string): string {
  return (
    CRM_LEAD_SOURCES.find((item) => item.value === source)?.label ?? source
  );
}

export function getActivityTypeLabel(type: string): string {
  return CRM_ACTIVITY_TYPES.find((item) => item.value === type)?.label ?? type;
}

export function getStageBadgeTone(
  color: string,
): 'gray' | 'green' | 'red' | 'amber' | 'blue' | 'brand' | 'violet' {
  const tones: Record<
    string,
    'gray' | 'green' | 'red' | 'amber' | 'blue' | 'brand' | 'violet'
  > = {
    gray: 'gray',
    blue: 'blue',
    green: 'green',
    amber: 'amber',
    violet: 'violet',
    red: 'red',
    brand: 'brand',
  };
  return tones[color] ?? 'gray';
}

export function getStageGlassAccent(color: string): {
  glow: string;
  ring: string;
  dot: string;
  border: string;
} {
  const accents: Record<
    string,
    { glow: string; ring: string; dot: string; border: string }
  > = {
    gray: {
      glow: 'from-slate-400/30 via-slate-300/10 to-transparent',
      ring: 'ring-slate-300/30',
      dot: 'bg-slate-400 shadow-slate-400/50',
      border: 'border-l-slate-400',
    },
    blue: {
      glow: 'from-sky-400/35 via-sky-300/10 to-transparent',
      ring: 'ring-sky-300/35',
      dot: 'bg-sky-400 shadow-sky-400/50',
      border: 'border-l-sky-500',
    },
    green: {
      glow: 'from-emerald-400/35 via-emerald-300/10 to-transparent',
      ring: 'ring-emerald-300/35',
      dot: 'bg-emerald-400 shadow-emerald-400/50',
      border: 'border-l-emerald-500',
    },
    amber: {
      glow: 'from-amber-400/35 via-amber-300/10 to-transparent',
      ring: 'ring-amber-300/35',
      dot: 'bg-amber-400 shadow-amber-400/50',
      border: 'border-l-amber-500',
    },
    violet: {
      glow: 'from-violet-400/35 via-violet-300/10 to-transparent',
      ring: 'ring-violet-300/35',
      dot: 'bg-violet-400 shadow-violet-400/50',
      border: 'border-l-violet-500',
    },
    red: {
      glow: 'from-rose-400/35 via-rose-300/10 to-transparent',
      ring: 'ring-rose-300/35',
      dot: 'bg-rose-400 shadow-rose-400/50',
      border: 'border-l-rose-500',
    },
    brand: {
      glow: 'from-brand-400/35 via-brand-300/10 to-transparent',
      ring: 'ring-brand-300/35',
      dot: 'bg-brand-500 shadow-brand-500/50',
      border: 'border-l-brand-600',
    },
  };
  return accents[color] ?? accents.gray;
}

export function formatContactName(
  firstName?: string | null,
  lastName?: string | null,
): string {
  return [firstName, lastName].filter(Boolean).join(' ') || '—';
}

export function getActivityTypeAccent(type: string): {
  bg: string;
  iconColor: string;
  border: string;
} {
  switch (type) {
    case 'call':
      return {
        bg: 'bg-sky-500/10',
        iconColor: 'text-sky-600',
        border: 'border-l-sky-500',
      };
    case 'email':
      return {
        bg: 'bg-violet-500/10',
        iconColor: 'text-violet-600',
        border: 'border-l-violet-500',
      };
    case 'meeting':
      return {
        bg: 'bg-amber-500/10',
        iconColor: 'text-amber-600',
        border: 'border-l-amber-500',
      };
    case 'task':
      return {
        bg: 'bg-emerald-500/10',
        iconColor: 'text-emerald-600',
        border: 'border-l-emerald-500',
      };
    default:
      return {
        bg: 'bg-slate-500/10',
        iconColor: 'text-slate-600',
        border: 'border-l-slate-400',
      };
  }
}

export function getPaymentMethodLabel(method: string): string {
  return (
    CRM_PAYMENT_METHODS.find((item) => item.value === method)?.label ?? method
  );
}

export function getCrmAvgDealValue(stats?: {
  pipelineValue?: string;
  openLeads?: number;
  avgDealValue?: string;
}): string {
  const openLeads = stats?.openLeads ?? 0;
  const pipeline = Number.parseFloat(stats?.pipelineValue ?? '0') || 0;

  if (openLeads > 0 && pipeline > 0) {
    return (pipeline / openLeads).toFixed(2);
  }

  return stats?.avgDealValue ?? '0';
}

export const CRM_STAGE_CHART_COLORS: Record<string, string> = {
  gray: '#94a3b8',
  blue: '#38bdf8',
  green: '#34d399',
  amber: '#fbbf24',
  violet: '#a78bfa',
  red: '#f87171',
  brand: '#c00000',
};

export const CRM_SOURCE_CHART_COLORS = [
  '#c00000',
  '#38bdf8',
  '#34d399',
  '#fbbf24',
  '#a78bfa',
  '#f87171',
  '#64748b',
] as const;

export function getCrmStageChartColor(color: string): string {
  return CRM_STAGE_CHART_COLORS[color] ?? CRM_STAGE_CHART_COLORS.gray;
}

export type CrmPipelineBoardColumn = {
  stage: {
    id: string;
    slug: string;
    label: string;
    color: string;
    isWon: boolean;
    isLost: boolean;
  };
  leads: Array<{ source: string; value: string | null }>;
};

function sumLeadValues(leads: Array<{ value: string | null }>): string {
  const total = leads.reduce(
    (sum, lead) => sum + (Number.parseFloat(lead.value ?? '0') || 0),
    0,
  );
  return total.toFixed(2);
}

export function buildPipelineByStageFromBoard(
  board: CrmPipelineBoardColumn[],
): CrmPipelineStageStatDto[] {
  return board.map((column) => ({
    id: column.stage.id,
    slug: column.stage.slug,
    label: column.stage.label,
    color: column.stage.color,
    isWon: column.stage.isWon,
    isLost: column.stage.isLost,
    count: column.leads.length,
    value: sumLeadValues(column.leads),
  }));
}

export function buildLeadsBySourceFromBoard(
  board: CrmPipelineBoardColumn[],
): CrmLeadSourceStatDto[] {
  const counts = new Map<string, number>();

  for (const column of board) {
    for (const lead of column.leads) {
      counts.set(lead.source, (counts.get(lead.source) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .map(([source, count]) => ({ source, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
}

export function pipelineStatsHaveCounts(
  stages: CrmPipelineStageStatDto[],
): boolean {
  return stages.some((stage) => stage.count > 0);
}

export { CRM_PIPELINE_COLORS };
