'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { JourneyYearSummary } from '@/services/api/journey';
import { cn } from '@/lib/utils';

interface YearNavigationBarProps {
  years: JourneyYearSummary[];
  selectedYear: number;
  onSelectYear: (year: number) => void;
}

export function YearNavigationBar({
  years,
  selectedYear,
  onSelectYear,
}: YearNavigationBarProps) {
  const t = useTranslations('Journey');
  const [isExpanded, setIsExpanded] = useState(false);

  const currentIndex = years.findIndex((y) => y.year === selectedYear);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < years.length - 1;

  const visibleYears = isExpanded ? years : years.slice(0, 4);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#FFFDF7] via-[#FFF6DC] to-[#FFFDF7] dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-900 text-slate-800 dark:text-zinc-100 px-4 py-2.5 md:px-6 shadow-sm border border-amber-200/80 dark:border-zinc-800">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
        {/* Left Label */}
        <div className="shrink-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-amber-700 dark:text-amber-400">
            {t('exploreTitle')}
          </p>
          <p className="text-xs font-semibold text-slate-600 dark:text-zinc-400">
            {t('exploreSubtitle')}
          </p>
        </div>

        {/* Center: Year Cards with Accordion Arrows */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 min-w-0 max-w-full">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => hasPrev && onSelectYear(years[currentIndex - 1].year)}
            aria-label="Previous year"
            className="h-9 w-7 rounded-lg border border-amber-200 bg-white hover:bg-amber-50 disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
          >
            <ChevronLeft className="w-4 h-4 text-amber-700" />
          </button>

          <div className="flex flex-wrap items-center justify-center gap-1.5 min-w-0">
            {visibleYears.map((item) => {
              const isActive = item.year === selectedYear;
              return (
                <button
                  key={item.year}
                  type="button"
                  onClick={() => onSelectYear(item.year)}
                  className={cn(
                    'min-w-[78px] sm:min-w-[94px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-center transition-all duration-200 cursor-pointer',
                    isActive
                      ? 'bg-gradient-to-b from-[#FFD84D] to-[#F5B700] text-[#3B2300] border-amber-400 shadow-sm'
                      : 'bg-white/90 hover:bg-amber-50/90 text-slate-700 border-amber-200/80 hover:border-amber-300',
                  )}
                >
                  <div className="text-base font-heading font-extrabold leading-tight tabular-nums">
                    {item.year}
                  </div>
                  <div
                    className={cn(
                      'text-[10px] font-semibold mt-0.5',
                      isActive ? 'text-[#3B2300]/85' : 'text-slate-500',
                    )}
                  >
                    {item.isUpcoming && item.eventCount === 0
                      ? t('upcoming')
                      : t('eventsCount', { count: item.eventCount })}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!hasNext}
            onClick={() => hasNext && onSelectYear(years[currentIndex + 1].year)}
            aria-label="Next year"
            className="h-9 w-7 rounded-lg border border-amber-200 bg-white hover:bg-amber-50 disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
          >
            <ChevronRight className="w-4 h-4 text-amber-700" />
          </button>

          {years.length > 4 && (
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-expanded={isExpanded}
              className="h-9 px-2 rounded-lg border border-amber-200 bg-white hover:bg-amber-50 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
            >
              <ChevronDown
                className={cn(
                  'w-4 h-4 text-amber-700 transition-transform duration-200',
                  isExpanded && 'rotate-180',
                )}
              />
            </button>
          )}
        </div>

        {/* Right Motivational Quote */}
        <div className="hidden xl:block text-right shrink-0 border-l border-amber-200/80 pl-5">
          <p className="text-xs font-bold text-amber-800 dark:text-amber-400 italic">
            “ {t('quoteLine1')}
          </p>
          <p className="text-[11px] text-slate-600 dark:text-zinc-400">{t('quoteLine2')}</p>
        </div>
      </div>
    </div>
  );
}
