import { useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { reportsApi, ReportFilter } from '@/services/api/reports';

export function useReportsHierarchy(filter: ReportFilter = {}) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['reports', 'hierarchy', filter, locale],
    queryFn: () => reportsApi.getHierarchy(filter),
    staleTime: 15 * 60 * 1000, // 15 mins cache for stable organizational boundaries
  });
}

export function useReportsAnalytics(filter: ReportFilter = {}) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['reports', 'analytics', filter, locale],
    queryFn: () => reportsApi.getAnalytics(filter),
    staleTime: 60 * 1000,
  });
}

export function useReportsSummary(filter: ReportFilter = {}) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['reports', 'summary', filter, locale],
    queryFn: () => reportsApi.getSummary(filter),
    staleTime: 30 * 1000,
  });
}

export function useReportsCharts(filter: ReportFilter = {}) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['reports', 'charts', filter, locale],
    queryFn: () => reportsApi.getCharts(filter),
    staleTime: 30 * 1000,
  });
}

export function useReportsTable(filter: ReportFilter = {}) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['reports', 'table', filter, locale],
    queryFn: () => reportsApi.getTable(filter),
    staleTime: 30 * 1000,
  });
}
