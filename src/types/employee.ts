export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number;
  Tenure_Years: number;
  Annual_CTC_Lakh: number;
  Work_Mode: string;
  Commute_Minutes: number;
  Overtime: 'Yes' | 'No' | string;
  Job_Satisfaction: number;
  Work_Life_Balance: number;
  Manager_Rating: number;
  Performance_Rating: number;
  Years_Since_Promotion: number;
  Training_Hours: number;
  Attrition: 'Yes' | 'No' | string;
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
  exitType: string;
}

export interface GroupAttritionMetric {
  label: string;
  headcount: number;
  exits: number;
  rate: number; // rounded to 1 decimal place
}

export interface ExitReasonMetric {
  reason: string;
  count: number;
  share: number; // rounded to 1 decimal place
}

export interface OvertimeGroupMetric {
  group: string;
  yesRate: number;
  yesExits: number;
  yesHeadcount: number;
  noRate: number;
  noExits: number;
  noHeadcount: number;
  gap: number;
}

export interface MonthlyExitMetric {
  monthKey: string; // YYYY-MM
  label: string;    // e.g. Apr '25
  exits: number;
}

export interface RatingAttritionMetric {
  rating: number;
  label: string;
  headcount: number;
  exits: number;
  rate: number;
}

export interface StrongPerformerSummary {
  headcount: number;
  exits: number;
  rate: number;
  topReasons: { reason: string; count: number; share: number }[];
  bySegment: {
    segment: string;
    headcount: number;
    exits: number;
    rate: number;
    topReasons: string;
  }[];
  segmentLabel: string;
}

export interface DashboardMetrics {
  headcount: number;
  activeCount: number;
  exitsCount: number;
  attritionRate: number;
  voluntaryExitsCount: number;
  involuntaryExitsCount: number;
  voluntaryShare: number;
  avgLeaverTenure: number;

  byDepartment: GroupAttritionMetric[];
  byJobLevel: GroupAttritionMetric[];
  byLocation: GroupAttritionMetric[];

  exitReasons: ExitReasonMetric[];

  overtimeOverall: {
    yesHeadcount: number;
    yesExits: number;
    yesRate: number;
    noHeadcount: number;
    noExits: number;
    noRate: number;
    gap: number;
  };
  overtimeGrouped: OvertimeGroupMetric[];
  overtimeGroupDimension: string;

  monthlyExits: MonthlyExitMetric[];
  peakMonth: MonthlyExitMetric | null;

  byJobSatisfaction: RatingAttritionMetric[];
  lowSatRate: number;
  highSatRate: number;
  satGap: number;

  byManagerRating: RatingAttritionMetric[];
  lowMgrRate: number;
  highMgrRate: number;
  mgrGap: number;

  strongPerformers: StrongPerformerSummary;
}

export interface RecommendedAction {
  title: string;
  rationale: string;
  successMeasure: string;
}

export interface AttritionStory {
  headline: string;
  context: string;
  insights: {
    label: string;
    text: string;
  }[];
  actions: RecommendedAction[];
}
