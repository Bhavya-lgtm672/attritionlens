import {
  AttritionStory,
  DashboardMetrics,
  FilterState,
  RecommendedAction,
} from '../types/employee';
import { formatNumber, formatPct, round1 } from './analytics';

function describeFraction(rate: number): string {
  if (rate >= 48) return 'nearly 1 in 2';
  if (rate >= 32) return 'roughly 1 in 3';
  if (rate >= 24) return 'about 1 in 4';
  if (rate >= 19) return 'about 1 in 5';
  return `${formatPct(rate)} of`;
}

export function getChartTakeaways(metrics: DashboardMetrics, filters: FilterState) {
  const topDept = metrics.byDepartment[0];
  const lowDept = metrics.byDepartment[metrics.byDepartment.length - 1];

  const deptTitle = !topDept
    ? 'No department data in the current filter selection'
    : metrics.byDepartment.length === 1
      ? `${topDept.label} records a ${formatPct(topDept.rate)} attrition rate (${formatNumber(topDept.exits)} of ${formatNumber(topDept.headcount)})`
      : `${topDept.label} loses ${describeFraction(topDept.rate)} employees (${formatPct(topDept.rate)}), vs. ${formatPct(lowDept.rate)} in ${lowDept.label}`;

  const topReason = metrics.exitReasons[0];
  const secondReason = metrics.exitReasons[1];
  const reasonTitle = !topReason
    ? 'No recorded exits in the current selection'
    : secondReason
      ? `${topReason.reason} (${formatPct(topReason.share)}) and ${secondReason.reason} (${formatPct(secondReason.share)}) lead exit reasons`
      : `${topReason.reason} accounts for ${formatPct(topReason.share)} of recorded exits`;

  const ot = metrics.overtimeOverall;
  const otTitle =
    ot.yesHeadcount === 0 && ot.noHeadcount === 0
      ? 'No overtime records in the current selection'
      : ot.gap > 0
        ? `Overtime is associated with a ${ot.gap.toFixed(1)}-point higher attrition rate (${formatPct(ot.yesRate)} vs. ${formatPct(ot.noRate)})`
        : ot.gap < 0
          ? `Non-overtime staff show higher attrition (${formatPct(ot.noRate)} vs. ${formatPct(ot.yesRate)})`
          : `Attrition is identical for overtime and non-overtime staff (${formatPct(ot.yesRate)})`;

  const peak = metrics.peakMonth;
  const monthlyTitle =
    metrics.monthlyExits.length === 0 || !peak
      ? 'No monthly exit dates recorded in this selection'
      : `Monthly exits peak at ${formatNumber(peak.exits)} in ${peak.label} across ${metrics.monthlyExits.length} months`;

  const satDiff = metrics.satGap;
  const mgrDiff = metrics.mgrGap;
  const ratingsTitle =
    metrics.headcount === 0
      ? 'No satisfaction or manager rating data available'
      : `Low satisfaction (1–2: ${formatPct(metrics.lowSatRate)}) and low manager ratings (1–2: ${formatPct(metrics.lowMgrRate)}) are associated with higher attrition`;

  const sp = metrics.strongPerformers;
  const spGap = round1(sp.rate - metrics.attritionRate);
  const spTitle =
    sp.headcount === 0
      ? 'No strong performers (Rating 4–5) in the current selection'
      : sp.exits === 0
        ? `All ${formatNumber(sp.headcount)} strong performers (Rating 4–5) were retained in this selection`
        : spGap > 0
          ? `Strong performers leave at ${formatPct(sp.rate)} — ${spGap.toFixed(1)} points above the ${formatPct(metrics.attritionRate)} selection average`
          : `Strong performers show ${formatPct(sp.rate)} attrition (${formatNumber(sp.exits)} of ${formatNumber(sp.headcount)}), led by ${sp.topReasons[0]?.reason ?? 'recorded exits'}`;

  // Silence unused param warning if needed while keeping signature extensible
  void filters;
  void satDiff;
  void mgrDiff;

  return {
    deptTitle,
    reasonTitle,
    otTitle,
    monthlyTitle,
    ratingsTitle,
    spTitle,
  };
}

