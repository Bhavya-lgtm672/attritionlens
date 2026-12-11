import {
  DashboardMetrics,
  EmployeeRecord,
  ExitReasonMetric,
  FilterState,
  GroupAttritionMetric,
  MonthlyExitMetric,
  OvertimeGroupMetric,
  RatingAttritionMetric,
} from '../types/employee';

export const round1 = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 10) / 10;
};

export const formatPct = (value: number): string => `${round1(value).toFixed(1)}%`;

export const formatNumber = (value: number): string =>
  new Intl.NumberFormat('en-US').format(value);

export const formatPoints = (value: number): string =>
  `${round1(value).toFixed(1)} percentage points`;

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function parseMonthKey(exitDate: string): string | null {
  if (!exitDate) return null;
  const trimmed = exitDate.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}`;
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }
  return null;
}

function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const monthIdx = parseInt(monthStr, 10) - 1;
  const shortYear = yearStr.slice(-2);
  if (monthIdx >= 0 && monthIdx < 12) {
    return `${MONTH_NAMES[monthIdx]} '${shortYear}`;
  }
  return monthKey;
}

/**
 * Filter employees by structural cohort filters (Department, Job Level, Location).
 */
export function getCohortEmployees(
  employees: EmployeeRecord[],
  filters: FilterState
): EmployeeRecord[] {
  return employees.filter((emp) => {
    if (filters.department !== 'All' && emp.Department !== filters.department) {
      return false;
    }
    if (filters.jobLevel !== 'All' && emp.Job_Level !== filters.jobLevel) {
      return false;
    }
    if (filters.location !== 'All' && emp.Location !== filters.location) {
      return false;
    }
    return true;
  });
}

/**
 * Determine whether an employee counts as an exit under the current Exit Type filter.
 * When Exit Type is "All", any row with Attrition === "Yes" counts.
 * When Exit Type is "Voluntary" or "Involuntary", only exits matching that Exit_Type count
 * against the cohort headcount so attrition rates stay meaningful and additive.
 */
export function isExitInScope(emp: EmployeeRecord, exitTypeFilter: string): boolean {
  if (emp.Attrition !== 'Yes') return false;
  if (exitTypeFilter === 'All') return true;
  return emp.Exit_Type === exitTypeFilter;
}

/**
 * Rows exported by "Download filtered data (CSV)".
 * When Exit Type is "All", exports all employees in the filtered cohort.
 * When Exit Type is "Voluntary" or "Involuntary", exports the matching leaver rows.
 */
export function getExportableEmployees(
  employees: EmployeeRecord[],
  filters: FilterState
): EmployeeRecord[] {
  const cohort = getCohortEmployees(employees, filters);
  if (filters.exitType === 'All') return cohort;
  return cohort.filter((emp) => isExitInScope(emp, filters.exitType));
}

function calcGroupBreakdown(
  cohort: EmployeeRecord[],
  keyFn: (emp: EmployeeRecord) => string,
  exitTypeFilter: string
): GroupAttritionMetric[] {
  const map = new Map<string, { headcount: number; exits: number }>();

  for (const emp of cohort) {
    const label = keyFn(emp) || 'Unknown';
    const entry = map.get(label) ?? { headcount: 0, exits: 0 };
    entry.headcount += 1;
    if (isExitInScope(emp, exitTypeFilter)) {
      entry.exits += 1;
    }
    map.set(label, entry);
  }

  return Array.from(map.entries())
    .map(([label, stats]) => ({
      label,
      headcount: stats.headcount,
      exits: stats.exits,
      rate: stats.headcount > 0 ? round1((stats.exits / stats.headcount) * 100) : 0,
    }))
    .sort((a, b) => b.rate - a.rate || b.exits - a.exits || a.label.localeCompare(b.label));
}

