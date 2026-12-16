import { fetchWithAuth } from './client';

export interface ReportFilter {
  districtId?: string;
  constituency?: string;
  block?: string;
  unionId?: string;
  panchayatId?: string;
  villageId?: string;
  kilaiId?: string;
  wingId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  tab?: 'unions' | 'kilais' | 'wings' | 'activities' | 'booths';
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface HierarchyVillage {
  id: string;
  name: string;
  nameTa?: string;
  kilaisCount: number;
  boothsCount: number;
}

export interface HierarchyPanchayat {
  id: string;
  name: string;
  nameTa?: string;
  type: string;
  villagesCount: number;
  kilaisCount: number;
  boothsCount: number;
  villages: HierarchyVillage[];
}

export interface HierarchyUnion {
  id: string;
  name: string;
  nameTa?: string;
  group: string;
  unitType?: string;
  panchayatsCount: number;
  kilaisCount: number;
  administratorsCount: number;
  boothsCount: number;
  panchayats: HierarchyPanchayat[];
}

export interface HierarchyBlock {
  id: string;
  name: string;
  nameTa?: string;
  unionsCount: number;
  unions: HierarchyUnion[];
}

export interface HierarchyDistrict {
  id: string;
  name: string;
  nameTa?: string;
  totalUnions: number;
  blocks: HierarchyBlock[];
}

export interface ScopedKpiItem {
  id: string;
  label: string;
  labelTa?: string;
  value: number;
  deltaText?: string;
  icon: string;
  color: string;
  breakdown?: {
    male: number;
    female: number;
    thirdGender: number;
  };
}

export interface WingOverviewItem {
  id: string;
  name: string;
  nameTa?: string;
  count: number;
  percentage: number;
  color: string;
}

export interface AdminOverviewData {
  totalAdministrators: number;
  generalCount: number;
  generalPercentage: number;
  wingsCount: number;
  wingsPercentage: number;
  wingsBreakdown: WingOverviewItem[];
}

export interface StrengthComparisonData {
  categoryType: 'block' | 'union' | 'panchayat' | 'village' | 'kilai';
  title: string;
  titleTa: string;
  items: Array<{
    id: string;
    name: string;
    nameTa?: string;
    count: number;
  }>;
}

export interface TopBoothItem {
  id: string;
  boothNo: string;
  name: string;
  nameTa?: string;
  area?: string | null;
  unionName?: string | null;
  unionNameTa?: string | null;
  panchayatName?: string | null;
  panchayatNameTa?: string | null;
  villageNames: string[];
  villageNamesTa: string[];
  totalVoters: number;
  agentsCount: number;
  totalVotesPolled: number;
  tvkVotes: number;
  tvkPercentage: number;
  topParty1Name: string;
  topParty1Votes: number;
  topParty2Name: string;
  topParty2Votes: number;
  winnerPartyName: string;
  margin: number;
  isTVKLead: boolean;
}

export interface VillageBoothItem {
  id: string;
  boothNo: string;
  name: string;
  nameTa?: string;
  area?: string | null;
  panchayatName?: string | null;
  panchayatNameTa?: string | null;
  kilaiNames: string[];
  totalVoters: number;
  maleCount: number;
  femaleCount: number;
  thirdGenderCount: number;
  agentsCount: number;
  agents: Array<{ name: string; role?: string | null }>;
  electionResult: {
    electionYear: string;
    electionName: string;
    totalVotesPolled: number;
    tvkVotes: number;
    tvkPercentage: number;
    topParty1Name: string;
    topParty1Votes: number;
    topParty2Name: string;
    topParty2Votes: number;
    winnerPartyName: string | null;
    margin: number;
    isTVKLead: boolean;
  } | null;
}

export interface BoothOverviewData {
  coverage: {
    totalBooths: number;
    coveredCount: number;
    coveredPercentage: number;
    partialCount: number;
    partialPercentage: number;
    unassignedCount: number;
    unassignedPercentage: number;
  };
  election: {
    electionYear: string;
    electionName: string;
    totalVotesPolled: number;
    tvkVotes: number;
    tvkPercentage: number;
    topParty1Name: string;
    topParty1Votes: number;
    topParty1Percentage: number;
    topParty2Name: string;
    topParty2Votes: number;
    topParty2Percentage: number;
    winnerPartyName: string;
    margin: number;
    isTVKLead: boolean;
  };
  topBooths?: TopBoothItem[];
  topBoothsByPercentage?: TopBoothItem[];
  topBoothsByVotes?: TopBoothItem[];
  villageBooths?: VillageBoothItem[];
}

export interface ScopedAnalytics {
  level: 'district' | 'block' | 'union' | 'panchayat' | 'village';
  scopeTitle: string;
  scopeTitleTa?: string;
  kpis: ScopedKpiItem[];
  adminOverview: AdminOverviewData;
  strengthComparison: StrengthComparisonData;
  boothOverview: BoothOverviewData;
}

export interface KpiCardData {
  value: number;
  delta: number;
  deltaText: string;
  isPositive: boolean;
}

export interface ReportSummary {
  unions: KpiCardData;
  kilai: KpiCardData;
  administrators: KpiCardData;
  booths: KpiCardData;
  wings: KpiCardData;
  activities: KpiCardData;
}

export interface WingDistributionSlice {
  id: string;
  name: string;
  nameTa?: string;
  count: number;
  percentage: number;
  color: string;
}

export interface UnionStrengthBar {
  unionId: string;
  name: string;
  nameTa?: string;
  count: number;
}

export interface OrgCompletionData {
  overallPercentage: number;
  completed: { count: number; percentage: number };
  inProgress: { count: number; percentage: number };
  pending: { count: number; percentage: number };
}

export interface MonthlyTrendData {
  month: string;
  year: number;
  activities: number;
}

export interface BoothCoverageData {
  totalBooths: number;
  covered: { count: number; percentage: number };
  partial: { count: number; percentage: number };
  notCovered: { count: number; percentage: number };
}

export interface ReportCharts {
  wingDistribution: WingDistributionSlice[];
  unionStrength: UnionStrengthBar[];
  orgCompletion: OrgCompletionData;
  monthlyTrend: MonthlyTrendData[];
  boothCoverage: BoothCoverageData;
  totalAdministrators: number;
}

export interface ReportTableResponse<T = any> {
  total: number;
  page: number;
  limit: number;
  rows: T[];
}

function buildQueryString(params: Record<string, any>): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export const reportsApi = {
  getHierarchy: async (filter: ReportFilter = {}): Promise<HierarchyDistrict[]> => {
    const res = await fetchWithAuth(`/api/v1/reports/hierarchy${buildQueryString(filter)}`);
    return res.json();
  },

  getAnalytics: async (filter: ReportFilter = {}): Promise<ScopedAnalytics> => {
    const res = await fetchWithAuth(`/api/v1/reports/analytics${buildQueryString(filter)}`);
    return res.json();
  },

  getSummary: async (filter: ReportFilter = {}): Promise<ReportSummary> => {
    const res = await fetchWithAuth(`/api/v1/reports/summary${buildQueryString(filter)}`);
    return res.json();
  },

  getCharts: async (filter: ReportFilter = {}): Promise<ReportCharts> => {
    const res = await fetchWithAuth(`/api/v1/reports/charts${buildQueryString(filter)}`);
    return res.json();
  },

  getTable: async (filter: ReportFilter = {}): Promise<ReportTableResponse> => {
    const res = await fetchWithAuth(`/api/v1/reports/table${buildQueryString(filter)}`);
    return res.json();
  },

  downloadExport: async (filter: ReportFilter = {}, format: 'xlsx' | 'csv' = 'xlsx'): Promise<void> => {
    const url = `/api/v1/reports/export${buildQueryString({ ...filter, format })}`;
    const res = await fetchWithAuth(url);
    const blob = await res.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `tvk_report_${filter.tab || 'overview'}_${new Date().toISOString().split('T')[0]}.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(blobUrl);
  },
};
