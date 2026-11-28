'use client';

import { useTranslations } from 'next-intl';
import { Card } from '@/components/ui/card';
import { Calendar, Users, MapPin, Image as ImageIcon } from 'lucide-react';
import { JourneyYearSummary } from '@/services/api/journey';

interface YearlyStatsStripProps {
  year: number;
  summary?: JourneyYearSummary;
}

export function YearlyStatsStrip({ year, summary }: YearlyStatsStripProps) {
  const t = useTranslations('Journey');

  const stats = [
    {
      label: t('totalEvents'),
      value: summary?.eventCount ?? 0,
      icon: Calendar,
      iconBg: 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/70',
    },
    {
      label: t('participation'),
      value: (summary?.participation ?? 0).toLocaleString(),
      icon: Users,
      iconBg: 'bg-orange-50 text-orange-600 ring-1 ring-orange-200/70',
    },
    {
      label: t('locationsCovered'),
      value: summary?.locationsCovered ?? 0,
      icon: MapPin,
      iconBg: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70',
    },
    {
      label: t('photosArchived'),
      value: summary?.photosArchived ?? 0,
      icon: ImageIcon,
      iconBg: 'bg-sky-50 text-sky-600 ring-1 ring-sky-200/70',
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center">
      {/* Left Title */}
      <div className="lg:col-span-3 flex items-center gap-2 px-1">
        <div className="h-6 w-1 rounded-full bg-gradient-to-b from-amber-500 to-orange-400" />
        <div>
          <h2 className="text-sm font-heading font-extrabold text-slate-800 dark:text-zinc-100 leading-none">
            {t('atAGlance', { year })}
          </h2>
          <p className="text-[11px] text-muted-foreground font-medium mt-0.5 leading-none">
            {t('atAGlanceDesc')}
          </p>
        </div>
      </div>

      {/* 4 Minimal-Height KPI Cards */}
      <div className="lg:col-span-9 grid grid-cols-2 sm:grid-cols-4 gap-2">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.label}
              className="border-amber-200/60 bg-white dark:bg-zinc-900 rounded-xl shadow-xs hover:shadow-sm transition-shadow py-1.5 px-3 flex flex-row items-center gap-2.5"
            >
              <div className={`p-1.5 rounded-lg shrink-0 ${stat.iconBg}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-base sm:text-lg font-heading font-extrabold text-slate-800 dark:text-zinc-100 leading-none tabular-nums">
                  {stat.value}
                </div>
                <div className="text-[11px] font-semibold text-muted-foreground mt-0.5 truncate leading-none">
                  {stat.label}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
