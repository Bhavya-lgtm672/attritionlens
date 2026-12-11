import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RatingAttritionMetric } from '../../types/employee';
import { formatNumber, formatPct } from '../../utils/analytics';

interface RatingsBarChartProps {
  jobSatisfaction: RatingAttritionMetric[];
  lowSatRate: number;
  highSatRate: number;
  managerRating: RatingAttritionMetric[];
  lowMgrRate: number;
  highMgrRate: number;
  takeaway: string;
}

const SingleRatingChart: React.FC<{
  title: string;
  lowRate: number;
  highRate: number;
  data: RatingAttritionMetric[];
  maxY: number;
}> = ({ title, lowRate, highRate, data, maxY }) => {
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
        <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#B45309]" aria-hidden="true" />
            <span>Low (1–2): {formatPct(lowRate)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0F5C5C]" aria-hidden="true" />
            <span>3–5: {formatPct(highRate)}</span>
          </span>
        </div>
      </div>

      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 20, right: 12, left: -12, bottom: 4 }}
            barCategoryGap="24%"
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: '#334155', fontFamily: 'IBM Plex Mono' }}
              axisLine={{ stroke: '#CBD5E1' }}
              tickLine={false}
              label={{
                value: 'Rating (1 = Low, 5 = High)',
                position: 'insideBottom',
                offset: -2,
                style: { fontSize: 11, fill: '#64748B' },
              }}
              height={38}
            />
            <YAxis
              domain={[0, maxY]}
              tickFormatter={(v) => `${v}%`}
              tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: '#F1F5F9' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const item = payload[0].payload as RatingAttritionMetric;
                return (
                  <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 shadow-sm text-xs">
                    <p className="font-semibold text-slate-900 mb-1">
                      {title} — Rating {item.rating}
                    </p>
                    <p className="text-slate-700 font-mono tabular-nums">
                      Attrition rate:{' '}
                      <strong className={item.rating <= 2 ? 'text-[#B45309]' : 'text-[#0F5C5C]'}>
                        {formatPct(item.rate)}
                      </strong>
                    </p>
                    <p className="text-slate-600 font-mono tabular-nums mt-0.5">
                      Exits: {formatNumber(item.exits)} / {formatNumber(item.headcount)} employees
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="rate" radius={[4, 4, 0, 0]} maxBarSize={42}>
              {data.map((entry) => (
                <Cell
                  key={entry.rating}
                  fill={entry.rating <= 2 ? '#B45309' : '#0F5C5C'}
                />
              ))}
              <LabelList
                dataKey="rate"
                position="top"
                formatter={(v: unknown) => `${Number(v).toFixed(1)}%`}
                style={{
                  fontSize: 11,
                  fill: '#1E293B',
                  fontFamily: 'IBM Plex Mono',
                  fontWeight: 500,
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const RatingsBarChart: React.FC<RatingsBarChartProps> = ({
  jobSatisfaction,
  lowSatRate,
  highSatRate,
  managerRating,
  lowMgrRate,
  highMgrRate,
  takeaway,
}) => {
  const maxVal = Math.max(
    45,
    ...jobSatisfaction.map((d) => d.rate + 10),
    ...managerRating.map((d) => d.rate + 10)
  );
  const maxY = Math.ceil(maxVal / 10) * 10;

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
      <div className="mb-5">
        <p className="text-xs font-medium text-slate-500">
          Attrition rate by Job Satisfaction (1–5) and by Manager Rating (1–5) · synchronized scale
        </p>
        <h3 className="mt-1 text-base sm:text-[17px] font-semibold text-slate-900 leading-snug">
          {takeaway}
        </h3>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
        <SingleRatingChart
          title="Job Satisfaction (1–5)"
          lowRate={lowSatRate}
          highRate={highSatRate}
          data={jobSatisfaction}
          maxY={maxY}
        />
        <div className="lg:border-l lg:border-slate-200 lg:pl-10">
          <SingleRatingChart
            title="Manager Rating (1–5)"
            lowRate={lowMgrRate}
            highRate={highMgrRate}
            data={managerRating}
            maxY={maxY}
          />
        </div>
      </div>
    </article>
  );
};
