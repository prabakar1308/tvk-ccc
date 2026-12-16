'use client';

import React, { useState, useMemo } from 'react';
import { useLocale } from 'next-intl';
import { 
  ChevronDown, 
  ChevronRight, 
  Search, 
  Building2, 
  Landmark, 
  MapPin, 
  Layers, 
  X,
  PanelLeftClose,
  PanelLeftOpen,
  GitBranch
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  HierarchyDistrict, 
  HierarchyBlock, 
  HierarchyUnion, 
  HierarchyPanchayat, 
  HierarchyVillage 
} from '@/services/api/reports';

interface HierarchyExplorerProps {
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
  isLoading?: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function HierarchyExplorer({
  districts,
  selectedDistrictId,
  selectedBlock,
  selectedUnionId,
  selectedPanchayatId,
  selectedVillageId,
  onSelectNode,
  isLoading = false,
  isCollapsed = false,
  onToggleCollapse,
}: HierarchyExplorerProps) {
  const locale = useLocale();
  const [search, setSearch] = useState('');
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    'dist-all': true,
    'block-KURINJIPADI': true,
    'block-CUDDALORE': true,
  });

  const toggleNode = (nodeKey: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedNodes(prev => ({
      ...prev,
      [nodeKey]: !prev[nodeKey],
    }));
  };

  const isExpanded = (nodeKey: string, defaultState = true) => {
    return expandedNodes[nodeKey] !== undefined ? expandedNodes[nodeKey] : defaultState;
  };

  // Filter tree nodes when search is entered
  const filteredDistricts = useMemo(() => {
    if (!search.trim()) return districts;
    const q = search.toLowerCase();

    return districts
      .map(district => {
        const matchingBlocks = (district.blocks || [])
          .map(block => {
            const matchingUnions = (block.unions || [])
              .map(union => {
                const matchingPanchayats = (union.panchayats || [])
                  .map(panchayat => {
                    const matchingVillages = (panchayat.villages || []).filter(v =>
                      v.name.toLowerCase().includes(q) || (v.nameTa && v.nameTa.toLowerCase().includes(q))
                    );
                    const panchayatMatches =
                      panchayat.name.toLowerCase().includes(q) ||
                      (panchayat.nameTa && panchayat.nameTa.toLowerCase().includes(q));

                    if (panchayatMatches || matchingVillages.length > 0) {
                      return {
                        ...panchayat,
                        villages: matchingVillages.length > 0 ? matchingVillages : panchayat.villages,
                      };
                    }
                    return null;
                  })
                  .filter(Boolean) as HierarchyPanchayat[];

                const unionMatches =
                  union.name.toLowerCase().includes(q) ||
                  (union.nameTa && union.nameTa.toLowerCase().includes(q));

                if (unionMatches || matchingPanchayats.length > 0) {
                  return {
                    ...union,
                    panchayats: matchingPanchayats.length > 0 ? matchingPanchayats : union.panchayats,
                  };
                }
                return null;
              })
              .filter(Boolean) as HierarchyUnion[];

            const blockMatches =
              block.name.toLowerCase().includes(q) ||
              (block.nameTa && block.nameTa.toLowerCase().includes(q));

            if (blockMatches || matchingUnions.length > 0) {
              return {
                ...block,
                unions: matchingUnions.length > 0 ? matchingUnions : block.unions,
              };
            }
            return null;
          })
          .filter(Boolean) as HierarchyBlock[];

        const distMatches =
          district.name.toLowerCase().includes(q) ||
          (district.nameTa && district.nameTa.toLowerCase().includes(q));

        if (distMatches || matchingBlocks.length > 0) {
          return {
            ...district,
            blocks: matchingBlocks.length > 0 ? matchingBlocks : district.blocks,
          };
        }
        return null;
      })
      .filter(Boolean) as HierarchyDistrict[];
  }, [districts, search]);

  // Collapsed Sidebar Rail
  if (isCollapsed) {
    return (
      <div className="w-12 shrink-0 bg-white dark:bg-zinc-900 border border-border/70 rounded-xl p-2 shadow-xs flex flex-col items-center justify-between h-[420px] lg:h-full transition-all">
        <button
          onClick={onToggleCollapse}
          title="Expand Hierarchy Explorer"
          className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <PanelLeftOpen className="w-4 h-4 text-primary" />
        </button>

        <div className="flex flex-col items-center gap-3 py-4">
          <Building2 className="w-4 h-4 text-primary" />
          <div className="w-[1px] h-10 bg-border/80" />
          <span 
            className="text-xs font-bold text-muted-foreground tracking-wider uppercase select-none"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            {locale === 'ta' ? 'அமைப்பு' : 'Explorer'}
          </span>
          <div className="w-[1px] h-10 bg-border/80" />
          <Landmark className="w-4 h-4 text-blue-600" />
        </div>

        <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
          {districts[0]?.totalUnions || 6}
        </div>
      </div>
    );
  }

  // Expanded Sidebar Tree
  return (
    <div className="w-full lg:w-72 xl:w-80 2xl:w-88 shrink-0 bg-white dark:bg-zinc-900 border border-border/70 rounded-xl p-3.5 shadow-xs flex flex-col h-[420px] lg:h-full transition-all">
      {/* Title & Actions */}
      <div className="flex items-center justify-between pb-2.5 border-b border-border/50">
        <h2 className="text-sm sm:text-base font-heading font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
          <span>{locale === 'ta' ? 'அமைப்பு வழிகாட்டி' : 'Hierarchy Explorer'}</span>
        </h2>
        <div className="flex items-center gap-1">
          {(selectedBlock || selectedUnionId || selectedPanchayatId || selectedVillageId) && (
            <button
              onClick={() => onSelectNode({ districtId: selectedDistrictId, block: null, unionId: null, panchayatId: null, villageId: null })}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer mr-1"
            >
              {locale === 'ta' ? 'அனைத்தும்' : 'Reset'}
            </button>
          )}
          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              title="Collapse Explorer"
              className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative my-2.5">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={locale === 'ta' ? 'மாவட்டம், வட்டம், ஊராட்சி தேடுக...' : 'Search block, union, panchayat...'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 pl-9 pr-7 text-xs sm:text-sm bg-muted/40 border-border/70 focus-visible:ring-primary/20 rounded-lg"
        />
        {search && (
          <button 
            onClick={() => setSearch('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Scrollable Tree View */}
      <div className="flex-1 overflow-y-auto space-y-1 pr-1 main-scrollbar text-xs sm:text-sm">
        {isLoading ? (
          <div className="space-y-2 py-4">
            <div className="h-6 bg-muted/60 animate-pulse rounded-md" />
            <div className="h-6 bg-muted/40 animate-pulse rounded-md ml-3" />
            <div className="h-6 bg-muted/40 animate-pulse rounded-md ml-6" />
            <div className="h-6 bg-muted/30 animate-pulse rounded-md ml-9" />
          </div>
        ) : filteredDistricts.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground text-xs sm:text-sm">
            {locale === 'ta' ? 'முடிவுகள் எதுவும் இல்லை' : 'No matching hierarchy found'}
          </div>
        ) : (
          filteredDistricts.map((district) => {
            const districtKey = `dist-${district.id}`;
            const isDistExpanded = isExpanded(districtKey, true);
            const isDistSelected = !selectedBlock && !selectedUnionId && !selectedPanchayatId && !selectedVillageId;

            return (
              <div key={district.id} className="space-y-1">
                {/* 1. DISTRICT LEVEL */}
                <div 
                  onClick={() => onSelectNode({ districtId: district.id, block: null, unionId: null, panchayatId: null, villageId: null })}
                  className={`flex items-center justify-between px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                    isDistSelected
                      ? 'bg-primary/10 text-primary font-bold'
                      : 'hover:bg-muted/60 text-foreground font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <button 
                      onClick={(e) => toggleNode(districtKey, e)}
                      className="p-0.5 hover:bg-muted rounded-xs text-muted-foreground"
                    >
                      {isDistExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    </button>
                    <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="truncate text-xs sm:text-sm">
                      {locale === 'ta' && district.nameTa ? district.nameTa : district.name}
                    </span>
                  </div>
                  <Badge variant="secondary" className="text-xs h-5 px-2 bg-muted font-bold text-muted-foreground shrink-0">
                    {district.totalUnions || district.blocks?.reduce((acc, b) => acc + (b.unionsCount || 0), 0) || 6}
                  </Badge>
                </div>

                {/* 2. BLOCKS UNDER DISTRICT */}
                {isDistExpanded && district.blocks && (
                  <div className="pl-3 space-y-1 border-l border-border/50 ml-3">
                    {district.blocks.map((block) => {
                      const blockKey = `block-${block.id}`;
                      const isBlockSelected = selectedBlock === block.id && !selectedUnionId && !selectedPanchayatId && !selectedVillageId;
                      const isBlockExpanded = isExpanded(blockKey, true);

                      return (
                        <div key={block.id} className="space-y-1">
                          {/* BLOCK NODE */}
                          <div
                            onClick={() => onSelectNode({ districtId: district.id, block: block.id, unionId: null, panchayatId: null, villageId: null })}
                            className={`flex items-center justify-between px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                              isBlockSelected
                                ? 'bg-blue-500/15 text-blue-700 dark:text-blue-400 font-bold'
                                : 'hover:bg-muted/50 text-foreground font-medium'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <button 
                                onClick={(e) => toggleNode(blockKey, e)}
                                className="p-0.5 hover:bg-muted rounded-xs text-muted-foreground"
                              >
                                {isBlockExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                              </button>
                              <Landmark className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                              <span className="truncate text-xs sm:text-sm">
                                {locale === 'ta' && block.nameTa ? block.nameTa : block.name}
                              </span>
                            </div>
                            <Badge className="text-xs h-5 px-2 font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-none shrink-0">
                              {block.unionsCount || block.unions?.length || 0}
                            </Badge>
                          </div>

                          {/* 3. UNIONS UNDER BLOCK */}
                          {isBlockExpanded && block.unions && (
                            <div className="pl-3 space-y-1 border-l border-border/40 ml-2.5">
                              {block.unions.map((union) => {
                                const unionKey = `union-${union.id}`;
                                const isUnionSelected = selectedUnionId === union.id && !selectedPanchayatId && !selectedVillageId;
                                const isUnionExpanded = isExpanded(unionKey, selectedUnionId === union.id);

                                return (
                                  <div key={union.id} className="space-y-0.5">
                                    {/* UNION NODE */}
                                    <div
                                      onClick={() => onSelectNode({ districtId: district.id, block: block.id, unionId: union.id, panchayatId: null, villageId: null })}
                                      className={`flex items-center justify-between px-2 py-1 rounded-md cursor-pointer transition-all ${
                                        isUnionSelected
                                          ? 'bg-[#8F0A1B] text-white font-bold shadow-2xs'
                                          : 'hover:bg-muted/70 text-foreground/90 font-medium'
                                      }`}
                                    >
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <button 
                                          onClick={(e) => toggleNode(unionKey, e)}
                                          className={`p-0.5 rounded-xs ${isUnionSelected ? 'text-white/80' : 'text-muted-foreground'}`}
                                        >
                                          {isUnionExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                                        </button>
                                        <Building2 className={`w-3.5 h-3.5 shrink-0 ${isUnionSelected ? 'text-white' : 'text-amber-600'}`} />
                                        <span className="truncate text-xs sm:text-sm">
                                          {locale === 'ta' && union.nameTa ? union.nameTa : union.name}
                                        </span>
                                      </div>
                                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold tabular-nums ${isUnionSelected ? 'bg-white/20 text-white' : 'text-muted-foreground'}`}>
                                        {union.panchayatsCount || union.panchayats?.length || 0}
                                      </span>
                                    </div>

                                    {/* 4. PANCHAYATS UNDER UNION */}
                                    {isUnionExpanded && union.panchayats && (
                                      <div className="pl-3 space-y-0.5 border-l border-border/30 ml-2">
                                        {union.panchayats.map((panchayat) => {
                                          const panchayatKey = `panchayat-${panchayat.id}`;
                                          const isPanchayatSelected = selectedPanchayatId === panchayat.id && !selectedVillageId;
                                          const isPanchayatExpanded = isExpanded(panchayatKey, selectedPanchayatId === panchayat.id);

                                          return (
                                            <div key={panchayat.id} className="space-y-0.5">
                                              {/* PANCHAYAT NODE */}
                                              <div
                                                onClick={() => onSelectNode({
                                                  districtId: district.id,
                                                  block: block.id,
                                                  unionId: union.id,
                                                  panchayatId: panchayat.id,
                                                  villageId: null,
                                                })}
                                                className={`flex items-center justify-between px-2 py-1 rounded-md cursor-pointer transition-colors ${
                                                  isPanchayatSelected
                                                    ? 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300 font-bold'
                                                    : 'hover:bg-muted/50 text-muted-foreground hover:text-foreground'
                                                }`}
                                              >
                                                <div className="flex items-center gap-1.5 min-w-0">
                                                  <button
                                                    onClick={(e) => toggleNode(panchayatKey, e)}
                                                    className="p-0.5 text-muted-foreground hover:text-foreground"
                                                  >
                                                    {isPanchayatExpanded ? <ChevronDown className="w-2.5 h-2.5" /> : <ChevronRight className="w-2.5 h-2.5" />}
                                                  </button>
                                                  <Layers className="w-3 h-3 text-emerald-600 shrink-0" />
                                                  <span className="truncate text-xs sm:text-sm">
                                                    {locale === 'ta' && panchayat.nameTa ? panchayat.nameTa : panchayat.name}
                                                  </span>
                                                </div>
                                                <span className="text-xs text-muted-foreground/80 font-semibold tabular-nums">
                                                  {panchayat.villagesCount || panchayat.villages?.length || 0}
                                                </span>
                                              </div>

                                              {/* 5. VILLAGES UNDER PANCHAYAT */}
                                              {isPanchayatExpanded && panchayat.villages && (
                                                <div className="pl-3 space-y-0.5 border-l border-border/30 ml-2">
                                                  {panchayat.villages.map((village) => {
                                                    const isVillageSelected = selectedVillageId === village.id;

                                                    return (
                                                      <div
                                                        key={village.id}
                                                        onClick={() => onSelectNode({
                                                          districtId: district.id,
                                                          block: block.id,
                                                          unionId: union.id,
                                                          panchayatId: panchayat.id,
                                                          villageId: village.id,
                                                        })}
                                                        className={`flex items-center justify-between px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                                                          isVillageSelected
                                                            ? 'bg-primary/10 text-primary font-bold'
                                                            : 'hover:bg-muted/40 text-muted-foreground hover:text-foreground'
                                                        }`}
                                                      >
                                                        <div className="flex items-center gap-1.5 min-w-0">
                                                          <MapPin className={`w-2.5 h-2.5 shrink-0 ${isVillageSelected ? 'text-primary' : 'text-violet-500'}`} />
                                                          <span className="truncate text-xs font-medium">
                                                            {locale === 'ta' && village.nameTa ? village.nameTa : village.name}
                                                          </span>
                                                        </div>
                                                        <span
                                                          className={`text-[11px] font-semibold tabular-nums ${
                                                            (village.kilaisCount ?? 0) > 0
                                                              ? 'text-blue-600 dark:text-blue-400'
                                                              : 'text-muted-foreground/60'
                                                          }`}
                                                          title={
                                                            locale === 'ta'
                                                              ? `${village.kilaisCount ?? 0} கிளைகள்`
                                                              : `${village.kilaisCount ?? 0} Kilai`
                                                          }
                                                        >
                                                          {village.kilaisCount ?? 0}
                                                        </span>
                                                      </div>
                                                    );
                                                  })}
                                                </div>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
