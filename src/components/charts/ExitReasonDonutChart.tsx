import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ExitReasonMetric } from '../../types/employee';
import { formatNumber, formatPct } from '../../utils/analytics';

interface ExitReasonDonutChartProps {
  data: ExitReasonMetric[];
  totalExits: number;
  takeaway: string;
}

const SLICE_COLORS = [
  '#0F5C5C',
  '#1F7E7A',
  '#3D9F98',
  '#6CBDB7',
  '#B8743B',
  '#64748B',
  '#94A3B8',
];

export const ExitReasonDonutChart: React.FC<ExitReasonDonutChartProps> = ({
  data,
  totalExits,
  takeaway,
}) => {
  return (
    <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
      <div className="mb-4">
        <p className="text-xs font-medium text-slate-500">
          Exits by Exit Reason · share of recorded exits
        </p>
        <h3 className="mt-1 text-base sm:text-[17px] font-semibold text-slate-900 leading-snug">
          {takeaway}
        </h3>
      </div>

      {data.length === 0 || totalExits === 0 ? (
        <div className="h-[290px] flex items-center justify-center text-sm text-slate-500">
          No exit reasons recorded for the active selection.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-[210px_1fr] gap-4 items-center min-h-[290px]">
          <div className="relative h-[220px] w-full max-w-[220px] mx-auto">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="reason"
                  cx="50%"
                  cy="50%"
                  innerRadius="58%"
                  outerRadius="88%"
                  paddingAngle={2}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                >
                  {data.map((entry, idx) => (
                    <Cell
                      key={entry.reason}
                      fill={SLICE_COLORS[idx % SLICE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as ExitReasonMetric;
                    return (
                      <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 shadow-sm text-xs">
                        <p className="font-semibold text-slate-900 mb-1">{item.reason}</p>
                        <p className="text-slate-700 font-mono tabular-nums">
                          {formatNumber(item.count)} exits ({formatPct(item.share)})
                        </p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono tabular-nums text-2xl font-semibold text-slate-900 leading-none">
                {formatNumber(totalExits)}
              </span>
              <span className="mt-1 text-[11px] font-medium text-slate-500">
                Total exits
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {data.map((item, idx) => (
              <div
                key={item.reason}
                className="flex items-center justify-between gap-3 text-xs border-b border-slate-100 pb-2 last:border-b-0 last:pb-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: SLICE_COLORS[idx % SLICE_COLORS.length] }}
                    aria-hidden="true"
                  />
                  <span className="text-slate-700 font-medium truncate">
                    {item.reason}
                  </span>
                </div>
                <div className="font-mono tabular-nums text-slate-900 whitespace-nowrap shrink-0">
                  <span className="font-semibold">{formatNumber(item.count)}</span>
                  <span className="text-slate-400 mx-1.5">·</span>
                  <span className="text-slate-600">{formatPct(item.share)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  );
};
