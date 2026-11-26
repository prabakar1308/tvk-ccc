'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { 
  BarChart3, 
  Calendar, 
  Download, 
  MapPin, 
  LayoutGrid, 
  Network, 
  ChevronDown 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ReportsHeaderProps {
  districts: Array<{ id: string; name: string; nameTa?: string }>;
  selectedDistrictId: string | null;
  onSelectDistrict: (id: string | null) => void;
  dateRange: { startDate: string; endDate: string; label: string };
  onSelectDateRange: (range: { startDate: string; endDate: string; label: string }) => void;
  viewMode: 'grid' | 'flow';
  onToggleViewMode: (mode: 'grid' | 'flow') => void;
  onExport: (format: 'xlsx' | 'csv') => void;
  isExporting?: boolean;
}

export function ReportsHeader({
  districts,
  selectedDistrictId,
  onSelectDistrict,
  dateRange,
  onSelectDateRange,
  viewMode,
  onToggleViewMode,
  onExport,
  isExporting = false,
}: ReportsHeaderProps) {
  const locale = useLocale();

  const selectedDistrict = districts.find(d => d.id === selectedDistrictId) || districts[0];
  const districtDisplayName = selectedDistrict
    ? (locale === 'ta' && selectedDistrict.nameTa ? selectedDistrict.nameTa : selectedDistrict.name)
    : (locale === 'ta' ? 'கடலூர் மாவட்டம்' : 'Cuddalore District');

  const presetRanges = [
    { label: 'Oct 01, 2026 - Oct 31, 2026', startDate: '2026-10-01', endDate: '2026-10-31' },
    { label: 'Last 30 Days', startDate: new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0], endDate: new Date().toISOString().split('T')[0] },
    { label: 'Last 90 Days', startDate: new Date(Date.now() - 90 * 86400000).toISOString().split('T')[0], endDate: new Date().toISOString().split('T')[0] },
    { label: 'Year to Date (2026)', startDate: '2026-01-01', endDate: '2026-12-31' },
  ];

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-border/60">
      {/* Title & Subtitle */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
          <BarChart3 className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-xl md:text-2xl font-heading font-bold text-foreground flex items-center gap-2">
            {locale === 'ta' ? 'அறிக்கைகள் மற்றும் பகுப்பாய்வு' : 'Reports & Analytics'}
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground font-medium">
            {locale === 'ta' 
              ? 'கள நிலவரம் மற்றும் செயல்திறன் • மாவட்டம் | ஒன்றியம் | கிளை | அணிகள்' 
              : 'Organizational Performance • District | Union | Kilai | Wings'}
          </p>
        </div>
      </div>

      {/* Action Controls Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* View Mode Toggle: [ 📊 Grid | 🌐 Org Flow Map ] */}
        <div className="bg-muted/70 p-1 rounded-lg border border-border/80 flex items-center gap-1">
          <button
            onClick={() => onToggleViewMode('grid')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-zinc-800 text-primary shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>{locale === 'ta' ? 'பகுப்பாய்வு கட்டம்' : 'Analytics Grid'}</span>
          </button>
          <button
            onClick={() => onToggleViewMode('flow')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              viewMode === 'flow'
                ? 'bg-white dark:bg-zinc-800 text-primary shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Network className="w-4 h-4" />
            <span>{locale === 'ta' ? 'அமைப்பு வரைபடம்' : 'Org Flow Map'}</span>
          </button>
        </div>

        {/* District Selector Dropdown */}
        {/* <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 h-9 px-3.5 rounded-lg bg-white dark:bg-zinc-900 border border-border/80 text-xs sm:text-sm font-semibold shadow-xs hover:bg-muted/40 transition-colors cursor-pointer outline-none">
            <MapPin className="w-4 h-4 text-primary" />
            <span>{districtDisplayName}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-60 ml-0.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem 
              onClick={() => onSelectDistrict(null)}
              className="text-xs sm:text-sm font-medium cursor-pointer"
            >
              {locale === 'ta' ? 'அனைத்து மாவட்டங்கள்' : 'All Districts'}
            </DropdownMenuItem>
            {districts.map((d) => (
              <DropdownMenuItem
                key={d.id}
                onClick={() => onSelectDistrict(d.id)}
                className="text-xs sm:text-sm font-medium cursor-pointer"
              >
                {locale === 'ta' && d.nameTa ? d.nameTa : d.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu> */}

        {/* Date Range Picker Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 h-9 px-3.5 rounded-lg bg-white dark:bg-zinc-900 border border-border/80 text-xs sm:text-sm font-semibold shadow-xs hover:bg-muted/40 transition-colors cursor-pointer outline-none">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <span>{dateRange.label}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-60 ml-0.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            {presetRanges.map((preset) => (
              <DropdownMenuItem
                key={preset.label}
                onClick={() => onSelectDateRange(preset)}
                className="text-xs sm:text-sm font-medium cursor-pointer"
              >
                {preset.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Export Button */}
        <DropdownMenu>
          <DropdownMenuTrigger 
            disabled={isExporting}
            className="flex items-center gap-2 h-9 px-3.5 rounded-lg bg-white dark:bg-zinc-900 border border-border/80 text-xs sm:text-sm font-semibold hover:border-primary/40 shadow-xs hover:bg-muted/40 transition-colors cursor-pointer outline-none disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-muted-foreground" />
            <span>{isExporting ? (locale === 'ta' ? 'பதிவிறக்குகிறது...' : 'Exporting...') : (locale === 'ta' ? 'ஏற்றுமதி' : 'Export')}</span>
            <ChevronDown className="w-3 h-3 opacity-60 ml-0.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem 
              onClick={() => onExport('xlsx')} 
              className="text-xs sm:text-sm font-medium cursor-pointer"
            >
              Excel Workbook (.xlsx)
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => onExport('csv')} 
              className="text-xs sm:text-sm font-medium cursor-pointer"
            >
              Comma Separated (.csv)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
