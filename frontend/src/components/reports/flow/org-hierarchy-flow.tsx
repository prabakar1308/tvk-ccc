'use client';

import React, { useState, useMemo, useCallback, useRef } from 'react';
import { useLocale } from 'next-intl';
import {
  ReactFlow,
  Controls,
  Background,
  BackgroundVariant,
  MiniMap,
  Node,
  Edge,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  HierarchyDistrict,
  HierarchyBlock,
  HierarchyUnion,
  HierarchyPanchayat,
  HierarchyVillage,
  ScopedAnalytics,
} from '@/services/api/reports';
import {
  Building2,
  Landmark,
  Layers,
  MapPin,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Search,
  BarChart3,
  Info,
  Maximize2,
  Minimize2,
  X,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { KpiMetricsRow } from '../kpi-metrics-row';
import { AdminOverviewChart } from '../charts/admin-overview-chart';
import { EntityStrengthChart } from '../charts/entity-strength-chart';
import { BoothOverviewSection } from '../charts/booth-overview-section';

interface OrgHierarchyFlowProps {
  districts: HierarchyDistrict[];
  selectedDistrictId: string | null;
  selectedBlock: string | null;
  selectedUnionId: string | null;
  selectedPanchayatId: string | null;
  selectedVillageId: string | null;
  onSelectNode: (selection: {
    districtId?: string | null;
    block?: string | null;
    unionId?: string | null;
    panchayatId?: string | null;
    villageId?: string | null;
  }) => void;
  onBackToGrid: () => void;
  analyticsData?: ScopedAnalytics;
  analyticsLoading?: boolean;
  onSelectStrengthEntity?: (id: string, categoryType: string) => void;
}

interface LayoutItem {
  id: string;
  type: 'district' | 'block' | 'union' | 'panchayat' | 'village';
  data: any;
  parentBlockId?: string;
  parentUnionId?: string;
  parentPanchayatId?: string;
  children: LayoutItem[];
  width: number;
}

export function OrgHierarchyFlow({
  districts,
  selectedDistrictId,
  selectedBlock,
  selectedUnionId,
  selectedPanchayatId,
  selectedVillageId,
  onSelectNode,
  onBackToGrid,
  analyticsData,
  analyticsLoading = false,
  onSelectStrengthEntity,
}: OrgHierarchyFlowProps) {
  const locale = useLocale();
  const reportSectionRef = useRef<HTMLDivElement>(null);

  const activeDistrict = useMemo(() => {
    return districts.find((d) => d.id === selectedDistrictId) || districts[0];
  }, [districts, selectedDistrictId]);

  // Search & Expand State
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullScreenCanvas, setIsFullScreenCanvas] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    'dist-all': true,
    'block-KURINJIPADI': true,
    'block-CUDDALORE': true,
  });

  const toggleExpand = useCallback((nodeKey: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setExpandedNodes((prev) => ({
      ...prev,
      [nodeKey]: !prev[nodeKey],
    }));
  }, []);

  const expandAllLevels = useCallback(() => {
    if (!activeDistrict) return;
    const allExpanded: Record<string, boolean> = {
      [`dist-${activeDistrict.id}`]: true,
    };
    (activeDistrict.blocks || []).forEach((block) => {
      allExpanded[`block-${block.id}`] = true;
      (block.unions || []).forEach((union) => {
        allExpanded[`union-${union.id}`] = true;
        (union.panchayats || []).forEach((panchayat) => {
          allExpanded[`panchayat-${panchayat.id}`] = true;
        });
      });
    });
    setExpandedNodes(allExpanded);
  }, [activeDistrict]);

  const collapseToUnions = useCallback(() => {
    if (!activeDistrict) return;
    const unionLevelExpanded: Record<string, boolean> = {
      [`dist-${activeDistrict.id}`]: true,
    };
    (activeDistrict.blocks || []).forEach((block) => {
      unionLevelExpanded[`block-${block.id}`] = true;
    });
    setExpandedNodes(unionLevelExpanded);
  }, [activeDistrict]);

  const isExpanded = useCallback(
    (nodeKey: string, defaultVal = false) => {
      if (expandedNodes[nodeKey] !== undefined) return expandedNodes[nodeKey];
      // Auto-expand selected branches
      if (selectedUnionId && nodeKey === `union-${selectedUnionId}`) return true;
      if (selectedPanchayatId && nodeKey === `panchayat-${selectedPanchayatId}`) return true;
      return defaultVal;
    },
    [expandedNodes, selectedUnionId, selectedPanchayatId]
  );

  // Smooth scroll to Detailed Report
  const scrollToReport = () => {
    if (reportSectionRef.current) {
      reportSectionRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Build 5-tier Tree Nodes and Edges with Non-overlapping Reingold-Tilford Layout
  const { initialNodes, initialEdges } = useMemo(() => {
    const nodes: Node[] = [];
    const edges: Edge[] = [];

    if (!activeDistrict) {
      return { initialNodes: nodes, initialEdges: edges };
    }

    const blocks = activeDistrict.blocks || [];

    // Helper: Build Layout Items recursively
    const blockItems: LayoutItem[] = blocks.map((block) => {
      const unions = block.unions || [];

      const unionItems: LayoutItem[] = unions.map((union) => {
        const panchayats = union.panchayats || [];

        const panchayatItems: LayoutItem[] = panchayats.map((panchayat) => {
          const villages = panchayat.villages || [];

          const villageItems: LayoutItem[] = villages.map((village) => ({
            id: `village-${village.id}`,
            type: 'village',
            data: village,
            parentBlockId: block.id,
            parentUnionId: union.id,
            parentPanchayatId: panchayat.id,
            children: [],
            width: 195,
          }));

          const isPanchayatExp = isExpanded(`panchayat-${panchayat.id}`, false);
          const pChildren = isPanchayatExp ? villageItems : [];
          const pWidth =
            pChildren.length > 0
              ? Math.max(215, pChildren.reduce((s, c) => s + c.width, 0))
              : 215;

          return {
            id: `panchayat-${panchayat.id}`,
            type: 'panchayat',
            data: panchayat,
            parentBlockId: block.id,
            parentUnionId: union.id,
            children: pChildren,
            width: pWidth,
          };
        });

        const isUnionExp = isExpanded(`union-${union.id}`, false);
        const uChildren = isUnionExp ? panchayatItems : [];
        const uWidth =
          uChildren.length > 0
            ? Math.max(235, uChildren.reduce((s, c) => s + c.width, 0))
            : 235;

        return {
          id: `union-${union.id}`,
          type: 'union',
          data: union,
          parentBlockId: block.id,
          children: uChildren,
          width: uWidth,
        };
      });

      const isBlockExp = isExpanded(`block-${block.id}`, true);
      const bChildren = isBlockExp ? unionItems : [];
      const bWidth =
        bChildren.length > 0
          ? Math.max(255, bChildren.reduce((s, c) => s + c.width, 0))
          : 255;

      return {
        id: `block-${block.id}`,
        type: 'block',
        data: block,
        children: bChildren,
        width: bWidth,
      };
    });

    const isDistExp = isExpanded(`dist-${activeDistrict.id}`, true);
    const dChildren = isDistExp ? blockItems : [];
    const dWidth =
      dChildren.length > 0
        ? Math.max(270, dChildren.reduce((s, c) => s + c.width, 0))
        : 270;

    const rootItem: LayoutItem = {
      id: `dist-${activeDistrict.id}`,
      type: 'district',
      data: activeDistrict,
      children: dChildren,
      width: dWidth,
    };

    // Flatten recursive tree into positioned ReactFlow Nodes and Edges
    const levelColors: Record<string, string> = {
      district: '#8F0A1B',
      block: '#2563eb',
      union: '#d97706',
      panchayat: '#059669',
      village: '#7c3aed',
    };

    const flattenTree = (
      item: LayoutItem,
      startX: number,
      y: number,
      parentId: string | null
    ) => {
      const nodeWidth =
        item.type === 'village'
          ? 180
          : item.type === 'panchayat'
          ? 200
          : item.type === 'union'
          ? 220
          : item.type === 'block'
          ? 240
          : 250;

      const nodeX = startX + (item.width - nodeWidth) / 2;
      const nodeY = y;

      const isDistSelected =
        item.type === 'district' &&
        !selectedBlock &&
        !selectedUnionId &&
        !selectedPanchayatId &&
        !selectedVillageId;
      const isBlockSelected =
        item.type === 'block' &&
        selectedBlock === item.data.id &&
        !selectedUnionId &&
        !selectedPanchayatId &&
        !selectedVillageId;
      const isUnionSelected =
        item.type === 'union' &&
        selectedUnionId === item.data.id &&
        !selectedPanchayatId &&
        !selectedVillageId;
      const isPanchayatSelected =
        item.type === 'panchayat' &&
        selectedPanchayatId === item.data.id &&
        !selectedVillageId;
      const isVillageSelected =
        item.type === 'village' && selectedVillageId === item.data.id;

      // Render custom interactive label inside Node
      let nodeContent: React.ReactNode = null;

      if (item.type === 'district') {
        const d = item.data as HierarchyDistrict;
        nodeContent = (
          <div
            onClick={() =>
              onSelectNode({
                districtId: d.id,
                block: null,
                unionId: null,
                panchayatId: null,
                villageId: null,
              })
            }
            className={`w-[250px] p-3 rounded-xl border-2 transition-all cursor-pointer shadow-sm text-left select-none ${
              isDistSelected
                ? 'bg-[#8F0A1B] text-white border-amber-400 ring-4 ring-amber-400/40 shadow-lg scale-102'
                : 'bg-white dark:bg-zinc-900 border-[#8F0A1B]/70 hover:border-[#8F0A1B] text-foreground hover:shadow-md'
            }`}
          >
            <div className="flex items-center justify-between pb-1.5 border-b border-border/40">
              <span
                className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded ${
                  isDistSelected ? 'bg-white/20 text-white' : 'bg-red-50 text-[#8F0A1B] dark:bg-red-950/50 dark:text-red-300'
                }`}
              >
                {locale === 'ta' ? 'மாவட்டம் • தலைமை' : 'District Level'}
              </span>
              <Building2 className={`w-4 h-4 ${isDistSelected ? 'text-amber-300' : 'text-[#8F0A1B]'}`} />
            </div>
            <div className="font-bold font-heading text-sm sm:text-base mt-2 truncate">
              {locale === 'ta' && d.nameTa ? d.nameTa : d.name}
            </div>
            <div
              className={`flex items-center justify-between text-xs mt-2 pt-2 border-t font-semibold ${
                isDistSelected ? 'border-white/20 text-white/90' : 'border-border/60 text-muted-foreground'
              }`}
            >
              <span>{d.blocks?.length || 2} {locale === 'ta' ? 'வட்டங்கள்' : 'Blocks'}</span>
              <span>{d.totalUnions || 6} {locale === 'ta' ? 'ஒன்றியங்கள்' : 'Unions'}</span>
            </div>
          </div>
        );
      } else if (item.type === 'block') {
        const b = item.data as HierarchyBlock;
        const isBlockExp = isExpanded(item.id, true);
        nodeContent = (
          <div
            onClick={() =>
              onSelectNode({
                districtId: activeDistrict.id,
                block: b.id,
                unionId: null,
                panchayatId: null,
                villageId: null,
              })
            }
            className={`w-[240px] p-3 rounded-xl border-2 transition-all cursor-pointer shadow-sm text-left select-none ${
              isBlockSelected
                ? 'bg-blue-600 text-white border-amber-400 ring-4 ring-amber-400/40 shadow-lg scale-102'
                : 'bg-blue-50/90 dark:bg-blue-950/40 border-blue-400 hover:border-blue-600 text-foreground hover:shadow-md'
            }`}
          >
            <div className="flex items-center justify-between pb-1.5 border-b border-border/40">
              <span
                className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded ${
                  isBlockSelected ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200'
                }`}
              >
                {locale === 'ta' ? 'வட்டம்' : 'Block Level'}
              </span>
              <button
                onClick={(e) => toggleExpand(item.id, e)}
                className={`text-xs px-2 py-0.5 rounded flex items-center gap-1 font-bold transition-colors cursor-pointer ${
                  isBlockSelected ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-blue-200/70 text-blue-900 hover:bg-blue-300'
                }`}
                title="Toggle Unions"
              >
                <span>{b.unions?.length || 0} U</span>
                {isBlockExp ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="font-bold text-sm sm:text-base mt-2 truncate flex items-center gap-1.5">
              <Landmark className={`w-4 h-4 shrink-0 ${isBlockSelected ? 'text-amber-300' : 'text-blue-600'}`} />
              <span className="truncate">{locale === 'ta' && b.nameTa ? b.nameTa : b.name}</span>
            </div>
            <div
              className={`flex items-center justify-between text-xs mt-2 pt-2 border-t font-semibold ${
                isBlockSelected ? 'border-white/20 text-white/90' : 'border-blue-200/60 text-blue-900 dark:text-blue-300'
              }`}
            >
              <span>{b.unionsCount || b.unions?.length || 0} {locale === 'ta' ? 'ஒன்றியங்கள்' : 'Unions'}</span>
              <span className="underline">{locale === 'ta' ? 'பகுப்பாய்வு' : 'Analytics'} →</span>
            </div>
          </div>
        );
      } else if (item.type === 'union') {
        const u = item.data as HierarchyUnion;
        const isUnionExp = isExpanded(item.id, false);
        nodeContent = (
          <div
            onClick={() =>
              onSelectNode({
                districtId: activeDistrict.id,
                block: item.parentBlockId || null,
                unionId: u.id,
                panchayatId: null,
                villageId: null,
              })
            }
            className={`w-[220px] p-2.5 rounded-xl border-2 transition-all cursor-pointer shadow-sm text-left select-none ${
              isUnionSelected
                ? 'bg-[#8F0A1B] text-white border-amber-400 ring-4 ring-amber-400/40 shadow-lg scale-102'
                : 'bg-white dark:bg-zinc-900 border-amber-400/80 hover:border-amber-600 text-foreground hover:shadow-md'
            }`}
          >
            <div className="flex items-center justify-between pb-1 border-b border-border/40">
              <span
                className={`text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded ${
                  isUnionSelected ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                }`}
              >
                {locale === 'ta' ? 'ஒன்றியம்' : 'Union'}
              </span>
              <button
                onClick={(e) => toggleExpand(item.id, e)}
                className={`text-xs px-1.5 py-0.5 rounded flex items-center gap-0.5 font-bold transition-colors cursor-pointer ${
                  isUnionSelected ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-amber-200/60 text-amber-950 hover:bg-amber-300'
                }`}
                title="Toggle Panchayats"
              >
                <span>{u.panchayats?.length || 0} P</span>
                {isUnionExp ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
            </div>
            <div className="font-bold text-xs sm:text-sm mt-1.5 truncate flex items-center gap-1.5">
              <Building2 className={`w-3.5 h-3.5 shrink-0 ${isUnionSelected ? 'text-amber-300' : 'text-amber-600'}`} />
              <span className="truncate">{locale === 'ta' && u.nameTa ? u.nameTa : u.name}</span>
            </div>
            <div
              className={`grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] mt-2 pt-1.5 border-t font-semibold tabular-nums ${
                isUnionSelected ? 'border-white/20 text-white/90' : 'border-border/50 text-muted-foreground'
              }`}
            >
              <span>{u.administratorsCount || 0} {locale === 'ta' ? 'நிர்வாகிகள்' : 'Admins'}</span>
              <span>{u.kilaisCount || 0} {locale === 'ta' ? 'கிளை' : 'Kilai'}</span>
              <span>{u.boothsCount || 0} {locale === 'ta' ? 'பூத்' : 'Booths'}</span>
              <span>{u.panchayatsCount || 0} {locale === 'ta' ? 'ஊராட்சி' : 'Panch'}</span>
            </div>
          </div>
        );
      } else if (item.type === 'panchayat') {
        const p = item.data as HierarchyPanchayat;
        const isPanchExp = isExpanded(item.id, false);
        nodeContent = (
          <div
            onClick={() =>
              onSelectNode({
                districtId: activeDistrict.id,
                block: item.parentBlockId || null,
                unionId: item.parentUnionId || null,
                panchayatId: p.id,
                villageId: null,
              })
            }
            className={`w-[200px] p-2.5 rounded-xl border-2 transition-all cursor-pointer shadow-sm text-left select-none ${
              isPanchayatSelected
                ? 'bg-emerald-700 text-white border-amber-400 ring-4 ring-amber-400/40 shadow-lg scale-102'
                : 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-400 hover:border-emerald-600 text-foreground hover:shadow-md'
            }`}
          >
            <div className="flex items-center justify-between pb-1 border-b border-border/40">
              <span
                className={`text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded ${
                  isPanchayatSelected ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                }`}
              >
                {locale === 'ta' ? 'ஊராட்சி' : 'Panchayat'}
              </span>
              <button
                onClick={(e) => toggleExpand(item.id, e)}
                className={`text-xs px-1.5 py-0.5 rounded flex items-center gap-0.5 font-bold transition-colors cursor-pointer ${
                  isPanchayatSelected ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-emerald-200/60 text-emerald-950 hover:bg-emerald-300'
                }`}
                title="Toggle Villages"
              >
                <span>{p.villages?.length || 0} V</span>
                {isPanchExp ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
            </div>
            <div className="font-bold text-xs sm:text-sm mt-1.5 truncate flex items-center gap-1.5">
              <Layers className={`w-3.5 h-3.5 shrink-0 ${isPanchayatSelected ? 'text-amber-300' : 'text-emerald-600'}`} />
              <span className="truncate">{locale === 'ta' && p.nameTa ? p.nameTa : p.name}</span>
            </div>
            <div
              className={`flex items-center justify-between text-[11px] mt-1.5 pt-1.5 border-t font-semibold tabular-nums ${
                isPanchayatSelected ? 'border-white/20 text-white/90' : 'border-emerald-200/60 text-emerald-900 dark:text-emerald-300'
              }`}
            >
              <span>{p.villagesCount || p.villages?.length || 0} {locale === 'ta' ? 'கிராமம்' : 'Villages'}</span>
              <span>{p.boothsCount || 0} {locale === 'ta' ? 'பூத்' : 'Booths'}</span>
            </div>
          </div>
        );
      } else if (item.type === 'village') {
        const v = item.data as HierarchyVillage;
        nodeContent = (
          <div
            onClick={() =>
              onSelectNode({
                districtId: activeDistrict.id,
                block: item.parentBlockId || null,
                unionId: item.parentUnionId || null,
                panchayatId: item.parentPanchayatId || null,
                villageId: v.id,
              })
            }
            className={`w-[180px] p-2 rounded-xl border-2 transition-all cursor-pointer shadow-sm text-left select-none ${
              isVillageSelected
                ? 'bg-violet-700 text-white border-amber-400 ring-4 ring-amber-400/40 shadow-lg scale-102'
                : 'bg-violet-50/90 dark:bg-violet-950/40 border-violet-400 hover:border-violet-600 text-foreground hover:shadow-md'
            }`}
          >
            <div className="flex items-center justify-between pb-1 border-b border-border/40">
              <span
                className={`text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded ${
                  isVillageSelected ? 'bg-white/20 text-white' : 'bg-violet-100 text-violet-900 dark:bg-violet-950/60 dark:text-violet-200'
                }`}
              >
                {locale === 'ta' ? 'கிராமம்' : 'Village'}
              </span>
              <MapPin className={`w-3.5 h-3.5 ${isVillageSelected ? 'text-amber-300' : 'text-violet-600'}`} />
            </div>
            <div className="font-bold text-xs mt-1.5 truncate">
              {locale === 'ta' && v.nameTa ? v.nameTa : v.name}
            </div>
            <div
              className={`flex items-center justify-between text-[11px] mt-1.5 pt-1 border-t font-semibold tabular-nums ${
                isVillageSelected ? 'border-white/20 text-white/90' : 'border-violet-200/60 text-violet-900 dark:text-violet-300'
              }`}
            >
              <span>{v.kilaisCount ?? 0} {locale === 'ta' ? 'கிளை' : 'Kilai'}</span>
              <span>{v.boothsCount ?? 0} {locale === 'ta' ? 'பூத்' : 'Booths'}</span>
            </div>
          </div>
        );
      }

      nodes.push({
        id: item.id,
        position: { x: nodeX, y: nodeY },
        data: { label: nodeContent },
        style: { background: 'transparent', border: 'none', padding: 0 },
      });

      if (parentId) {
        const edgeColor = levelColors[item.type] || '#8F0A1B';
        const isHighlight =
          isDistSelected ||
          isBlockSelected ||
          isUnionSelected ||
          isPanchayatSelected ||
          isVillageSelected;

        edges.push({
          id: `e-${parentId}-${item.id}`,
          source: parentId,
          target: item.id,
          type: 'smoothstep',
          markerEnd: { type: MarkerType.ArrowClosed, color: edgeColor },
          style: {
            stroke: isHighlight ? '#8F0A1B' : edgeColor,
            strokeWidth: isHighlight ? 2.5 : 1.5,
          },
        });
      }

      // Recursively flatten children
      let currentChildX = startX;
      const nextY = y + 180;
      item.children.forEach((child) => {
        flattenTree(child, currentChildX, nextY, item.id);
        currentChildX += child.width;
      });
    };

    flattenTree(rootItem, 100, 40, null);

    return { initialNodes: nodes, initialEdges: edges };
  }, [
    activeDistrict,
    selectedBlock,
    selectedUnionId,
    selectedPanchayatId,
    selectedVillageId,
    isExpanded,
    locale,
    onSelectNode,
    toggleExpand,
  ]);

  // Current scope label for the detailed report banner
  const currentScopeDisplay = useMemo(() => {
    if (selectedVillageId && analyticsData?.scopeTitle) {
      return {
        level: 'village',
        title: analyticsData.scopeTitle,
        titleTa: analyticsData.scopeTitleTa || analyticsData.scopeTitle,
        badge: locale === 'ta' ? 'கிராம நிலை அறிக்கை' : 'Village Level Report',
        badgeBg: 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
      };
    }
    if (selectedPanchayatId && analyticsData?.scopeTitle) {
      return {
        level: 'panchayat',
        title: analyticsData.scopeTitle,
        titleTa: analyticsData.scopeTitleTa || analyticsData.scopeTitle,
        badge: locale === 'ta' ? 'ஊராட்சி நிலை அறிக்கை' : 'Panchayat Level Report',
        badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      };
    }
    if (selectedUnionId && analyticsData?.scopeTitle) {
      return {
        level: 'union',
        title: analyticsData.scopeTitle,
        titleTa: analyticsData.scopeTitleTa || analyticsData.scopeTitle,
        badge: locale === 'ta' ? 'ஒன்றிய நிலை அறிக்கை' : 'Union Level Report',
        badgeBg: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
      };
    }
    if (selectedBlock && analyticsData?.scopeTitle) {
      return {
        level: 'block',
        title: analyticsData.scopeTitle,
        titleTa: analyticsData.scopeTitleTa || analyticsData.scopeTitle,
        badge: locale === 'ta' ? 'வட்ட நிலை அறிக்கை' : 'Block Level Report',
        badgeBg: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
      };
    }
    return {
      level: 'district',
      title: activeDistrict ? (locale === 'ta' && activeDistrict.nameTa ? activeDistrict.nameTa : activeDistrict.name) : 'District',
      titleTa: activeDistrict?.nameTa || 'மாவட்டம்',
      badge: locale === 'ta' ? 'மாவட்ட நிலை அறிக்கை' : 'District Level Report',
      badgeBg: 'bg-red-100 text-[#8F0A1B] dark:bg-red-950/60 dark:text-red-300',
    };
  }, [selectedVillageId, selectedPanchayatId, selectedUnionId, selectedBlock, activeDistrict, analyticsData, locale]);

  return (
    <div className="space-y-6">
      {/* 1. ORG FLOW CANVAS CONTAINER */}
      <div
        className={`w-full bg-white dark:bg-zinc-950 border border-border/70 rounded-xl relative shadow-xs overflow-hidden transition-all duration-300 ${
          isFullScreenCanvas ? 'h-[800px]' : 'h-[530px]'
        }`}
      >
        {/* Top Control Bar Toolbar */}
        <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2.5 pointer-events-none">
          {/* Left Actions */}
          <div className="flex items-center gap-2 pointer-events-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={onBackToGrid}
              className="h-8.5 px-3 gap-1.5 text-xs sm:text-sm font-semibold bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs shadow-xs border-border/80 hover:bg-muted cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-primary" />
              <span>{locale === 'ta' ? 'பகுப்பாய்வு கட்டம்' : 'Back to Grid'}</span>
            </Button>

            {/* Currently Selected Node Indicator */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs border border-border/80 rounded-lg text-xs font-semibold shadow-xs">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-muted-foreground">{locale === 'ta' ? 'தேர்ந்தெடுக்கப்பட்டது:' : 'Selected:'}</span>
              <span className="text-foreground font-bold">
                {locale === 'ta' ? currentScopeDisplay.titleTa : currentScopeDisplay.title}
              </span>
            </div>
          </div>

          {/* Right Toolbar Controls */}
          <div className="flex items-center gap-2 pointer-events-auto flex-wrap">
            {/* Quick Expand / Collapse Controls */}
            <div className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs p-1 rounded-lg border border-border/80 flex items-center gap-1 shadow-xs text-xs">
              <button
                onClick={expandAllLevels}
                className="px-2.5 py-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted font-semibold transition-colors cursor-pointer"
                title="Expand all 5 tiers"
              >
                {locale === 'ta' ? 'அனைத்தையும் விரி' : 'Expand All'}
              </button>
              <div className="w-[1px] h-4 bg-border/60" />
              <button
                onClick={collapseToUnions}
                className="px-2.5 py-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted font-semibold transition-colors cursor-pointer"
                title="Collapse down to unions"
              >
                {locale === 'ta' ? 'ஒன்றியங்கள் மட்டும்' : 'Collapse to Unions'}
              </button>
            </div>

            {/* Jump to Detailed Report Button */}
            <Button
              variant="default"
              size="sm"
              onClick={scrollToReport}
              className="h-8.5 px-3 gap-1.5 text-xs font-semibold bg-[#8F0A1B] hover:bg-[#720815] text-white shadow-xs cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{locale === 'ta' ? 'விரிவான அறிக்கை' : 'View Report ↓'}</span>
            </Button>

            {/* Fullscreen Canvas Toggle */}
            <Button
              variant="outline"
              size="icon"
              onClick={() => setIsFullScreenCanvas((prev) => !prev)}
              className="h-8.5 w-8.5 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs border-border/80 shadow-xs cursor-pointer"
              title={isFullScreenCanvas ? 'Exit Full Canvas' : 'Maximize Flow Canvas'}
            >
              {isFullScreenCanvas ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        {/* Bottom Legend Hint Overlay */}
        <div className="absolute bottom-3 left-3 z-10 pointer-events-none hidden md:flex items-center gap-2 px-3 py-1.5 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xs border border-border/70 rounded-lg text-xs font-medium text-muted-foreground shadow-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#8F0A1B]" /> {locale === 'ta' ? 'மாவட்டம்' : 'District'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> {locale === 'ta' ? 'வட்டம்' : 'Block'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> {locale === 'ta' ? 'ஒன்றியம்' : 'Union'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> {locale === 'ta' ? 'ஊராட்சி' : 'Panchayat'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-violet-600" /> {locale === 'ta' ? 'கிராமம்' : 'Village'}
          </span>
        </div>

        {/* React Flow Visual Canvas */}
        <ReactFlow
          nodes={initialNodes}
          edges={initialEdges}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          className="bg-zinc-50/60 dark:bg-zinc-950/60"
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} />
          <Controls className="bg-white/90 dark:bg-zinc-900/90 border border-border/70 rounded-lg shadow-sm" />
          <MiniMap
            nodeColor={(n) => {
              if (n.id.startsWith('dist-')) return '#8F0A1B';
              if (n.id.startsWith('block-')) return '#2563eb';
              if (n.id.startsWith('union-')) return '#f59e0b';
              if (n.id.startsWith('panchayat-')) return '#10b981';
              return '#8b5cf6';
            }}
            className="bg-white/85 dark:bg-zinc-900/85 border border-border/60 rounded-xl"
          />
        </ReactFlow>
      </div>

      {/* 2. DETAILED HIERARCHY REPORT SECTION */}
      <div ref={reportSectionRef} className="space-y-4 pt-2">
        {/* Section Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-zinc-900 border border-border/70 rounded-xl shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <BarChart3 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${currentScopeDisplay.badgeBg}`}>
                  {currentScopeDisplay.badge}
                </span>
                <h2 className="text-base sm:text-lg font-heading font-extrabold text-foreground">
                  {locale === 'ta' ? currentScopeDisplay.titleTa : currentScopeDisplay.title}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                {locale === 'ta'
                  ? 'மேலே உள்ள வரைபடத்தில் தேர்ந்தெடுக்கப்பட்ட நிலையின் முழு புள்ளிவிவரங்கள் மற்றும் செயல்திறன் அறிக்கை'
                  : 'Comprehensive statistics and performance breakdown for the selected hierarchy node'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {(selectedBlock || selectedUnionId || selectedPanchayatId || selectedVillageId) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  onSelectNode({
                    districtId: activeDistrict.id,
                    block: null,
                    unionId: null,
                    panchayatId: null,
                    villageId: null,
                  })
                }
                className="h-8.5 px-3 gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{locale === 'ta' ? 'மாவட்டத்திற்கு மீட்டமை' : 'Reset to District'}</span>
              </Button>
            )}
          </div>
        </div>

        {/* 2.1 Dynamic Top KPI Metrics Row */}
        <KpiMetricsRow
          kpis={analyticsData?.kpis}
          level={analyticsData?.level}
          scopeTitle={analyticsData?.scopeTitle}
          scopeTitleTa={analyticsData?.scopeTitleTa}
          isLoading={analyticsLoading}
          isCollapsed={true}
        />

        {/* 2.2 Visual Analytics Charts Row: Administration Overview + Entity Strength */}
        <div className="grid grid-cols-1 2xl:grid-cols-2 gap-4">
          {/* Administration Overview Donut Card */}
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

          {/* Child Entity Administrator Strength Card */}
          <Card className="border-border/60 shadow-xs rounded-xl bg-white dark:bg-zinc-900">
            <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between pb-3 border-b border-border/40">
                <div>
                  <h3 className="text-base sm:text-lg font-heading font-bold text-foreground flex items-center gap-2">
                    <span>
                      {locale === 'ta'
                        ? analyticsData?.strengthComparison?.titleTa || 'நிர்வாக பலம்'
                        : analyticsData?.strengthComparison?.title || 'Administrator Strength'}
                    </span>
                    <Info className="w-4 h-4 text-muted-foreground/70" />
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                    {locale === 'ta'
                      ? 'நிர்வாகிகள் எண்ணிக்கையின் ஒப்பீடு'
                      : 'Comparative administrator count by entity'}
                  </p>
                </div>
              </div>

              <div className="pt-3 flex-1">
                <EntityStrengthChart
                  data={analyticsData?.strengthComparison}
                  onSelectEntity={onSelectStrengthEntity}
                  isLoading={analyticsLoading}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 2.3 Booth Overview Section: Agent Coverage & Last Election Results Comparison */}
        <BoothOverviewSection
          data={analyticsData?.boothOverview}
          level={analyticsData?.level}
          isLoading={analyticsLoading}
          isCollapsed={true}
        />
      </div>
    </div>
  );
}
