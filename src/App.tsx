import { useMemo, useState } from 'react';
import { Download, FileText, RotateCcw, X } from 'lucide-react';
import builtInData from './data/builtInEmployees.json';
import { EmployeeRecord, FilterState } from './types/employee';
import {
  computeDashboardMetrics,
  formatNumber,
  getExportableEmployees,
  getFilterOptions,
} from './utils/analytics';
import { generateAttritionStory, getChartTakeaways } from './utils/storyEngine';
import {
  downloadFilteredCSV,
  downloadStoryPDF,
  parseUploadedEmployeeFile,
} from './utils/fileHandlers';
import { Header } from './components/Header';
import { FilterBar } from './components/FilterBar';
import { KpiStrip } from './components/KpiStrip';
import { StoryPanel } from './components/StoryPanel';
import { DepartmentBarChart } from './components/charts/DepartmentBarChart';
import { ExitReasonDonutChart } from './components/charts/ExitReasonDonutChart';
import { OvertimeGroupedChart } from './components/charts/OvertimeGroupedChart';
import { MonthlyExitsLineChart } from './components/charts/MonthlyExitsLineChart';
import { RatingsBarChart } from './components/charts/RatingsBarChart';
import { StrongPerformersTable } from './components/charts/StrongPerformersTable';

const BUILT_IN_EMPLOYEES = builtInData as EmployeeRecord[];
const BUILT_IN_LABEL = 'HR_Attrition_Dataset.xlsx (Built-in)';

const DEFAULT_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
  exitType: 'All',
};

export default function App() {
  const [employees, setEmployees] = useState<EmployeeRecord[]>(BUILT_IN_EMPLOYEES);
  const [datasetName, setDatasetName] = useState<string>(BUILT_IN_LABEL);
  const [isCustomDataset, setIsCustomDataset] = useState<boolean>(false);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadNotice, setUploadNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const filterOptions = useMemo(() => getFilterOptions(employees), [employees]);

  const metrics = useMemo(
    () => computeDashboardMetrics(employees, filters),
    [employees, filters]
  );

  const takeaways = useMemo(
    () => getChartTakeaways(metrics, filters),
    [metrics, filters]
  );

  const story = useMemo(
    () => generateAttritionStory(metrics, filters),
    [metrics, filters]
  );

  const exportableRows = useMemo(
    () => getExportableEmployees(employees, filters),
    [employees, filters]
  );

  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    setUploadNotice(null);
    try {
      const { records, sheetName } = await parseUploadedEmployeeFile(file);
      setEmployees(records);
      setDatasetName(`${file.name} (${sheetName})`);
      setIsCustomDataset(true);
      setFilters(DEFAULT_FILTERS);
      setUploadNotice({
        type: 'success',
        message: `Loaded ${formatNumber(records.length)} employees from ${file.name}. Filters have been reset.`,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to parse the selected file. Please upload a valid .xlsx or .csv dataset.';
      setUploadNotice({ type: 'error', message });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRestoreBuiltIn = () => {
    setEmployees(BUILT_IN_EMPLOYEES);
    setDatasetName(BUILT_IN_LABEL);
    setIsCustomDataset(false);
    setFilters(DEFAULT_FILTERS);
    setUploadNotice(null);
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleDownloadCSV = () => {
    downloadFilteredCSV(exportableRows, filters);
  };

  const handleDownloadPDF = () => {
    downloadStoryPDF(metrics, story, filters, datasetName);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Header onFileSelected={handleFileUpload} isUploading={isUploading} />

      <main
        id="overview"
        className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 scroll-mt-16"
      >
        {/* Workspace title & export actions strip */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-slate-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              HR Attrition Story Desk
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-500">
              <span>{datasetName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {formatNumber(employees.length)} total employees
              </span>
              {isCustomDataset && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={handleRestoreBuiltIn}
                    className="inline-flex items-center gap-1 text-[#0F5C5C] font-medium hover:underline underline-offset-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Restore built-in data</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadCSV}
              disabled={exportableRows.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:border-[#0F5C5C] hover:text-[#0F5C5C] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C]"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Download filtered data (CSV)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={metrics.headcount === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-sm font-medium text-[#0F5C5C] bg-[#E9F3F2] border border-[#CFE0DF] hover:bg-[#DCECEB] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C]"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Download story (PDF)</span>
            </button>
          </div>
        </div>

        {/* Upload feedback banner */}
        {uploadNotice && (
          <div
            role={uploadNotice.type === 'error' ? 'alert' : 'status'}
            className={`flex items-start justify-between gap-4 rounded-lg border px-4 py-3 text-sm ${
              uploadNotice.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-[#F0F8F7] border-[#BBDAD8] text-[#0A4242]'
            }`}
          >
            <p className="leading-snug">{uploadNotice.message}</p>
            <button
              type="button"
              onClick={() => setUploadNotice(null)}
              aria-label="Dismiss notification"
              className="p-0.5 text-current opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Top Filters */}
        <FilterBar
          filters={filters}
          options={filterOptions}
          onChange={setFilters}
          onReset={handleResetFilters}
          cohortHeadcount={metrics.headcount}
        />

        {/* KPI Cards */}
        <KpiStrip metrics={metrics} filters={filters} />

        {/* Empty filter state rescue */}
        {metrics.headcount === 0 ? (
          <section className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center">
            <h2 className="text-lg font-semibold text-slate-900">
              No employees match this filter combination
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
              Try broadening Department, Job Level, or Location to view attrition rates,
              exit reasons, and recommended actions.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0F5C5C] hover:bg-[#0A4242] rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          </section>
        ) : (
          <>
            {/* Executive Story Desk Panel */}
            <StoryPanel story={story} />

            {/* Analytical Charts Grid */}
            <section id="charts" aria-label="Attrition visualizations" className="space-y-6 scroll-mt-20">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <DepartmentBarChart
                  data={metrics.byDepartment}
                  avgRate={metrics.attritionRate}
                  takeaway={takeaways.deptTitle}
                />
                <ExitReasonDonutChart
                  data={metrics.exitReasons}
                  totalExits={metrics.exitsCount}
                  takeaway={takeaways.reasonTitle}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <OvertimeGroupedChart
                  overall={metrics.overtimeOverall}
                  grouped={metrics.overtimeGrouped}
                  groupDimension={metrics.overtimeGroupDimension}
                  takeaway={takeaways.otTitle}
                />
                <MonthlyExitsLineChart
                  data={metrics.monthlyExits}
                  takeaway={takeaways.monthlyTitle}
                />
              </div>

              <RatingsBarChart
                jobSatisfaction={metrics.byJobSatisfaction}
                lowSatRate={metrics.lowSatRate}
                highSatRate={metrics.highSatRate}
                managerRating={metrics.byManagerRating}
                lowMgrRate={metrics.lowMgrRate}
                highMgrRate={metrics.highMgrRate}
                takeaway={takeaways.ratingsTitle}
              />
            </section>

            {/* Strong Performers Table */}
            <StrongPerformersTable
              data={metrics.strongPerformers}
              overallAttritionRate={metrics.attritionRate}
              takeaway={takeaways.spTitle}
            />
          </>
        )}
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Synthetic classroom data – Built by Bhavya Garg</span>
          <span>AttritionLens · All calculations run locally in your browser</span>
        </div>
      </footer>
    </div>
  );
}
