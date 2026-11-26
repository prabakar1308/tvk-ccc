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
  ArrowUpRight
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { ScopedKpiItem } from '@/services/api/reports';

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

const iconThemeMap: Record<string, { bg: string; color: string }> = {
  unions: { bg: 'bg-red-50 dark:bg-red-950/40', color: 'text-[#8F0A1B] dark:text-red-400' },
  kilais: { bg: 'bg-blue-50 dark:bg-blue-950/40', color: 'text-blue-600 dark:text-blue-400' },
  administrators: { bg: 'bg-amber-50 dark:bg-amber-950/40', color: 'text-amber-600 dark:text-amber-400' },
  booths: { bg: 'bg-purple-50 dark:bg-purple-950/40', color: 'text-purple-600 dark:text-purple-400' },
  wings: { bg: 'bg-emerald-50 dark:bg-emerald-950/40', color: 'text-emerald-600 dark:text-emerald-400' },
  panchayats: { bg: 'bg-teal-50 dark:bg-teal-950/40', color: 'text-teal-600 dark:text-teal-400' },
  villages: { bg: 'bg-violet-50 dark:bg-violet-950/40', color: 'text-violet-600 dark:text-violet-400' },
  voters: { bg: 'bg-emerald-50 dark:bg-emerald-950/40', color: 'text-emerald-600 dark:text-emerald-400' },
};

export function KpiMetricsRow({
  kpis,
  level = 'district',
  isLoading = false,
  isCollapsed = false,
}: KpiMetricsRowProps) {
  const locale = useLocale();

  // Default fallback if loading or uninitialized
  const displayKpis = kpis && kpis.length > 0 ? kpis : [
    { id: 'unions', label: 'Total Unions', labelTa: 'மொத்த ஒன்றியங்கள்', value: 6, deltaText: 'Kurinjipadi District', icon: 'Building2', color: 'text-primary' },
    { id: 'kilais', label: 'Total Kilai', labelTa: 'மொத்த கிளைகள்', value: 12, deltaText: '+2 vs last month', icon: 'GitBranch', color: 'text-blue-600' },
    { id: 'administrators', label: 'Total Administrators', labelTa: 'நிர்வாகிகள்', value: 2450, deltaText: '+45 vs last month', icon: 'Users', color: 'text-amber-600' },
    { id: 'booths', label: 'Total Booths', labelTa: 'வாக்குச்சாவடிகள்', value: 278, deltaText: 'Kurinjipadi District', icon: 'MapPin', color: 'text-purple-600' },
    { id: 'wings', label: 'Active Wings', labelTa: 'செயல்பாட்டு அணிகள்', value: 8, deltaText: '8 wings active', icon: 'Layers', color: 'text-emerald-600' },
  ];

  const gridClass = displayKpis.length === 4
    ? 'grid-cols-2 sm:grid-cols-4'
    : displayKpis.length === 5
    ? (isCollapsed ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5' : 'grid-cols-2 sm:grid-cols-3 2xl:grid-cols-5')
    : (isCollapsed ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6' : 'grid-cols-2 sm:grid-cols-3 2xl:grid-cols-6');

  return (
    <div className={`grid gap-3 sm:gap-4 ${gridClass}`}>
      {displayKpis.map((c) => {
        const Icon = iconMap[c.icon] || Building2;
        const theme = iconThemeMap[c.id] || { bg: 'bg-muted', color: 'text-primary' };

        return (
          <Card 
            key={c.id} 
            className="border-border/60 shadow-xs hover:shadow-md transition-all duration-200 bg-white dark:bg-zinc-900 rounded-xl"
          >
            <CardContent className="p-3.5 sm:p-4.5 flex flex-col justify-between h-full">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs sm:text-sm font-semibold text-muted-foreground line-clamp-1">
                  {locale === 'ta' && c.labelTa ? c.labelTa : c.label}
                </span>
                <div className={`p-2 rounded-xl ${theme.bg} ${theme.color} shrink-0`}>
                  <Icon className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                </div>
              </div>

              <div className="mt-2.5 sm:mt-3">
                <div className="text-xl sm:text-2xl xl:text-3xl font-heading font-extrabold text-foreground tracking-tight">
                  {isLoading ? (
                    <div className="h-7 sm:h-8 w-20 bg-muted/60 animate-pulse rounded-md" />
                  ) : (
                    c.value.toLocaleString()
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1.5">
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{c.deltaText || 'Live count'}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
