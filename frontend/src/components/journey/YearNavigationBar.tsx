'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Calendar,
  Users,
  MapPin,
  Image as ImageIcon,
} from 'lucide-react';
import { JourneyYearSummary } from '@/services/api/journey';
import { cn } from '@/lib/utils';

interface YearNavigationBarProps {
  years: JourneyYearSummary[];
  selectedYear: number;
  summary?: JourneyYearSummary;
  onSelectYear: (year: number) => void;
}

export function YearNavigationBar({
  years,
  selectedYear,
  summary,
  onSelectYear,
}: YearNavigationBarProps) {
  const t = useTranslations('Journey');
  const [isSectionOpen, setIsSectionOpen] = useState(true);

  const currentIndex = years.findIndex((y) => y.year === selectedYear);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < years.length - 1;

  const activeSummary = summary ?? years[currentIndex];

  const stats = [
    {
      label: t('totalEvents'),
      value: activeSummary?.eventCount ?? 0,
      icon: Calendar,
      iconClass: 'text-amber-600 bg-amber-50',
    },
    {
      label: t('participation'),
      value: (activeSummary?.participation ?? 0).toLocaleString(),
      icon: Users,
      iconClass: 'text-orange-600 bg-orange-50',
    },
    {
      label: t('locationsCovered'),
      value: activeSummary?.locationsCovered ?? 0,
      icon: MapPin,
      iconClass: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: t('photosArchived'),
      value: activeSummary?.photosArchived ?? 0,
      icon: ImageIcon,
      iconClass: 'text-sky-600 bg-sky-50',
    },
  ];

  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#FFFDF7] via-[#FFF6DC] to-[#FFFDF7] dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-900 text-slate-800 dark:text-zinc-100 px-3.5 py-2 md:px-5 shadow-xs border border-amber-200/80 dark:border-zinc-800">
      {/* Compact Header Row */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsSectionOpen((prev) => !prev)}
          aria-expanded={isSectionOpen}
          className="flex items-center gap-2 text-left cursor-pointer min-w-0"
        >
          <div className="h-4 w-1 rounded-full bg-gradient-to-b from-amber-500 to-orange-400 shrink-0" />
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400 truncate">
            {t('exploreTitle')}
          </span>
          <span className="hidden sm:inline text-[11px] font-medium text-slate-500">
            • {t('atAGlance', { year: selectedYear })}
          </span>
          {!isSectionOpen && (
            <span className="ml-1 inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold border border-amber-200">
              {selectedYear} · {stats[0].value} {t('totalEvents')} · {stats[1].value}{' '}
              {t('participation')}
            </span>
          )}
        </button>

        <div className="flex items-center gap-2.5 shrink-0">
          <p className="hidden xl:block text-[11px] font-semibold text-amber-800/90 dark:text-amber-400 italic border-r border-amber-200/80 pr-3">
            “ {t('quoteLine1')}
          </p>
          <button
            type="button"
            onClick={() => setIsSectionOpen((prev) => !prev)}
            aria-expanded={isSectionOpen}
            aria-label="Toggle Explore Our Journey"
            className="h-6 w-6 rounded-md border border-amber-200 bg-white/80 hover:bg-amber-50 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronDown
              className={cn(
                'w-3.5 h-3.5 text-amber-700 transition-transform duration-200',
                isSectionOpen && 'rotate-180',
              )}
            />
          </button>
        </div>
      </div>

      {/* Single-Row Side-by-Side Body (Selected Year Stepper Left + Stats Right) */}
      <div
        className={cn(
          'grid transition-all duration-200 ease-in-out',
          isSectionOpen
            ? 'grid-rows-[1fr] opacity-100 mt-2 pt-2 border-t border-amber-200/60'
            : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center">
            {/* Left: Selected Year Stepper */}
            <div className="lg:col-span-3 flex items-center justify-center lg:justify-start gap-2">
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => hasPrev && onSelectYear(years[currentIndex - 1].year)}
                aria-label="Previous year"
                className="h-9 w-8 rounded-lg border border-amber-200 bg-white hover:bg-amber-50 disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
              >
                <ChevronLeft className="w-4 h-4 text-amber-700" />
              </button>

              <div className="min-w-[120px] px-4 py-1 rounded-lg bg-gradient-to-b from-[#FFD84D] to-[#F5B700] text-[#3B2300] border border-amber-400 shadow-2xs text-center">
                <div className="text-base font-heading font-extrabold leading-tight tabular-nums">
                  {selectedYear}
                </div>
                <div className="text-[10px] font-semibold leading-tight text-[#3B2300]/85">
                  {activeSummary?.isUpcoming && activeSummary.eventCount === 0
                    ? t('upcoming')
                    : t('eventsCount', { count: activeSummary?.eventCount ?? 0 })}
                </div>
              </div>

              <button
                type="button"
                disabled={!hasNext}
                onClick={() => hasNext && onSelectYear(years[currentIndex + 1].year)}
                aria-label="Next year"
                className="h-9 w-8 rounded-lg border border-amber-200 bg-white hover:bg-amber-50 disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
              >
                <ChevronRight className="w-4 h-4 text-amber-700" />
              </button>
            </div>

            {/* Right: 4 Compact Inline KPI Chips */}
            <div className="lg:col-span-9 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="rounded-lg border border-amber-200/70 bg-white/95 dark:bg-zinc-900 px-3 py-1.5 flex items-center gap-2.5 shadow-2xs"
                  >
                    <div className={`p-1.5 rounded-md shrink-0 ${stat.iconClass}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm sm:text-base font-heading font-extrabold text-slate-800 dark:text-zinc-100 leading-none tabular-nums">
                        {stat.value}
                      </div>
                      <div className="text-[10px] font-semibold text-muted-foreground mt-0.5 truncate leading-none">
                        {stat.label}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
