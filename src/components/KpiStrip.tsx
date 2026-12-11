import React from 'react';
import { DashboardMetrics, FilterState } from '../types/employee';
import { formatNumber, formatPct } from '../utils/analytics';

interface KpiStripProps {
  metrics: DashboardMetrics;
  filters: FilterState;
}

export const KpiStrip: React.FC<KpiStripProps> = ({ metrics, filters }) => {
  const cards = [
    {
      label: 'Headcount',
      value: formatNumber(metrics.headcount),
      detail: `${formatNumber(metrics.activeCount)} active employees`,
      emphasize: false,
    },
    {
      label: filters.exitType === 'All' ? 'Exits' : `${filters.exitType} Exits`,
      value: formatNumber(metrics.exitsCount),
      detail:
        filters.exitType === 'All'
          ? `${formatNumber(metrics.voluntaryExitsCount)} voluntary · ${formatNumber(metrics.involuntaryExitsCount)} involuntary`
          : `Out of ${formatNumber(metrics.headcount)} in cohort`,
      emphasize: false,
    },
    {
      label: 'Attrition Rate',
      value: formatPct(metrics.attritionRate),
      detail: 'Exits ÷ headcount × 100',
      emphasize: true,
    },
    {
      label: 'Voluntary Exits',
      value: formatPct(metrics.voluntaryShare),
      detail:
        metrics.exitsCount > 0
          ? `${formatNumber(metrics.voluntaryExitsCount)} of ${formatNumber(metrics.exitsCount)} exits`
          : 'No exits in selection',
      emphasize: false,
    },
    {
      label: 'Avg. Tenure of Leavers',
      value: metrics.exitsCount > 0 ? `${metrics.avgLeaverTenure.toFixed(1)} yrs` : '—',
      detail:
        metrics.exitsCount > 0
          ? 'Mean years before exit'
          : 'No exits in selection',
      emphasize: false,
    },
  ];

  return (
    <section aria-label="Key attrition metrics">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 border border-slate-200 rounded-xl bg-white divide-y md:divide-y-0 md:divide-x divide-slate-200 overflow-hidden">
        {cards.map((card) => (
          <div
            key={card.label}
            className={`p-5 flex flex-col justify-between gap-2 ${
              card.emphasize ? 'bg-[#F5FAFA]' : 'bg-white'
            }`}
          >
            <span className="text-xs font-medium text-slate-600">{card.label}</span>
            <span
              className={`font-mono tabular-nums text-2xl sm:text-[28px] font-semibold tracking-tight leading-none ${
                card.emphasize ? 'text-[#0F5C5C]' : 'text-slate-900'
              }`}
            >
              {card.value}
            </span>
            <span className="text-xs text-slate-500 leading-snug">{card.detail}</span>
          </div>
        ))}
      </div>
    </section>
  );
};
