'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useLocale } from 'next-intl';
import { useReportsHierarchy, useReportsAnalytics } from '@/hooks/use-reports';
import { reportsApi } from '@/services/api/reports';
import { ReportsHeader } from '@/components/reports/reports-header';
import { BreadcrumbBar } from '@/components/reports/breadcrumb-bar';
import { HierarchyExplorer } from '@/components/reports/hierarchy-explorer';
import { KpiMetricsRow } from '@/components/reports/kpi-metrics-row';
import {
  CollapsibleAnalyticsSection,
  SummaryBadgeItem,
} from '@/components/reports/collapsible-analytics-section';
import { AdminOverviewChart } from '@/components/reports/charts/admin-overview-chart';
import { EntityStrengthChart } from '@/components/reports/charts/entity-strength-chart';
import { BoothOverviewSection } from '@/components/reports/charts/booth-overview-section';
import { OrgHierarchyFlow } from '@/components/reports/flow/org-hierarchy-flow';
import { Card, CardContent } from '@/components/ui/card';
import { BarChart3, Info, Layers, ShieldCheck } from 'lucide-react';

type SectionKey = 'kpis' | 'admin' | 'booths';
const SECTIONS_STORAGE_KEY = 'tvk_reports_sections_state';

export default function ReportsPage() {
  const locale = useLocale();

  // 5-Tier Drill-Down Filters State
  const [selectedDistrictId, setSelectedDistrictId] = useState<string | null>(null);
  const [selectedBlock, setSelectedBlock] = useState<string | null>(null);
  const [selectedUnionId, setSelectedUnionId] = useState<string | null>(null);
  const [selectedPanchayatId, setSelectedPanchayatId] = useState<string | null>(null);
  const [selectedVillageId, setSelectedVillageId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'flow'>('grid');
  const [isExporting, setIsExporting] = useState(false);
  const [isExplorerCollapsed, setIsExplorerCollapsed] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<SectionKey, boolean>>({
    kpis: true,
    admin: true,
    booths: true,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SECTIONS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          setExpandedSections((prev) => ({
            kpis: typeof parsed.kpis === 'boolean' ? parsed.kpis : prev.kpis,
            admin: typeof parsed.admin === 'boolean' ? parsed.admin : prev.admin,
            booths: typeof parsed.booths === 'boolean' ? parsed.booths : prev.booths,
          }));
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const updateExpandedSections = (next: Record<SectionKey, boolean>) => {
    setExpandedSections(next);
    try {
      localStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage access errors
    }
  };

  const toggleSection = (key: SectionKey) => {
    updateExpandedSections({ ...expandedSections, [key]: !expandedSections[key] });
  };

  const focusOnlySection = (key: SectionKey) => {
    updateExpandedSections({
      kpis: key === 'kpis',
      admin: key === 'admin',
      booths: key === 'booths',
    });
  };

  const showAllSections = () => {
    updateExpandedSections({ kpis: true, admin: true, booths: true });
  };

  const openSectionsCount = Object.values(expandedSections).filter(Boolean).length;

  const [dateRange, setDateRange] = useState({
    label: 'Oct 01, 2026 - Oct 31, 2026',
    startDate: '2026-10-01',
    endDate: '2026-10-31',
  });

  // Query Parameters
  const filterParams = {
    districtId: selectedDistrictId || undefined,
    block: selectedBlock || undefined,
    unionId: selectedUnionId || undefined,
    panchayatId: selectedPanchayatId || undefined,
    villageId: selectedVillageId || undefined,
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  };

  // Queries
  const { data: hierarchyData, isLoading: hierarchyLoading } = useReportsHierarchy();
  const { data: analyticsData, isLoading: analyticsLoading } = useReportsAnalytics(filterParams);

  // Collapsed section summary badges
  const kpisSummaryBadges = useMemo<SummaryBadgeItem[]>(() => {
    const kpis = analyticsData?.kpis || [];
    const pickIds = ['administrators', 'booths', 'voters'];
    return pickIds
      .map((id) => kpis.find((k) => k.id === id))
      .filter((k): k is NonNullable<typeof k> => Boolean(k))
      .map((k) => ({
        label: `${locale === 'ta' && k.labelTa ? k.labelTa : k.label}: ${k.value.toLocaleString()}`,
      }));
  }, [analyticsData?.kpis, locale]);

  const adminSummaryBadges = useMemo<SummaryBadgeItem[]>(() => {
    const admin = analyticsData?.adminOverview;
    if (!admin) return [];
    return [
      {
        label: `${locale === 'ta' ? 'மொத்தம்' : 'Total'}: ${admin.totalAdministrators.toLocaleString()}`,
      },
      {
        label: `${locale === 'ta' ? 'பொது' : 'General'}: ${admin.generalPercentage}%`,
        className: 'bg-red-50 text-[#8F0A1B] border-red-200/70 dark:bg-red-950/30 dark:text-red-300',
      },
      {
        label: `${locale === 'ta' ? 'அணிகள்' : 'Wings'}: ${admin.wingsPercentage}%`,
        className: 'bg-amber-50 text-amber-800 border-amber-200/70 dark:bg-amber-950/30 dark:text-amber-300',
      },
    ];
  }, [analyticsData?.adminOverview, locale]);

  const boothsSummaryBadges = useMemo<SummaryBadgeItem[]>(() => {
    const booth = analyticsData?.boothOverview;
    if (!booth) return [];
    return [
      {
        label: `${booth.coverage.totalBooths.toLocaleString()} ${locale === 'ta' ? 'வாக்குச்சாவடிகள்' : 'Booths'}`,
      },
      {
        label: `${booth.coverage.coveredPercentage}% ${locale === 'ta' ? 'நிறைவு' : 'Ready'}`,
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/30 dark:text-emerald-300',
      },
      {
        label: `TVK ${booth.election.tvkPercentage}%`,
        className: 'bg-red-50 text-[#8F0A1B] border-red-200/70 dark:bg-red-950/30 dark:text-red-300',
      },
    ];
  }, [analyticsData?.boothOverview, locale]);

  // Districts for header dropdown
  const districtList = hierarchyData?.map(d => ({
    id: d.id,
    name: d.name,
    nameTa: d.nameTa,
  })) || [];

  // Breadcrumb names resolution
  const activeDistrict = hierarchyData?.find(d => !selectedDistrictId || d.id === selectedDistrictId) || hierarchyData?.[0];
  const activeBlockObj = activeDistrict?.blocks?.find(b => b.id === selectedBlock);
  const activeUnion = activeDistrict?.blocks
    ?.flatMap(b => b.unions)
    ?.find(u => u.id === selectedUnionId);
  const activePanchayat = activeUnion?.panchayats?.find(p => p.id === selectedPanchayatId);
  const activeVillage = activePanchayat?.villages?.find(v => v.id === selectedVillageId);

  const districtDisplayName = activeDistrict
    ? (locale === 'ta' && activeDistrict.nameTa ? activeDistrict.nameTa : activeDistrict.name)
    : null;
  const blockDisplayName = activeBlockObj
    ? (locale === 'ta' && activeBlockObj.nameTa ? activeBlockObj.nameTa : activeBlockObj.name)
    : (selectedBlock ? (selectedBlock === 'KURINJIPADI' ? (locale === 'ta' ? 'குறிஞ்சிப்பாடி வட்டம்' : 'Kurunjipadi Block') : (locale === 'ta' ? 'கடலூர் வட்டம்' : 'Cuddalore Block')) : null);
  const unionDisplayName = activeUnion
    ? (locale === 'ta' && activeUnion.nameTa ? activeUnion.nameTa : activeUnion.name)
    : null;
  const panchayatDisplayName = activePanchayat
    ? (locale === 'ta' && activePanchayat.nameTa ? activePanchayat.nameTa : activePanchayat.name)
    : null;
  const villageDisplayName = activeVillage
    ? (locale === 'ta' && activeVillage.nameTa ? activeVillage.nameTa : activeVillage.name)
    : null;

  // Drill-Down Node Selector
  const handleSelectNode = (selection: {
    districtId?: string | null;
    block?: string | null;
    unionId?: string | null;
    panchayatId?: string | null;
    villageId?: string | null;
  }) => {
    if (selection.districtId !== undefined) setSelectedDistrictId(selection.districtId);
    if (selection.block !== undefined) setSelectedBlock(selection.block);
    if (selection.unionId !== undefined) setSelectedUnionId(selection.unionId);
    if (selection.panchayatId !== undefined) setSelectedPanchayatId(selection.panchayatId);
    if (selection.villageId !== undefined) setSelectedVillageId(selection.villageId);
  };

  // Reset drill-down
  const handleResetFilters = () => {
    setSelectedDistrictId(null);
    setSelectedBlock(null);
    setSelectedUnionId(null);
    setSelectedPanchayatId(null);
    setSelectedVillageId(null);
  };

  // Interactive Bar Click-to-Drilldown
  const handleSelectStrengthEntity = (id: string, categoryType: string) => {
    if (categoryType === 'block') {
      handleSelectNode({ block: id, unionId: null, panchayatId: null, villageId: null });
    } else if (categoryType === 'union') {
      handleSelectNode({ unionId: id, panchayatId: null, villageId: null });
    } else if (categoryType === 'panchayat') {
      handleSelectNode({ panchayatId: id, villageId: null });
    } else if (categoryType === 'village') {
      handleSelectNode({ villageId: id });
    }
  };

  // Export Trigger
  const handleExport = async (format: 'xlsx' | 'csv') => {
    try {
      setIsExporting(true);
      await reportsApi.downloadExport(filterParams, format);
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-3.5 lg:h-[calc(100vh-156px)] lg:overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* 1. Header Toolbar */}
      <div className="shrink-0">
        <ReportsHeader
          districts={districtList}
          selectedDistrictId={selectedDistrictId}
          onSelectDistrict={(id) => handleSelectNode({ districtId: id, block: null, unionId: null, panchayatId: null, villageId: null })}
          dateRange={dateRange}
          onSelectDateRange={setDateRange}
          onExport={handleExport}
          isExporting={isExporting}
        />
      </div>

      {/* 2. Interactive 5-Tier Breadcrumb Trail */}
      <div className="shrink-0">
        <BreadcrumbBar
          districtName={districtDisplayName}
          blockName={blockDisplayName}
          unionName={unionDisplayName}
          panchayatName={panchayatDisplayName}
          villageName={villageDisplayName}
          onReset={handleResetFilters}
          onSelectDistrict={() => handleSelectNode({ block: null, unionId: null, panchayatId: null, villageId: null })}
          onSelectBlock={() => handleSelectNode({ unionId: null, panchayatId: null, villageId: null })}
          onSelectUnion={() => handleSelectNode({ panchayatId: null, villageId: null })}
          onSelectPanchayat={() => handleSelectNode({ villageId: null })}
          isExplorerCollapsed={isExplorerCollapsed}
          onToggleExplorer={viewMode === 'grid' ? () => setIsExplorerCollapsed(prev => !prev) : undefined}
          viewMode={viewMode}
          onToggleViewMode={setViewMode}
        />
      </div>

      {/* 3. Conditional View: Org Flow Map vs Split Analytics Grid */}
      {viewMode === 'flow' ? (
        <div className="flex-1 min-h-0 lg:overflow-y-auto lg:pr-1.5 main-scrollbar pb-2">
          <OrgHierarchyFlow
            districts={hierarchyData || []}
            selectedDistrictId={selectedDistrictId}
            selectedBlock={selectedBlock}
            selectedUnionId={selectedUnionId}
            selectedPanchayatId={selectedPanchayatId}
            selectedVillageId={selectedVillageId}
            onSelectNode={handleSelectNode}
            onBackToGrid={() => setViewMode('grid')}
            analyticsData={analyticsData}
            analyticsLoading={analyticsLoading}
            onSelectStrengthEntity={handleSelectStrengthEntity}
          />
        </div>
      ) : (
        /* Main Split View Layout: Left 5-Tier Explorer + Right Analytics Surface */
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 items-stretch lg:overflow-hidden">
          {/* Left: 5-Tier Hierarchy Explorer */}
          <HierarchyExplorer
            districts={hierarchyData || []}
            selectedDistrictId={selectedDistrictId}
            selectedBlock={selectedBlock}
            selectedUnionId={selectedUnionId}
            selectedPanchayatId={selectedPanchayatId}
            selectedVillageId={selectedVillageId}
            onSelectNode={handleSelectNode}
            isLoading={hierarchyLoading}
            isCollapsed={isExplorerCollapsed}
            onToggleCollapse={() => setIsExplorerCollapsed(prev => !prev)}
          />

          {/* Right: Analytics Surface */}
          <div className="flex-1 min-w-0 space-y-3.5 w-full lg:h-full lg:overflow-y-auto lg:pr-1.5 main-scrollbar pb-2">
            {/* 3.1 Dynamic Top KPI Metrics Row */}
            <CollapsibleAnalyticsSection
              title="Key Metrics Summary"
              titleTa="முக்கிய அளவீடுகள் சுருக்கம்"
              icon={<BarChart3 className="w-4 h-4 text-primary" />}
              summaryBadges={kpisSummaryBadges}
              isExpanded={expandedSections.kpis}
              onToggle={() => toggleSection('kpis')}
              onFocusOnly={() => focusOnlySection('kpis')}
              onShowAll={showAllSections}
              isFocusedOnly={expandedSections.kpis && openSectionsCount === 1}
            >
              <KpiMetricsRow
                kpis={analyticsData?.kpis}
                level={analyticsData?.level}
                scopeTitle={analyticsData?.scopeTitle}
                scopeTitleTa={analyticsData?.scopeTitleTa}
                isLoading={analyticsLoading}
                isCollapsed={isExplorerCollapsed}
              />
            </CollapsibleAnalyticsSection>

            {/* 3.2 Visual Analytics Charts Row 1: Overview (Donut) + Strength (Horizontal Bar) */}
            <CollapsibleAnalyticsSection
              title="Administration & Entity Strength"
              titleTa="நிர்வாகம் & கட்டமைப்பு பலம்"
              icon={<Layers className="w-4 h-4 text-amber-600" />}
              summaryBadges={adminSummaryBadges}
              isExpanded={expandedSections.admin}
              onToggle={() => toggleSection('admin')}
              onFocusOnly={() => focusOnlySection('admin')}
              onShowAll={showAllSections}
              isFocusedOnly={expandedSections.admin && openSectionsCount === 1}
            >
              <div className={`grid gap-4 ${
                isExplorerCollapsed 
                  ? 'grid-cols-1 xl:grid-cols-2' 
                  : 'grid-cols-1 2xl:grid-cols-2'
              }`}>
                {/* Left Card: Administration Overview (General vs All Wings) */}
                <Card className="py-0 gap-0 border-border/60 shadow-xs rounded-xl bg-white dark:bg-zinc-900">
                  <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full">
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-border/40">
                      <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-heading font-bold text-foreground flex items-center gap-2">
                          <Layers className="w-5 h-5 text-primary shrink-0" />
                          <span className="truncate">
                            {locale === 'ta'
                              ? `${analyticsData?.scopeTitleTa || 'நிர்வாக'} மேலோட்டம்`
                              : `${analyticsData?.scopeTitle || 'Administration'} Overview`}
                          </span>
                          <Info className="w-4 h-4 text-muted-foreground/70 shrink-0" />
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                          {locale === 'ta'
                            ? 'பொது நிர்வாகிகள் மற்றும் அனைத்து அணி நிர்வாகிகள் எண்ணிக்கை'
                            : 'General administration and all wings administrators breakdown'}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 flex-1">
                      <AdminOverviewChart
                        data={analyticsData?.adminOverview}
                        isLoading={analyticsLoading}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Right Card: Child Entity Administrator Strength */}
                <Card className="py-0 gap-0 border-border/60 shadow-xs rounded-xl bg-white dark:bg-zinc-900">
                  <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full">
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-border/40">
                      <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-heading font-bold text-foreground flex items-center gap-2">
                          <span className="truncate">
                            {locale === 'ta'
                              ? (analyticsData?.strengthComparison?.titleTa || 'நிர்வாக பலம்')
                              : (analyticsData?.strengthComparison?.title || 'Administrator Strength')}
                          </span>
                          <Info className="w-4 h-4 text-muted-foreground/70 shrink-0" />
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                          {locale === 'ta' ? 'நிர்வாகிகள் எண்ணிக்கையின் ஒப்பீடு' : 'Comparative administrator count by entity'}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 flex-1">
                      <EntityStrengthChart
                        data={analyticsData?.strengthComparison}
                        onSelectEntity={handleSelectStrengthEntity}
                        isLoading={analyticsLoading}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CollapsibleAnalyticsSection>

            {/* 3.3 Booth Overview Section: Agent Coverage & Last Election Results Comparison */}
            <CollapsibleAnalyticsSection
              title="Booth Coverage & Election Performance"
              titleTa="வாக்குச்சாவடிகள் & தேர்தல் ஒப்பீடு"
              icon={<ShieldCheck className="w-4 h-4 text-emerald-600" />}
              summaryBadges={boothsSummaryBadges}
              isExpanded={expandedSections.booths}
              onToggle={() => toggleSection('booths')}
              onFocusOnly={() => focusOnlySection('booths')}
              onShowAll={showAllSections}
              isFocusedOnly={expandedSections.booths && openSectionsCount === 1}
            >
              <BoothOverviewSection
                data={analyticsData?.boothOverview}
                level={analyticsData?.level}
                isLoading={analyticsLoading}
                isCollapsed={isExplorerCollapsed}
              />
            </CollapsibleAnalyticsSection>
          </div>
        </div>
      )}
    </div>
  );
}