function buildScopeDescription(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(filters.department);
  if (filters.jobLevel !== 'All') parts.push(filters.jobLevel);
  if (filters.location !== 'All') parts.push(filters.location);
  const cohortText = parts.length > 0 ? parts.join(' · ') : 'all departments, levels, and locations';
  if (filters.exitType !== 'All') {
    return `${cohortText} (${filters.exitType.toLowerCase()} exits only)`;
  }
  return cohortText;
}

export function generateAttritionStory(
  metrics: DashboardMetrics,
  filters: FilterState
): AttritionStory {
  const scopeText = buildScopeDescription(filters);

  if (metrics.headcount === 0) {
    return {
      headline: 'No employees match the active filter combination.',
      context:
        'Adjust or reset the Department, Job Level, Location, or Exit Type filters above to inspect attrition patterns.',
      insights: [],
      actions: [],
    };
  }

  if (metrics.exitsCount === 0) {
    return {
      headline: `Zero exits recorded across ${formatNumber(metrics.headcount)} employees in ${scopeText}.`,
      context: `Within ${scopeText}, all ${formatNumber(metrics.headcount)} employees in scope show 0.0% attrition for the active exit filter.`,
      insights: [
        {
          label: 'Retention baseline',
          text: `No employees left under the active filters (${formatNumber(metrics.headcount)} headcount, 0 exits). Broaden the filters to compare against organization-wide attrition patterns.`,
        },
      ],
      actions: [
        {
          title: 'Document retention practices in this cohort',
          rationale:
            'High-stability groups often maintain balanced workloads, regular feedback, and clear role expectations.',
          successMeasure:
            'Target: maintain attrition below 10.0% over the next 2 quarters and capture 3 repeatable manager practices.',
        },
      ],
    };
  }

  const topDept = metrics.byDepartment[0];
  const topLevel = metrics.byJobLevel[0];
  const topLocation = metrics.byLocation[0];
  const topReason = metrics.exitReasons[0];
  const ot = metrics.overtimeOverall;
  const sp = metrics.strongPerformers;

  // 1. Headline: pick the single biggest, clearest finding with its exact number
  let headline: string;
  if (metrics.byDepartment.length > 1 && topDept && topDept.rate >= ot.yesRate - 2) {
    headline = `${topDept.label} leads attrition at ${formatPct(topDept.rate)} (${formatNumber(topDept.exits)} of ${formatNumber(topDept.headcount)}), while overtime is associated with a ${ot.gap.toFixed(1)}-point attrition jump across the workforce.`;
  } else if (ot.yesHeadcount > 0 && ot.noHeadcount > 0 && ot.gap >= 8) {
    headline = `Overtime is associated with ${formatPct(ot.yesRate)} attrition — ${ot.gap.toFixed(1)} percentage points higher than non-overtime staff (${formatPct(ot.noRate)}).`;
  } else if (topDept) {
    headline = `Attrition stands at ${formatPct(metrics.attritionRate)} across ${formatNumber(metrics.headcount)} employees, led by ${topDept.label} at ${formatPct(topDept.rate)}.`;
  } else {
    headline = `Overall attrition is ${formatPct(metrics.attritionRate)}, with ${formatNumber(metrics.exitsCount)} exits across ${formatNumber(metrics.headcount)} employees.`;
  }

  // 2. Context: overall headcount, exits, attrition rate, voluntary share, average tenure
  const exitScopePhrase =
    filters.exitType === 'All'
      ? `${formatPct(metrics.voluntaryShare)} of exits (${formatNumber(metrics.voluntaryExitsCount)} of ${formatNumber(metrics.exitsCount)}) are voluntary`
      : `filtered to ${filters.exitType} exits (${formatNumber(metrics.exitsCount)} exits, ${formatPct(metrics.voluntaryShare)} voluntary share)`;

  const context = `Across ${scopeText}, ${formatNumber(metrics.exitsCount)} of ${formatNumber(metrics.headcount)} employees exited, resulting in a ${formatPct(metrics.attritionRate)} attrition rate. ${exitScopePhrase.charAt(0).toUpperCase() + exitScopePhrase.slice(1)}, and leavers depart after an average tenure of ${metrics.avgLeaverTenure.toFixed(1)} years.`;

  // 3. Insights (strictly associative wording, zero gender/age mentions, exact matching numbers)
  const insights: { label: string; text: string }[] = [];

  // Hotspot insight: Department, Job Level, Location
  const hotspotParts: string[] = [];
  if (topDept) {
    hotspotParts.push(
      `${topDept.label} (${formatPct(topDept.rate)}, ${formatNumber(topDept.exits)}/${formatNumber(topDept.headcount)})`
    );
  }
  if (topLevel) {
    hotspotParts.push(
      `${topLevel.label} (${formatPct(topLevel.rate)}, ${formatNumber(topLevel.exits)}/${formatNumber(topLevel.headcount)})`
    );
  }
  if (topLocation) {
    hotspotParts.push(
      `${topLocation.label} (${formatPct(topLocation.rate)}, ${formatNumber(topLocation.exits)}/${formatNumber(topLocation.headcount)})`
    );
  }
  insights.push({
    label: 'Where attrition concentrates',
    text: `The highest attrition rates appear in ${hotspotParts[0] ?? 'the top department'} by department, ${hotspotParts[1] ?? 'the top level'} by job level, and ${hotspotParts[2] ?? 'the top city'} by location.`,
  });

  // Overtime gap insight
  if (ot.yesHeadcount > 0 && ot.noHeadcount > 0) {
    const direction =
      ot.gap > 0
        ? `${ot.gap.toFixed(1)} percentage points higher`
        : ot.gap < 0
          ? `${Math.abs(ot.gap).toFixed(1)} percentage points lower`
          : 'equal to';
    insights.push({
      label: 'Overtime association',
      text: `Working overtime is associated with a ${formatPct(ot.yesRate)} attrition rate (${formatNumber(ot.yesExits)}/${formatNumber(ot.yesHeadcount)}) compared with ${formatPct(ot.noRate)} (${formatNumber(ot.noExits)}/${formatNumber(ot.noHeadcount)}) without overtime — ${direction}.`,
    });
  }

  // Job Satisfaction & Manager Rating insight
  const satDirection =
    metrics.satGap >= 0
      ? `${metrics.satGap.toFixed(1)} percentage points above`
      : `${Math.abs(metrics.satGap).toFixed(1)} percentage points below`;
  const mgrDirection =
    metrics.mgrGap >= 0
      ? `${metrics.mgrGap.toFixed(1)} percentage points above`
      : `${Math.abs(metrics.mgrGap).toFixed(1)} percentage points below`;

  insights.push({
    label: 'Satisfaction & manager support',
    text: `Low job satisfaction (ratings 1–2) is associated with ${formatPct(metrics.lowSatRate)} attrition versus ${formatPct(metrics.highSatRate)} for ratings 3–5 (${satDirection}). Similarly, low manager ratings (1–2) are associated with ${formatPct(metrics.lowMgrRate)} attrition compared with ${formatPct(metrics.highMgrRate)} for ratings 3–5 (${mgrDirection}).`,
  });

  // Strong performers insight
  if (sp.headcount > 0) {
    const reasonsText =
      sp.topReasons.length > 0
        ? sp.topReasons.map((r) => `${r.reason} (${formatNumber(r.count)})`).join(', ')
        : 'none recorded';
    const comparisonText =
      sp.rate > metrics.attritionRate
        ? `above the ${formatPct(metrics.attritionRate)} selection average`
        : sp.rate < metrics.attritionRate
          ? `below the ${formatPct(metrics.attritionRate)} selection average`
          : `in line with the ${formatPct(metrics.attritionRate)} selection average`;

    insights.push({
      label: 'Strong-performer risk (Rating 4–5)',
      text: `${formatNumber(sp.exits)} of ${formatNumber(sp.headcount)} strong performers left (${formatPct(sp.rate)}, ${comparisonText}). Their top recorded exit reasons are ${reasonsText}.`,
    });
  }

  // 4. Three practical, prioritized HR actions with concrete success measures
  const actions: RecommendedAction[] = [];

  // Action 1: Overtime & workload stabilization in highest-attrition department
  const topOtDept = metrics.overtimeGrouped[0];
  const targetDeptName = topDept ? topDept.label : 'high-attrition teams';
  const otTargetGap = Math.max(5, Math.min(10, Math.floor(Math.abs(ot.gap) * 0.6)));
  if (ot.gap > 2 && ot.yesHeadcount > 0) {
    actions.push({
      title: `Rebalance overtime and shift scheduling in ${targetDeptName}${topLevel ? ` and ${topLevel.label} roles` : ''}`,
      rationale: `Overtime is associated with ${formatPct(ot.yesRate)} attrition vs. ${formatPct(ot.noRate)} without overtime (${ot.gap.toFixed(1)} pp gap), with ${topOtDept ? `${topOtDept.group} reaching ${formatPct(topOtDept.yesRate)} under overtime` : 'concentrated pressure on overtime teams'}.`,
      successMeasure: `Target: narrow the overtime attrition gap from ${ot.gap.toFixed(1)} points to below ${otTargetGap.toFixed(1)} points and cut ${targetDeptName} attrition by 5.0 points within 6 months.`,
    });
  } else {
    actions.push({
      title: `Run focused retention reviews in ${targetDeptName}${topLocation ? ` (${topLocation.label})` : ''}`,
      rationale: `${targetDeptName} currently leads attrition at ${formatPct(topDept?.rate ?? metrics.attritionRate)} across ${formatNumber(topDept?.headcount ?? metrics.headcount)} employees.`,
      successMeasure: `Target: reduce ${targetDeptName} attrition below ${Math.max(10, round1((topDept?.rate ?? metrics.attritionRate) - 6)).toFixed(1)}% within 2 quarters.`,
    });
  }

  // Action 2: Strong-performer retention tied to their #1 & #2 exit reasons
  const spPrimaryReason = sp.topReasons[0]?.reason ?? topReason?.reason ?? 'Career growth';
  const spSecondaryReason = sp.topReasons[1]?.reason;
  const hasCohortFilter =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All';
  const benchmarkLabel = hasCohortFilter ? 'selection average' : 'company average';
  const spMinRetention = Math.max(75, Math.ceil(100 - metrics.attritionRate));

  let spActionVerb = `Launch targeted stay-interviews and retention plans for Rating 4–5 performers`;
  if (spPrimaryReason === 'Better pay') {
    spActionVerb = `Benchmark pay bands and fast-track merit adjustments for Rating 4–5 performers`;
  } else if (spPrimaryReason === 'Work-life balance') {
    spActionVerb = `Introduce workload caps and flexible scheduling for Rating 4–5 performers`;
  } else if (spPrimaryReason === 'Career growth') {
    spActionVerb = `Build transparent promotion pathways and internal mobility for Rating 4–5 performers`;
  } else if (spPrimaryReason === 'Manager relationship') {
    spActionVerb = `Audit team leadership and coaching check-ins for Rating 4–5 performers`;
  }

  actions.push({
    title: spActionVerb,
    rationale: `Strong performers exit at ${formatPct(sp.rate)} (${formatNumber(sp.exits)} leavers), with ${spPrimaryReason}${spSecondaryReason ? ` and ${spSecondaryReason}` : ''} cited most often.`,
    successMeasure: `Target: bring strong-performer (Rating 4–5) attrition down to the ${benchmarkLabel} (${formatPct(metrics.attritionRate)}) or lower within 12 months, retaining at least ${spMinRetention}% of strong performers.`,
  });

  // Action 3: Manager enablement & early-warning pulse on low satisfaction / manager rating
  actions.push({
    title: `Deploy quarterly manager coaching and stay-pulse check-ins for low-scoring teams`,
    rationale: `In this selection, low job satisfaction (ratings 1–2 at ${formatPct(metrics.lowSatRate)} attrition) and low manager ratings (ratings 1–2 at ${formatPct(metrics.lowMgrRate)} attrition) are associated with higher exits.`,
    successMeasure: `Target: bring attrition among employees with low manager ratings (1–2, currently ${formatPct(metrics.lowMgrRate)}) closer to the 3–5 group (${formatPct(metrics.highMgrRate)}) within 2 quarters.`,
  });

  return {
    headline,
    context,
    insights,
    actions,
  };
}
