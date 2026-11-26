'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { useReportsHierarchy, useReportsAnalytics } from '@/hooks/use-reports';
import { reportsApi } from '@/services/api/reports';
import { ReportsHeader } from '@/components/reports/reports-header';
import { BreadcrumbBar } from '@/components/reports/breadcrumb-bar';
import { HierarchyExplorer } from '@/components/reports/hierarchy-explorer';
import { KpiMetricsRow } from '@/components/reports/kpi-metrics-row';
import { AdminOverviewChart } from '@/components/reports/charts/admin-overview-chart';
import { EntityStrengthChart } from '@/components/reports/charts/entity-strength-chart';
import { BoothOverviewSection } from '@/components/reports/charts/booth-overview-section';
import { OrgHierarchyFlow } from '@/components/reports/flow/org-hierarchy-flow';
import { Card, CardContent } from '@/components/ui/card';
import { Info, Layers } from 'lucide-react';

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
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* 1. Header Toolbar */}
      <ReportsHeader
        districts={districtList}
        selectedDistrictId={selectedDistrictId}
        onSelectDistrict={(id) => handleSelectNode({ districtId: id, block: null, unionId: null, panchayatId: null, villageId: null })}
        dateRange={dateRange}
        onSelectDateRange={setDateRange}
        viewMode={viewMode}
        onToggleViewMode={setViewMode}
        onExport={handleExport}
        isExporting={isExporting}
      />

      {/* 2. Interactive 5-Tier Breadcrumb Trail */}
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
        onToggleExplorer={() => setIsExplorerCollapsed(prev => !prev)}
      />

      {/* 3. Conditional View: Org Flow Map vs Split Analytics Grid */}
      {viewMode === 'flow' ? (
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
      ) : (
        /* Main Split View Layout: Left 5-Tier Explorer + Right Analytics Surface */
        <div className="flex flex-col lg:flex-row gap-4 items-start">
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
          <div className="flex-1 min-w-0 space-y-4 w-full">
            {/* 3.1 Dynamic Top KPI Metrics Row */}
            <KpiMetricsRow
              kpis={analyticsData?.kpis}
              level={analyticsData?.level}
              scopeTitle={analyticsData?.scopeTitle}
              scopeTitleTa={analyticsData?.scopeTitleTa}
              isLoading={analyticsLoading}
              isCollapsed={isExplorerCollapsed}
            />

            {/* 3.2 Visual Analytics Charts Row 1: Overview (Donut) + Strength (Horizontal Bar) */}
            <div className={`grid gap-4 ${
              isExplorerCollapsed 
                ? 'grid-cols-1 lg:grid-cols-2' 
                : 'grid-cols-1 2xl:grid-cols-2'
            }`}>
              {/* Left Card: Administration Overview (General vs All Wings) */}
              <Card className="border-border/60 shadow-xs rounded-xl bg-white dark:bg-zinc-900">
                <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between pb-3 border-b border-border/40">
                    <div>
                      <h3 className="text-base sm:text-lg font-heading font-bold text-foreground flex items-center gap-2">
                        <Layers className="w-5 h-5 text-primary" />
                        <span>
                          {locale === 'ta'
                            ? `${analyticsData?.scopeTitleTa || 'நிர்வாக'} மேலோட்டம்`
                            : `${analyticsData?.scopeTitle || 'Administration'} Overview`}
                        </span>
                        <Info className="w-4 h-4 text-muted-foreground/70" />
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
              <Card className="border-border/60 shadow-xs rounded-xl bg-white dark:bg-zinc-900">
                <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between pb-3 border-b border-border/40">
                    <div>
                      <h3 className="text-base sm:text-lg font-heading font-bold text-foreground flex items-center gap-2">
                        <span>
                          {locale === 'ta'
                            ? (analyticsData?.strengthComparison?.titleTa || 'நிர்வாக பலம்')
                            : (analyticsData?.strengthComparison?.title || 'Administrator Strength')}
                        </span>
                        <Info className="w-4 h-4 text-muted-foreground/70" />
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

            {/* 3.3 Booth Overview Section: Agent Coverage & Last Election Results Comparison */}
            <BoothOverviewSection
              data={analyticsData?.boothOverview}
              isLoading={analyticsLoading}
              isCollapsed={isExplorerCollapsed}
            />
          </div>
        </div>
      )}
    </div>
  );
}
