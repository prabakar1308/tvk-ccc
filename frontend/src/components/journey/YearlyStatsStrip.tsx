'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Card } from '@/components/ui/card';
import { Calendar, Users, MapPin, Image as ImageIcon, ChevronDown } from 'lucide-react';
import { JourneyYearSummary } from '@/services/api/journey';
import { cn } from '@/lib/utils';

interface YearlyStatsStripProps {
  year: number;
  summary?: JourneyYearSummary;
}

export function YearlyStatsStrip({ year, summary }: YearlyStatsStripProps) {
  const t = useTranslations('Journey');
  const [isOpen, setIsOpen] = useState(true);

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
    <div className="rounded-2xl bg-white/80 dark:bg-zinc-900/80 border border-amber-200/60 px-4 py-2.5 shadow-2xs">
      {/* Collapsible Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="flex items-center gap-2 text-left cursor-pointer min-w-0"
        >
          <div className="h-5 w-1 rounded-full bg-gradient-to-b from-amber-500 to-orange-400 shrink-0" />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
            <h2 className="text-sm font-heading font-extrabold text-slate-800 dark:text-zinc-100 leading-none">
              {t('atAGlance', { year })}
            </h2>
            <span className="text-[11px] text-muted-foreground font-medium leading-none">
              • {t('atAGlanceDesc')}
            </span>
            {!isOpen && (
              <span className="ml-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-full">
                {stats[0].value} {t('totalEvents')} · {stats[1].value} {t('participation')}
              </span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label="Toggle At a Glance"
          className="h-7 w-7 rounded-lg border border-amber-200/80 bg-white hover:bg-amber-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <ChevronDown
            className={cn(
              'w-4 h-4 text-amber-700 transition-transform duration-200',
              isOpen && 'rotate-180',
            )}
          />
        </button>
      </div>

      {/* Collapsible KPI Cards */}
      <div
        className={cn(
          'grid transition-all duration-200 ease-in-out',
          isOpen ? 'grid-rows-[1fr] opacity-100 mt-2.5' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <Card
                  key={stat.label}
                  className="border-amber-200/60 bg-white dark:bg-zinc-900 rounded-xl shadow-xs py-1.5 px-3 flex flex-row items-center gap-2.5"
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
      </div>
    </div>
  );
}