function calcRatingBreakdown(
  cohort: EmployeeRecord[],
  getRating: (emp: EmployeeRecord) => number,
  exitTypeFilter: string
): {
  series: RatingAttritionMetric[];
  lowRate: number;
  highRate: number;
  gap: number;
} {
  const buckets = new Map<number, { headcount: number; exits: number }>();
  for (let r = 1; r <= 5; r += 1) {
    buckets.set(r, { headcount: 0, exits: 0 });
  }

  let lowTotal = 0;
  let lowExits = 0;
  let highTotal = 0;
  let highExits = 0;

  for (const emp of cohort) {
    const rating = Math.round(getRating(emp));
    if (rating < 1 || rating > 5) continue;
    const isExit = isExitInScope(emp, exitTypeFilter);
    const bucket = buckets.get(rating)!;
    bucket.headcount += 1;
    if (isExit) bucket.exits += 1;

    if (rating <= 2) {
      lowTotal += 1;
      if (isExit) lowExits += 1;
    } else {
      highTotal += 1;
      if (isExit) highExits += 1;
    }
  }

  const series: RatingAttritionMetric[] = [1, 2, 3, 4, 5].map((rating) => {
    const b = buckets.get(rating)!;
    return {
      rating,
      label: String(rating),
      headcount: b.headcount,
      exits: b.exits,
      rate: b.headcount > 0 ? round1((b.exits / b.headcount) * 100) : 0,
    };
  });

  const lowRate = lowTotal > 0 ? round1((lowExits / lowTotal) * 100) : 0;
  const highRate = highTotal > 0 ? round1((highExits / highTotal) * 100) : 0;
  const gap = round1(lowRate - highRate);

  return { series, lowRate, highRate, gap };
}

export function getFilterOptions(employees: EmployeeRecord[]) {
  const departments = Array.from(new Set(employees.map((e) => e.Department).filter(Boolean))).sort();
  const jobLevels = Array.from(new Set(employees.map((e) => e.Job_Level).filter(Boolean))).sort();
  const locations = Array.from(new Set(employees.map((e) => e.Location).filter(Boolean))).sort();
  const exitTypes = Array.from(
    new Set(employees.filter((e) => e.Attrition === 'Yes').map((e) => e.Exit_Type).filter(Boolean))
  ).sort();

  return { departments, jobLevels, locations, exitTypes };
}

