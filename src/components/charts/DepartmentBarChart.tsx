import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GroupAttritionMetric } from '../../types/employee';
import { formatNumber, formatPct } from '../../utils/analytics';

interface DepartmentBarChartProps {
  data: GroupAttritionMetric[];
  avgRate: number;
  takeaway: string;
}

export const DepartmentBarChart: React.FC<DepartmentBarChartProps> = ({
  data,
  avgRate,
  takeaway,
}) => {
  const maxRate = Math.max(45, ...data.map((d) => d.rate + 8));

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
      <div className="mb-4">
        <p className="text-xs font-medium text-slate-500">
          Attrition rate by Department · sorted high to low
        </p>
        <h3 className="mt-1 text-base sm:text-[17px] font-semibold text-slate-900 leading-snug">
          {takeaway}
        </h3>
      </div>

      {data.length === 0 ? (
        <div className="h-[280px] flex items-center justify-center text-sm text-slate-500">
          No department records match the current filters.
        </div>
      ) : (
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 8, right: 48, left: 4, bottom: 4 }}
              barCategoryGap="24%"
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="#E2E8F0"
              />
              <XAxis
                type="number"
                domain={[0, Math.ceil(maxRate / 10) * 10]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={120}
                tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#F1F5F9' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as GroupAttritionMetric;
                  return (
                    <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 shadow-sm text-xs">
                      <p className="font-semibold text-slate-900 mb-1">{item.label}</p>
                      <p className="text-slate-700 font-mono tabular-nums">
                        Attrition rate: <strong className="text-[#0F5C5C]">{formatPct(item.rate)}</strong>
                      </p>
                      <p className="text-slate-600 font-mono tabular-nums mt-0.5">
                        Exits: {formatNumber(item.exits)} / {formatNumber(item.headcount)} employees
                      </p>
                    </div>
                  );
                }}
              />
              {avgRate > 0 && (
                <ReferenceLine
                  x={avgRate}
                  stroke="#94A3B8"
                  strokeDasharray="4 4"
                  label={{
                    value: `Avg ${formatPct(avgRate)}`,
                    position: 'top',
                    fill: '#475569',
                    fontSize: 11,
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
              )}
              <Bar dataKey="rate" radius={[0, 4, 4, 0]} maxBarSize={26}>
                {data.map((entry, idx) => (
                  <Cell
                    key={entry.label}
                    fill={
                      idx === 0
                        ? '#0F5C5C'
                        : entry.rate >= avgRate
                          ? '#237B78'
                          : '#82B8B4'
                    }
                  />
                ))}
                <LabelList
                  dataKey="rate"
                  position="right"
                  formatter={(v: unknown) => `${Number(v).toFixed(1)}%`}
                  style={{
                    fontSize: 11.5,
                    fill: '#1E293B',
                    fontFamily: 'IBM Plex Mono',
                    fontWeight: 500,
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
};
