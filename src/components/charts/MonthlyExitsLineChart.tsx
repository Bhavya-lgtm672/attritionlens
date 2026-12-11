import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MonthlyExitMetric } from '../../types/employee';
import { formatNumber } from '../../utils/analytics';

interface MonthlyExitsLineChartProps {
  data: MonthlyExitMetric[];
  takeaway: string;
}

export const MonthlyExitsLineChart: React.FC<MonthlyExitsLineChartProps> = ({
  data,
  takeaway,
}) => {
  const maxExits = Math.max(5, ...data.map((d) => d.exits + 4));

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
      <div className="mb-4">
        <p className="text-xs font-medium text-slate-500">
          Exits by month · chronological trend from Exit Date
        </p>
        <h3 className="mt-1 text-base sm:text-[17px] font-semibold text-slate-900 leading-snug">
          {takeaway}
        </h3>
      </div>

      {data.length === 0 ? (
        <div className="h-[295px] flex items-center justify-center text-sm text-slate-500">
          No dated exits found in the current selection.
        </div>
      ) : (
        <div className="h-[295px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 14, right: 16, left: -12, bottom: 12 }}
            >
              <defs>
                <linearGradient id="monthlyExitsWash" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0F5C5C" stopOpacity={0.14} />
                  <stop offset="95%" stopColor="#0F5C5C" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#475569', fontFamily: 'IBM Plex Mono' }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                allowDecimals={false}
                domain={[0, Math.ceil(maxExits / 5) * 5]}
                tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as MonthlyExitMetric;
                  return (
                    <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 shadow-sm text-xs">
                      <p className="font-semibold text-slate-900 mb-1">{item.label}</p>
                      <p className="text-slate-700 font-mono tabular-nums">
                        Exits: <strong className="text-[#0F5C5C]">{formatNumber(item.exits)}</strong>
                      </p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="exits"
                stroke="#0F5C5C"
                strokeWidth={2.5}
                fill="url(#monthlyExitsWash)"
                dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#0F5C5C', strokeWidth: 2 }}
                activeDot={{ r: 5.5, fill: '#0F5C5C', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
};