export function computeDashboardMetrics(
  employees: EmployeeRecord[],
  filters: FilterState
): DashboardMetrics {
  const cohort = getCohortEmployees(employees, filters);
  const headcount = cohort.length;
  const exits = cohort.filter((emp) => isExitInScope(emp, filters.exitType));
  const exitsCount = exits.length;
  const activeCount = cohort.filter((emp) => emp.Attrition !== 'Yes').length;
  const attritionRate = headcount > 0 ? round1((exitsCount / headcount) * 100) : 0;

  const voluntaryExitsCount = exits.filter((e) => e.Exit_Type === 'Voluntary').length;
  const involuntaryExitsCount = exits.filter((e) => e.Exit_Type === 'Involuntary').length;
  const voluntaryShare =
    exitsCount > 0 ? round1((voluntaryExitsCount / exitsCount) * 100) : 0;

  const totalTenure = exits.reduce(
    (sum, emp) => sum + (Number.isFinite(emp.Tenure_Years) ? emp.Tenure_Years : 0),
    0
  );
  const avgLeaverTenure = exitsCount > 0 ? round1(totalTenure / exitsCount) : 0;

  const byDepartment = calcGroupBreakdown(cohort, (e) => e.Department, filters.exitType);
  const byJobLevel = calcGroupBreakdown(cohort, (e) => e.Job_Level, filters.exitType);
  const byLocation = calcGroupBreakdown(cohort, (e) => e.Location, filters.exitType);

  // Exit reasons
  const reasonMap = new Map<string, number>();
  for (const emp of exits) {
    const reason = emp.Exit_Reason?.trim() || 'Unspecified';
    reasonMap.set(reason, (reasonMap.get(reason) ?? 0) + 1);
  }
  const exitReasons: ExitReasonMetric[] = Array.from(reasonMap.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      share: exitsCount > 0 ? round1((count / exitsCount) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));

  // Overtime overall
  const otYes = cohort.filter((e) => e.Overtime === 'Yes');
  const otNo = cohort.filter((e) => e.Overtime === 'No');
  const otYesExits = otYes.filter((e) => isExitInScope(e, filters.exitType)).length;
  const otNoExits = otNo.filter((e) => isExitInScope(e, filters.exitType)).length;
  const otYesRate = otYes.length > 0 ? round1((otYesExits / otYes.length) * 100) : 0;
  const otNoRate = otNo.length > 0 ? round1((otNoExits / otNo.length) * 100) : 0;
  const otGap = round1(otYesRate - otNoRate);

  // Overtime grouped bar chart dimension
  // Dynamically pick the richest visible grouping dimension so grouped bar stays informative even when filtered
  let overtimeGroupDimension = 'Department';
  let groupExtractor: (e: EmployeeRecord) => string = (e) => e.Department;
  if (filters.department !== 'All' && filters.jobLevel === 'All') {
    overtimeGroupDimension = 'Job Level';
    groupExtractor = (e) => e.Job_Level;
  } else if (filters.department !== 'All' && filters.jobLevel !== 'All' && filters.location === 'All') {
    overtimeGroupDimension = 'Location';
    groupExtractor = (e) => e.Location;
  } else if (filters.department !== 'All' && filters.jobLevel !== 'All' && filters.location !== 'All') {
    overtimeGroupDimension = 'Selection';
    groupExtractor = () => 'Selected Cohort';
  }

  const otGroupMap = new Map<
    string,
    { yesHeadcount: number; yesExits: number; noHeadcount: number; noExits: number }
  >();
  for (const emp of cohort) {
    const g = groupExtractor(emp) || 'Unknown';
    const curr = otGroupMap.get(g) ?? {
      yesHeadcount: 0,
      yesExits: 0,
      noHeadcount: 0,
      noExits: 0,
    };
    const isExit = isExitInScope(emp, filters.exitType);
    if (emp.Overtime === 'Yes') {
      curr.yesHeadcount += 1;
      if (isExit) curr.yesExits += 1;
    } else {
      curr.noHeadcount += 1;
      if (isExit) curr.noExits += 1;
    }
    otGroupMap.set(g, curr);
  }

  const overtimeGrouped: OvertimeGroupMetric[] = Array.from(otGroupMap.entries())
    .map(([group, stats]) => {
      const yesRate =
        stats.yesHeadcount > 0 ? round1((stats.yesExits / stats.yesHeadcount) * 100) : 0;
      const noRate =
        stats.noHeadcount > 0 ? round1((stats.noExits / stats.noHeadcount) * 100) : 0;
      return {
        group,
        yesRate,
        yesExits: stats.yesExits,
        yesHeadcount: stats.yesHeadcount,
        noRate,
        noExits: stats.noExits,
        noHeadcount: stats.noHeadcount,
        gap: round1(yesRate - noRate),
      };
    })
    .sort((a, b) => b.yesRate - a.yesRate || b.gap - a.gap);

  // Monthly exits timeline (chronological)
  const monthMap = new Map<string, number>();
  for (const emp of exits) {
    const mk = parseMonthKey(emp.Exit_Date);
    if (!mk) continue;
    monthMap.set(mk, (monthMap.get(mk) ?? 0) + 1);
  }

  // Fill any intermediate months if dataset has a date range so timeline has continuous x-axis
  const sortedKeys = Array.from(monthMap.keys()).sort();
  const monthlyExits: MonthlyExitMetric[] = [];
  if (sortedKeys.length > 0) {
    const [startY, startM] = sortedKeys[0].split('-').map(Number);
    const [endY, endM] = sortedKeys[sortedKeys.length - 1].split('-').map(Number);
    const totalSpan = (endY - startY) * 12 + (endM - startM);
    if (totalSpan >= 0 && totalSpan <= 36) {
      let y = startY;
      let m = startM;
      for (let i = 0; i <= totalSpan; i += 1) {
        const key = `${y}-${String(m).padStart(2, '0')}`;
        monthlyExits.push({
          monthKey: key,
          label: formatMonthLabel(key),
          exits: monthMap.get(key) ?? 0,
        });
        m += 1;
        if (m > 12) {
          m = 1;
          y += 1;
        }
      }
    } else {
      for (const key of sortedKeys) {
        monthlyExits.push({
          monthKey: key,
          label: formatMonthLabel(key),
          exits: monthMap.get(key) ?? 0,
        });
      }
    }
  }

  const peakMonth =
    monthlyExits.length > 0
      ? monthlyExits.reduce((best, item) => (item.exits > best.exits ? item : best), monthlyExits[0])
      : null;

  // Job Satisfaction & Manager Rating breakdowns
  const satStats = calcRatingBreakdown(cohort, (e) => e.Job_Satisfaction, filters.exitType);
  const mgrStats = calcRatingBreakdown(cohort, (e) => e.Manager_Rating, filters.exitType);

  // Strong Performers (Performance_Rating 4 or 5)
  const strongCohort = cohort.filter((e) => e.Performance_Rating >= 4);
  const strongExits = strongCohort.filter((e) => isExitInScope(e, filters.exitType));
  const strongRate =
    strongCohort.length > 0 ? round1((strongExits.length / strongCohort.length) * 100) : 0;

  const strongReasonMap = new Map<string, number>();
  for (const emp of strongExits) {
    const r = emp.Exit_Reason?.trim() || 'Unspecified';
    strongReasonMap.set(r, (strongReasonMap.get(r) ?? 0) + 1);
  }
  const strongTopReasons = Array.from(strongReasonMap.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      share: strongExits.length > 0 ? round1((count / strongExits.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason))
    .slice(0, 3);

  // Strong performers segmented by Department (or Job Level if filtered to 1 department)
  let strongSegmentLabel = 'Department';
  let strongSegExtractor: (e: EmployeeRecord) => string = (e) => e.Department;
  if (filters.department !== 'All' && filters.jobLevel === 'All') {
    strongSegmentLabel = 'Job Level';
    strongSegExtractor = (e) => e.Job_Level;
  } else if (filters.department !== 'All' && filters.jobLevel !== 'All' && filters.location === 'All') {
    strongSegmentLabel = 'Location';
    strongSegExtractor = (e) => e.Location;
  }

  const strongSegMap = new Map<
    string,
    { headcount: number; exits: number; reasons: Map<string, number> }
  >();
  for (const emp of strongCohort) {
    const seg = strongSegExtractor(emp) || 'Unknown';
    const curr = strongSegMap.get(seg) ?? {
      headcount: 0,
      exits: 0,
      reasons: new Map<string, number>(),
    };
    curr.headcount += 1;
    if (isExitInScope(emp, filters.exitType)) {
      curr.exits += 1;
      const reason = emp.Exit_Reason?.trim() || 'Unspecified';
      curr.reasons.set(reason, (curr.reasons.get(reason) ?? 0) + 1);
    }
    strongSegMap.set(seg, curr);
  }

  const strongBySegment = Array.from(strongSegMap.entries())
    .map(([segment, data]) => {
      const top3 = Array.from(data.reasons.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 3)
        .map(([reason, count]) => `${reason} (${count})`)
        .join(', ');
      return {
        segment,
        headcount: data.headcount,
        exits: data.exits,
        rate: data.headcount > 0 ? round1((data.exits / data.headcount) * 100) : 0,
        topReasons: top3 || 'No exits',
      };
    })
    .sort((a, b) => b.rate - a.rate || b.exits - a.exits);

  return {
    headcount,
    activeCount,
    exitsCount,
    attritionRate,
    voluntaryExitsCount,
    involuntaryExitsCount,
    voluntaryShare,
    avgLeaverTenure,

    byDepartment,
    byJobLevel,
    byLocation,

    exitReasons,

    overtimeOverall: {
      yesHeadcount: otYes.length,
      yesExits: otYesExits,
      yesRate: otYesRate,
      noHeadcount: otNo.length,
      noExits: otNoExits,
      noRate: otNoRate,
      gap: otGap,
    },
    overtimeGrouped,
    overtimeGroupDimension,

    monthlyExits,
    peakMonth,

    byJobSatisfaction: satStats.series,
    lowSatRate: satStats.lowRate,
    highSatRate: satStats.highRate,
    satGap: satStats.gap,

    byManagerRating: mgrStats.series,
    lowMgrRate: mgrStats.lowRate,
    highMgrRate: mgrStats.highRate,
    mgrGap: mgrStats.gap,

    strongPerformers: {
      headcount: strongCohort.length,
      exits: strongExits.length,
      rate: strongRate,
      topReasons: strongTopReasons,
      bySegment: strongBySegment,
      segmentLabel: strongSegmentLabel,
    },
  };
}
