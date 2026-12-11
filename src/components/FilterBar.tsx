import React from 'react';
import { RotateCcw } from 'lucide-react';
import { FilterState } from '../types/employee';
import { formatNumber } from '../utils/analytics';

interface FilterBarProps {
  filters: FilterState;
  options: {
    departments: string[];
    jobLevels: string[];
    locations: string[];
    exitTypes: string[];
  };
  onChange: (next: FilterState) => void;
  onReset: () => void;
  cohortHeadcount: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  options,
  onChange,
  onReset,
  cohortHeadcount,
}) => {
  const hasActiveFilter =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All' ||
    filters.exitType !== 'All';

  const selectClass =
    'w-full min-h-[42px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg hover:border-slate-400 focus:outline-none focus:border-[#0F5C5C] focus:ring-2 focus:ring-[#0F5C5C]/20 transition-colors cursor-pointer';

  return (
    <section
      aria-label="Dashboard filters"
      className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 sm:p-5"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] gap-3.5 items-end">
        <div>
          <label
            htmlFor="filter-department"
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            Department
          </label>
          <select
            id="filter-department"
            value={filters.department}
            onChange={(e) => onChange({ ...filters, department: e.target.value })}
            className={selectClass}
          >
            <option value="All">All departments</option>
            {options.departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-job-level"
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            Job Level
          </label>
          <select
            id="filter-job-level"
            value={filters.jobLevel}
            onChange={(e) => onChange({ ...filters, jobLevel: e.target.value })}
            className={selectClass}
          >
            <option value="All">All job levels</option>
            {options.jobLevels.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-location"
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            Location
          </label>
          <select
            id="filter-location"
            value={filters.location}
            onChange={(e) => onChange({ ...filters, location: e.target.value })}
            className={selectClass}
          >
            <option value="All">All locations</option>
            {options.locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-exit-type"
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            Exit Type
          </label>
          <select
            id="filter-exit-type"
            value={filters.exitType}
            onChange={(e) => onChange({ ...filters, exitType: e.target.value })}
            className={selectClass}
          >
            <option value="All">All exit types</option>
            {options.exitTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onReset}
          disabled={!hasActiveFilter}
          className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C] ${
            hasActiveFilter
              ? 'bg-white text-[#0F5C5C] border-[#0F5C5C]/40 hover:bg-[#E9F3F2] cursor-pointer'
              : 'bg-white text-slate-400 border-slate-200 cursor-not-allowed'
          }`}
        >
          <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Reset filters</span>
        </button>
      </div>

      {filters.exitType !== 'All' && (
        <p className="mt-3 text-xs text-slate-600">
          Exit Type filter active: counting{' '}
          <span className="font-medium text-slate-800">{filters.exitType}</span> exits as a
          share of the{' '}
          <span className="font-mono tabular-nums font-medium text-slate-800">
            {formatNumber(cohortHeadcount)}
          </span>{' '}
          employees in the selected cohort.
        </p>
      )}
    </section>
  );
};
