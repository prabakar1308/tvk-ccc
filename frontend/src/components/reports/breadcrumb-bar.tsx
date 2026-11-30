'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import {
  ChevronRight,
  RotateCcw,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  LayoutGrid,
  Network,
} from 'lucide-react';

interface BreadcrumbBarProps {
  districtName?: string | null;
  blockName?: string | null;
  unionName?: string | null;
  panchayatName?: string | null;
  villageName?: string | null;
  onReset: () => void;
  onSelectDistrict: () => void;
  onSelectBlock: () => void;
  onSelectUnion: () => void;
  onSelectPanchayat: () => void;
  isExplorerCollapsed?: boolean;
  onToggleExplorer?: () => void;
  viewMode: 'grid' | 'flow';
  onToggleViewMode: (mode: 'grid' | 'flow') => void;
}

export function BreadcrumbBar({
  districtName,
  blockName,
  unionName,
  panchayatName,
  villageName,
  onReset,
  onSelectDistrict,
  onSelectBlock,
  onSelectUnion,
  onSelectPanchayat,
  isExplorerCollapsed = false,
  onToggleExplorer,
  viewMode,
  onToggleViewMode,
}: BreadcrumbBarProps) {
  const locale = useLocale();

  const isFiltered = Boolean(blockName || unionName || panchayatName || villageName);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-2 px-3.5 bg-muted/40 border border-border/50 rounded-xl text-xs sm:text-sm font-medium text-muted-foreground">
      <div className="flex items-center gap-2 flex-wrap min-w-0">
        {/* Hierarchy Explorer Quick Toggle (Desktop) */}
        {onToggleExplorer && (
          <button
            type="button"
            onClick={onToggleExplorer}
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 mr-1 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-800 border border-border/70 text-foreground hover:bg-muted transition-colors cursor-pointer shadow-2xs"
            title={isExplorerCollapsed ? 'Expand Explorer' : 'Collapse Explorer'}
          >
            {isExplorerCollapsed ? (
              <>
                <PanelLeftOpen className="w-4 h-4 text-primary" />
                <span>{locale === 'ta' ? 'அமைப்பு' : 'Explorer'}</span>
              </>
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">{locale === 'ta' ? 'மறை' : 'Collapse'}</span>
              </>
            )}
          </button>
        )}

        {/* Root */}
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-1.5 hover:text-primary transition-colors cursor-pointer"
        >
          <Home className="w-4 h-4 text-primary" />
          <span>{locale === 'ta' ? 'தமிழ்நாடு' : 'Tamil Nadu'}</span>
        </button>

        {/* 1. District */}
        {districtName && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
            <button
              type="button"
              onClick={onSelectDistrict}
              className={`hover:text-primary transition-colors cursor-pointer ${
                !blockName && !unionName && !panchayatName && !villageName ? 'text-primary font-bold' : ''
              }`}
            >
              {districtName}
            </button>
          </>
        )}

        {/* 2. Block */}
        {blockName && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
            <button
              type="button"
              onClick={onSelectBlock}
              className={`hover:text-primary transition-colors cursor-pointer ${
                !unionName && !panchayatName && !villageName ? 'text-primary font-bold' : ''
              }`}
            >
              {blockName}
            </button>
          </>
        )}

        {/* 3. Union */}
        {unionName && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
            <button
              type="button"
              onClick={onSelectUnion}
              className={`hover:text-primary transition-colors cursor-pointer ${
                !panchayatName && !villageName ? 'text-primary font-bold' : ''
              }`}
            >
              {unionName}
            </button>
          </>
        )}

        {/* 4. Panchayat */}
        {panchayatName && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
            <button
              type="button"
              onClick={onSelectPanchayat}
              className={`hover:text-primary transition-colors cursor-pointer ${
                !villageName ? 'text-primary font-bold' : ''
              }`}
            >
              {panchayatName}
            </button>
          </>
        )}

        {/* 5. Village */}
        {villageName && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
            <span className="text-primary font-bold">{villageName}</span>
          </>
        )}
      </div>

      {/* Right Side Actions: Reset + View Mode Toggle */}
      <div className="relative z-10 flex items-center gap-2 shrink-0 ml-auto">
        {isFiltered && (
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors shrink-0 cursor-pointer px-2 py-1 rounded-md hover:bg-muted"
            title="Reset drill-down filters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{locale === 'ta' ? 'அனைத்தும்' : 'Reset'}</span>
          </button>
        )}

        {/* View Mode Toggle: [ 📊 Grid | 🌐 Org Flow Map ] */}
        <div className="bg-muted/70 p-0.5 rounded-lg border border-border/80 flex items-center gap-0.5">
          <button
            type="button"
            aria-pressed={viewMode === 'grid'}
            onClick={() => onToggleViewMode('grid')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-zinc-800 text-primary shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
            <span>{locale === 'ta' ? 'பகுப்பாய்வு கட்டம்' : 'Analytics Grid'}</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'flow'}
            onClick={() => onToggleViewMode('flow')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'flow'
                ? 'bg-white dark:bg-zinc-800 text-primary shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Network className="w-3.5 h-3.5 shrink-0" />
            <span>{locale === 'ta' ? 'அமைப்பு வரைபடம்' : 'Org Flow Map'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
