import type { KpiCard } from '../types/api';

interface KpiCardsProps {
  kpis: KpiCard[];
}

export function KpiCards({ kpis }: KpiCardsProps) {
  if (kpis.length === 0) return null;

  return (
    <div
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
      data-testid="kpi-cards"
    >
      {kpis.map((kpi) => (
        <div
          key={kpi.label}
          className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {kpi.label}
          </p>
          <p className="mt-1 text-xl font-semibold text-slate-900">
            {typeof kpi.value === 'number' ? kpi.value.toLocaleString('en-US') : kpi.value}
          </p>
          {kpi.subtitle ? (
            <p className="mt-0.5 text-xs text-slate-500">{kpi.subtitle}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}

