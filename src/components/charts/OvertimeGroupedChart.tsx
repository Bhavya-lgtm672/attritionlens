import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardMetrics, OvertimeGroupMetric } from '../../types/employee';
import { formatNumber, formatPct } from '../../utils/analytics';

interface OvertimeGroupedChartProps {
  overall: DashboardMetrics['overtimeOverall'];
  grouped: OvertimeGroupMetric[];
  groupDimension: string;
  takeaway: string;
}

export const OvertimeGroupedChart: React.FC<OvertimeGroupedChartProps> = ({
  overall,
  grouped,
  groupDimension,
  takeaway,
}) => {
  const maxVal = Math.max(
    45,
    ...grouped.map((g) => Math.max(g.yesRate, g.noRate) + 8)
  );

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
      <div className="mb-3">
        <p className="text-xs font-medium text-slate-500">
          Attrition rate with Overtime Yes vs. No · grouped by {groupDimension}
        </p>
        <h3 className="mt-1 text-base sm:text-[17px] font-semibold text-slate-900 leading-snug">
          {takeaway}
        </h3>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 font-mono tabular-nums">
          <span>
            Overtime Yes:{' '}
            <strong className="text-[#0F5C5C]">{formatPct(overall.yesRate)}</strong> (
            {formatNumber(overall.yesExits)}/{formatNumber(overall.yesHeadcount)})
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            Overtime No:{' '}
            <strong className="text-slate-800">{formatPct(overall.noRate)}</strong> (
            {formatNumber(overall.noExits)}/{formatNumber(overall.noHeadcount)})
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            Gap:{' '}
            <strong className="text-slate-900">
              {overall.gap > 0 ? `+${overall.gap.toFixed(1)}` : overall.gap.toFixed(1)} pp
            </strong>
          </span>
        </div>
      </div>

      {grouped.length === 0 ? (
        <div className="h-[270px] flex items-center justify-center text-sm text-slate-500">
          No overtime comparison data available.
        </div>
      ) : (
        <div className="h-[275px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={grouped}
              margin={{ top: 10, right: 12, left: -8, bottom: 16 }}
              barGap={4}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="group"
                tick={{ fontSize: 11, fill: '#334155' }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
                interval={0}
                tickFormatter={(val: string) =>
                  val.length > 12 ? `${val.slice(0, 11)}…` : val
                }
              />
              <YAxis
                domain={[0, Math.ceil(maxVal / 10) * 10]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#F1F5F9' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as OvertimeGroupMetric;
                  return (
                    <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 shadow-sm text-xs">
                      <p className="font-semibold text-slate-900 mb-1.5">{item.group}</p>
                      <p className="text-slate-700 font-mono tabular-nums">
                        Overtime Yes:{' '}
                        <strong className="text-[#0F5C5C]">{formatPct(item.yesRate)}</strong>{' '}
                        ({item.yesExits}/{item.yesHeadcount})
                      </p>
                      <p className="text-slate-700 font-mono tabular-nums mt-0.5">
                        Overtime No:{' '}
                        <strong className="text-slate-800">{formatPct(item.noRate)}</strong>{' '}
                        ({item.noExits}/{item.noHeadcount})
                      </p>
                      <p className="text-slate-500 font-mono tabular-nums mt-1 pt-1 border-t border-slate-100">
                        Gap: {item.gap > 0 ? `+${item.gap.toFixed(1)}` : item.gap.toFixed(1)} pp
                      </p>
                    </div>
                  );
                }}
              />
              <Legend
                verticalAlign="top"
                align="right"
                height={28}
                iconType="square"
                iconSize={10}
                wrapperStyle={{ fontSize: 12, color: '#475569' }}
              />
              <Bar
                dataKey="yesRate"
                name="Overtime: Yes"
                fill="#0F5C5C"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
              />
              <Bar
                dataKey="noRate"
                name="Overtime: No"
                fill="#9BC4C1"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
};
