import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import {
  AttritionStory,
  DashboardMetrics,
  EmployeeRecord,
  FilterState,
} from '../types/employee';
import { formatNumber, formatPct } from './analytics';

export const EXPECTED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
] as const;

const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Tenure_Years',
  'Overtime',
  'Job_Satisfaction',
  'Manager_Rating',
  'Performance_Rating',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
];

function normalizeExcelDate(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'number' && val > 20000 && val < 90000) {
    // Convert Excel serial date to YYYY-MM-DD
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }
  const str = String(val).trim();
  if (!str) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  const d = new Date(str);
  if (!Number.isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return str;
}

function normalizeYesNo(val: unknown): 'Yes' | 'No' {
  const s = String(val ?? '').trim().toLowerCase();
  if (s === 'yes' || s === 'true' || s === '1' || s === 'y') return 'Yes';
  return 'No';
}

function toNumber(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  const parsed = Number(String(val ?? '').trim());
  return Number.isFinite(parsed) ? parsed : fallback;
}

export async function parseUploadedEmployeeFile(file: File): Promise<{
  records: EmployeeRecord[];
  sheetName: string;
}> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });

  if (!workbook.SheetNames.length) {
    throw new Error('The uploaded file contains no readable sheets.');
  }

  const preferredSheet = workbook.SheetNames.find(
    (name) => name.trim().toLowerCase() === 'employee_data'
  );
  const sheetName = preferredSheet ?? workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];

  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: '',
    raw: true,
  });

  if (!rawRows.length) {
    throw new Error('The uploaded file has no employee rows.');
  }

  // Build case-insensitive / trimmed header lookup from first row
  const rawKeys = Object.keys(rawRows[0]);
  const keyLookup = new Map<string, string>();
  for (const k of rawKeys) {
    keyLookup.set(k.trim().toLowerCase(), k);
  }

  const missingCols = REQUIRED_COLUMNS.filter(
    (col) => !keyLookup.has(col.toLowerCase())
  );
  if (missingCols.length > 0) {
    throw new Error(
      `Missing required column${missingCols.length > 1 ? 's' : ''}: ${missingCols.join(', ')}. Please upload an Excel or CSV file matching the HR Attrition Dataset structure.`
    );
  }

  const getField = (row: Record<string, unknown>, col: string): unknown => {
    const actualKey = keyLookup.get(col.toLowerCase());
    return actualKey ? row[actualKey] : '';
  };

  const records: EmployeeRecord[] = rawRows
    .filter((row) => String(getField(row, 'Employee_ID') ?? '').trim() !== '')
    .map((row, idx) => ({
      Employee_ID: String(getField(row, 'Employee_ID') || `EMP${idx + 1}`).trim(),
      Department: String(getField(row, 'Department') || 'Unspecified').trim(),
      Job_Level: String(getField(row, 'Job_Level') || 'Unspecified').trim(),
      Location: String(getField(row, 'Location') || 'Unspecified').trim(),
      Gender: String(getField(row, 'Gender') || '').trim(),
      Age: toNumber(getField(row, 'Age')),
      Tenure_Years: toNumber(getField(row, 'Tenure_Years')),
      Annual_CTC_Lakh: toNumber(getField(row, 'Annual_CTC_Lakh')),
      Work_Mode: String(getField(row, 'Work_Mode') || '').trim(),
      Commute_Minutes: toNumber(getField(row, 'Commute_Minutes')),
      Overtime: normalizeYesNo(getField(row, 'Overtime')),
      Job_Satisfaction: toNumber(getField(row, 'Job_Satisfaction')),
      Work_Life_Balance: toNumber(getField(row, 'Work_Life_Balance')),
      Manager_Rating: toNumber(getField(row, 'Manager_Rating')),
      Performance_Rating: toNumber(getField(row, 'Performance_Rating')),
      Years_Since_Promotion: toNumber(getField(row, 'Years_Since_Promotion')),
      Training_Hours: toNumber(getField(row, 'Training_Hours')),
      Attrition: normalizeYesNo(getField(row, 'Attrition')),
      Exit_Date: normalizeExcelDate(getField(row, 'Exit_Date')),
      Exit_Type: String(getField(row, 'Exit_Type') || '').trim(),
      Exit_Reason: String(getField(row, 'Exit_Reason') || '').trim(),
    }));

  if (!records.length) {
    throw new Error('No valid employee records were found after parsing the file.');
  }

  return { records, sheetName };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadFilteredCSV(
  records: EmployeeRecord[],
  filters: FilterState
): void {
  const headerLine = EXPECTED_COLUMNS.join(',');
  const dataLines = records.map((row) =>
    EXPECTED_COLUMNS.map((col) => escapeCsvCell(row[col])).join(',')
  );
  const csvContent = [headerLine, ...dataLines].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const suffixParts = [
    filters.department !== 'All' ? filters.department.replace(/\s+/g, '_') : null,
    filters.jobLevel !== 'All' ? filters.jobLevel.replace(/\s+/g, '_') : null,
    filters.location !== 'All' ? filters.location.replace(/\s+/g, '_') : null,
    filters.exitType !== 'All' ? filters.exitType : null,
  ].filter(Boolean);

  const fileName =
    suffixParts.length > 0
      ? `AttritionLens_${suffixParts.join('_')}.csv`
      : 'AttritionLens_Filtered_Data.csv';

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadStoryPDF(
  metrics: DashboardMetrics,
  story: AttritionStory,
  filters: FilterState,
  datasetName: string
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 54) {
      doc.addPage();
      y = 48;
    }
  };

  // Top Header Banner (Deep Teal)
  doc.setFillColor(15, 92, 92);
  doc.rect(0, 0, pageWidth, 82, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('AttritionLens — HR Attrition Story Desk', margin, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(210, 235, 234);
  const activeFilters = [
    `Department: ${filters.department}`,
    `Job Level: ${filters.jobLevel}`,
    `Location: ${filters.location}`,
    `Exit Type: ${filters.exitType}`,
  ].join('  |  ');
  doc.text(activeFilters, margin, 57);
  doc.text(`Dataset: ${datasetName}`, margin, 71);

  y = 104;

  // KPI Strip (5 summary boxes)
  const kpis = [
    { label: 'Headcount', value: formatNumber(metrics.headcount) },
    { label: 'Exits', value: formatNumber(metrics.exitsCount) },
    { label: 'Attrition Rate', value: formatPct(metrics.attritionRate) },
    { label: 'Voluntary Exits', value: formatPct(metrics.voluntaryShare) },
    { label: 'Avg Leaver Tenure', value: `${metrics.avgLeaverTenure.toFixed(1)} yrs` },
  ];
  const gap = 8;
  const boxW = (contentWidth - gap * 4) / 5;
  const boxH = 50;

  kpis.forEach((kpi, i) => {
    const x = margin + i * (boxW + gap);
    doc.setFillColor(246, 250, 250);
    doc.setDrawColor(210, 226, 225);
    doc.roundedRect(x, y, boxW, boxH, 4, 4, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(kpi.label, x + 8, y + 17);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(15, 92, 92);
    doc.text(kpi.value, x + 8, y + 38);
  });

  y += boxH + 22;

  // Headline Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 92, 92);
  doc.text('EXECUTIVE HEADLINE', margin, y);
  y += 14;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(15, 23, 42);
  const headlineLines = doc.splitTextToSize(story.headline, contentWidth);
  doc.text(headlineLines, margin, y);
  y += headlineLines.length * 17 + 10;

  // Context Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 92, 92);
  doc.text('CONTEXT', margin, y);
  y += 13;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(51, 65, 85);
  const contextLines = doc.splitTextToSize(story.context, contentWidth);
  doc.text(contextLines, margin, y);
  y += contextLines.length * 14.5 + 16;

  // Key Insights
  if (story.insights.length > 0) {
    ensureSpace(80);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 92, 92);
    doc.text('KEY INSIGHTS', margin, y);
    y += 14;

    story.insights.forEach((insight) => {
      const textLines = doc.splitTextToSize(insight.text, contentWidth - 10);
      ensureSpace(textLines.length * 14 + 24);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(insight.label, margin, y);
      y += 13;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);
      doc.text(textLines, margin, y);
      y += textLines.length * 13.5 + 10;
    });
  }

  // Strong Performers Snapshot
  if (metrics.strongPerformers.headcount > 0) {
    ensureSpace(70);
    y += 4;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 92, 92);
    doc.text('STRONG PERFORMERS SNAPSHOT (PERFORMANCE RATING 4 OR 5)', margin, y);
    y += 14;

    const sp = metrics.strongPerformers;
    const spReasons =
      sp.topReasons.length > 0
        ? sp.topReasons.map((r) => `${r.reason} (${r.count})`).join(', ')
        : 'None';
    const spSummary = `Headcount: ${formatNumber(sp.headcount)}  |  Exits: ${formatNumber(sp.exits)}  |  Attrition Rate: ${formatPct(sp.rate)}  |  Top 3 Exit Reasons: ${spReasons}`;
    const spLines = doc.splitTextToSize(spSummary, contentWidth);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    doc.text(spLines, margin, y);
    y += spLines.length * 14 + 14;
  }

  // Recommended Actions
  if (story.actions.length > 0) {
    ensureSpace(85);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 92, 92);
    doc.text('RECOMMENDED HR ACTIONS', margin, y);
    y += 14;

    story.actions.forEach((action, idx) => {
      const titleLines = doc.splitTextToSize(`${idx + 1}. ${action.title}`, contentWidth);
      const rationaleLines = doc.splitTextToSize(action.rationale, contentWidth - 12);
      const measureLines = doc.splitTextToSize(action.successMeasure, contentWidth - 12);
      const totalH =
        titleLines.length * 14 + rationaleLines.length * 13 + measureLines.length * 13 + 22;

      ensureSpace(totalH);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(titleLines, margin, y);
      y += titleLines.length * 14;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      doc.text(rationaleLines, margin + 12, y);
      y += rationaleLines.length * 13 + 3;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 92, 92);
      doc.text(measureLines, margin + 12, y);
      y += measureLines.length * 13 + 12;
    });
  }

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Synthetic classroom data – Built by Bhavya Garg', margin, pageHeight - 21);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 21, {
      align: 'right',
    });
  }

  doc.save('AttritionLens_Executive_Story.pdf');
}
