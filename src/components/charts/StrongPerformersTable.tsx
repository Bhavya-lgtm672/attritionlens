import React from 'react';
import { StrongPerformerSummary } from '../../types/employee';
import { formatNumber, formatPct } from '../../utils/analytics';

interface StrongPerformersTableProps {
  data: StrongPerformerSummary;
  overallAttritionRate: number;
  takeaway: string;
}

export const StrongPerformersTable: React.FC<StrongPerformersTableProps> = ({
  data,
  overallAttritionRate,
  takeaway,
}) => {
  const overallTopReasonsText =
    data.topReasons.length > 0
      ? data.topReasons
          .map((r) => `${r.reason} (${formatNumber(r.count)} · ${formatPct(r.share)})`)
          .join('  /  ')
      : 'No exits recorded';

  return (
    <section
      id="strong-performers"
      aria-labelledby="strong-performers-heading"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 scroll-mt-20"
    >
      <div className="mb-5">
        <p className="text-xs font-medium text-slate-500">
          Strong performers · Performance Rating 4 or 5
        </p>
        <h3
          id="strong-performers-heading"
          className="mt-1 text-base sm:text-[17px] font-semibold text-slate-900 leading-snug"
        >
          {takeaway}
        </h3>
      </div>

      {data.headcount === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">
          No employees with Performance Rating 4 or 5 match the active filters.
        </div>
      ) : (
        <>
          {/* Highlighted overall strong performers summary strip */}
          <div className="mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[auto_auto_auto_1fr] gap-4 sm:gap-6 bg-[#F6FAFA] border border-[#CFE0DF] rounded-lg px-4 py-3.5 items-center">
            <div>
              <span className="block text-xs text-slate-500">Headcount (Rating 4–5)</span>
              <span className="font-mono tabular-nums text-lg font-semibold text-slate-900">
                {formatNumber(data.headcount)}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Exits</span>
              <span className="font-mono tabular-nums text-lg font-semibold text-slate-900">
                {formatNumber(data.exits)}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Attrition Rate</span>
              <span className="font-mono tabular-nums text-lg font-semibold text-[#0F5C5C]">
                {formatPct(data.rate)}
              </span>
            </div>
            <div className="sm:col-span-2 lg:col-span-1 lg:border-l lg:border-[#D8E7E6] lg:pl-6">
              <span className="block text-xs text-slate-500">Top 3 exit reasons</span>
              <span className="text-sm font-medium text-slate-800">
                {overallTopReasonsText}
              </span>
            </div>
          </div>

          {/* Segment breakdown table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">{data.segmentLabel}</th>
                  <th className="py-2.5 px-4 text-right font-medium">Headcount</th>
                  <th className="py-2.5 px-4 text-right font-medium">Exits</th>
                  <th className="py-2.5 px-4 text-right font-medium">Attrition Rate</th>
                  <th className="py-2.5 pl-4 font-medium">Top 3 Exit Reasons</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {data.bySegment.map((row) => {
                  const aboveAvg = row.rate > overallAttritionRate && row.exits > 0;
                  return (
                    <tr
                      key={row.segment}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 pr-4 font-medium text-slate-900 whitespace-nowrap">
                        {row.segment}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {formatNumber(row.headcount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {formatNumber(row.exits)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={
                            aboveAvg
                              ? 'font-semibold text-[#B45309]'
                              : 'font-semibold text-[#0F5C5C]'
                          }
                        >
                          {formatPct(row.rate)}
                        </span>
                      </td>
                      <td className="py-3 pl-4 text-xs sm:text-sm text-slate-600">
                        {row.topReasons}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
};
