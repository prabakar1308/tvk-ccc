'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import {
  Building2,
  GitBranch,
  Users,
  MapPin,
  Layers,
  Landmark,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { ScopedKpiItem } from '@/services/api/reports';
import { getDistrictLabel, getConstituencyCode } from '@/lib/region-config';

interface KpiMetricsRowProps {
  kpis?: ScopedKpiItem[];
  level?: string;
  scopeTitle?: string;
  scopeTitleTa?: string;
  isLoading?: boolean;
  isCollapsed?: boolean;
}

const iconMap: Record<string, any> = {
  Building2,
  GitBranch,
  Users,
  MapPin,
  Layers,
  Landmark,
};

const iconThemeMap: Record<string, { bg: string; color: string; accent: string; dot: string }> = {
  unions: {
    bg: 'bg-red-50 dark:bg-red-950/40',
    color: 'text-[#8F0A1B] dark:text-red-400',
    accent: 'bg-[#8F0A1B]/80',
    dot: 'bg-[#8F0A1B]',
  },
  panchayats: {
    bg: 'bg-teal-50 dark:bg-teal-950/40',
    color: 'text-teal-600 dark:text-teal-400',
    accent: 'bg-teal-500/80',
    dot: 'bg-teal-500',
  },
  villages: {
    bg: 'bg-violet-50 dark:bg-violet-950/40',
    color: 'text-violet-600 dark:text-violet-400',
    accent: 'bg-violet-500/80',
    dot: 'bg-violet-500',
  },
  kilais: {
    bg: 'bg-blue-50 dark:bg-blue-950/40',
    color: 'text-blue-600 dark:text-blue-400',
    accent: 'bg-blue-500/80',
    dot: 'bg-blue-500',
  },
  administrators: {
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    color: 'text-amber-600 dark:text-amber-400',
    accent: 'bg-amber-500/80',
    dot: 'bg-amber-500',
  },
  booths: {
    bg: 'bg-purple-50 dark:bg-purple-950/40',
    color: 'text-purple-600 dark:text-purple-400',
    accent: 'bg-purple-500/80',
    dot: 'bg-purple-500',
  },
  wings: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    color: 'text-emerald-600 dark:text-emerald-400',
    accent: 'bg-emerald-500/80',
    dot: 'bg-emerald-500',
  },
  voters: {
    bg: 'bg-cyan-50 dark:bg-cyan-950/40',
    color: 'text-cyan-700 dark:text-cyan-400',
    accent: 'bg-cyan-600/80',
    dot: 'bg-cyan-600',
  },
};

export function KpiMetricsRow({
  kpis,
  isLoading = false,
}: KpiMetricsRowProps) {
  const locale = useLocale();

  const displayKpis: ScopedKpiItem[] =
    kpis && kpis.length > 0
      ? kpis
      : [
          { id: 'unions', label: 'Total Unions', labelTa: 'மொத்த ஒன்றியங்கள்', value: 10, deltaText: getDistrictLabel('en'), icon: 'Building2', color: 'text-primary' },
          { id: 'panchayats', label: 'Total Panchayats', labelTa: 'மொத்த ஊராட்சிகள்', value: 104, deltaText: 'District Panchayats', icon: 'Landmark', color: 'text-teal-600' },
          { id: 'villages', label: 'Total Villages', labelTa: 'மொத்த கிராமங்கள்', value: 377, deltaText: 'District Villages', icon: 'MapPin', color: 'text-violet-600' },
          { id: 'kilais', label: 'Total Kilai', labelTa: 'மொத்த கிளைகள்', value: 13, deltaText: 'District Kilais', icon: 'GitBranch', color: 'text-blue-600' },
          { id: 'administrators', label: 'Total Administrators', labelTa: 'நிர்வாகிகள்', value: 211, deltaText: 'District Cadres', icon: 'Users', color: 'text-amber-600' },
          { id: 'booths', label: 'Total Booths', labelTa: 'வாக்குச்சாவடிகள்', value: 278, deltaText: `${getConstituencyCode()} Booths`, icon: 'MapPin', color: 'text-purple-600' },
          { id: 'wings', label: 'Active Wings', labelTa: 'செயல்பாட்டு அணிகள்', value: 8, deltaText: '8 wings active', icon: 'Layers', color: 'text-emerald-600' },
          {
            id: 'voters',
            label: 'Total Voters',
            labelTa: 'மொத்த வாக்காளர்கள்',
            value: 239900,
            deltaText: 'District voters',
            icon: 'Users',
            color: 'text-teal-600',
            breakdown: { male: 119587, female: 120235, thirdGender: 78 },
          },
        ];

  const isOddGrid = displayKpis.length === 5 || displayKpis.length === 7;
  const gridClass =
    displayKpis.length === 5
      ? 'grid-cols-1 sm:grid-cols-2  2xl:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2  2xl:grid-cols-3';

  return (
    <div className={`grid gap-3 ${gridClass}`}>
      {displayKpis.map((c) => {
        const Icon = iconMap[c.icon] || Building2;
        const theme = iconThemeMap[c.id] || {
          bg: 'bg-muted',
          color: 'text-primary',
          accent: 'bg-primary/70',
          dot: 'bg-primary',
        };
        const shouldSpanWide = c.id === 'voters' && isOddGrid;

        return (
          <Card
            key={c.id}
            className={`py-0 gap-0 border border-border/70 shadow-xs hover:shadow-md hover:border-border transition-all duration-200 bg-white dark:bg-zinc-900 rounded-xl overflow-hidden ${
              shouldSpanWide ? 'sm:col-span-2 lg:col-span-2 min-[1401px]:col-span-2' : ''
            }`}
          >
            <div className={`h-0.5 w-full ${theme.accent}`} />
            <CardContent className="p-3 sm:p-3.5 flex flex-col justify-between gap-2 h-full">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground tracking-wide truncate">
                  {locale === 'ta' && c.labelTa ? c.labelTa : c.label}
                </span>
                <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg ${theme.bg} ${theme.color} flex items-center justify-center shrink-0`}>
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <div className="text-xl sm:text-2xl font-heading font-extrabold text-foreground tracking-tight tabular-nums leading-none">
                  {isLoading ? (
                    <div className="h-6 sm:h-7 w-20 bg-muted/60 animate-pulse rounded-md" />
                  ) : (
                    c.value.toLocaleString()
                  )}
                </div>
              </div>

              {(c.id === 'voters' || c.id === 'administrators') && c.breakdown ? (
                <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-border/40 text-[11px] font-semibold">
                  {isLoading ? (
                    <div className="h-4 w-full bg-muted/50 animate-pulse rounded" />
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                        <span className="opacity-75">{locale === 'ta' ? 'ஆண்' : 'M'}:</span>
                        <span className="tabular-nums">{c.breakdown.male.toLocaleString()}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-pink-50 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300">
                        <span className="opacity-75">{locale === 'ta' ? 'பெண்' : 'F'}:</span>
                        <span className="tabular-nums">{c.breakdown.female.toLocaleString()}</span>
                      </span>
                      {(c.id === 'voters' || c.breakdown.thirdGender > 0) && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
                          <span className="opacity-75">{locale === 'ta' ? 'மற்' : '3rd'}:</span>
                          <span className="tabular-nums">{c.breakdown.thirdGender.toLocaleString()}</span>
                        </span>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground pt-1.5 border-t border-border/40">
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${theme.dot}`} />
                  <span className="truncate">{c.deltaText || 'Live count'}</span>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
