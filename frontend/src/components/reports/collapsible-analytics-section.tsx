'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { ChevronDown, ChevronRight, Maximize2, Minimize2 } from 'lucide-react';

export interface SummaryBadgeItem {
  label: string;
  className?: string;
}

interface CollapsibleAnalyticsSectionProps {
  title: string;
  titleTa?: string;
  icon?: React.ReactNode;
  summaryBadges?: SummaryBadgeItem[];
  isExpanded: boolean;
  onToggle: () => void;
  onFocusOnly?: () => void;
  onShowAll?: () => void;
  isFocusedOnly?: boolean;
  children: React.ReactNode;
}

/**
 * Collapsible wrapper band for Right Analytics Surface sections with inline summary badges
 * when collapsed and single-click Focus/Show All controls.
 */
export function CollapsibleAnalyticsSection({
  title,
  titleTa,
  icon,
  summaryBadges = [],
  isExpanded,
  onToggle,
  onFocusOnly,
  onShowAll,
  isFocusedOnly = false,
  children,
}: CollapsibleAnalyticsSectionProps) {
  const locale = useLocale();
  const displayTitle = locale === 'ta' && titleTa ? titleTa : title;

  return (
    <section className="space-y-2.5">
      {/* Section Header Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border transition-all duration-200 ${
          isExpanded
            ? 'bg-[#ddd6d6] dark:bg-zinc-800/85 text-[#4a060f] dark:text-zinc-100 border-[#dfc8ca] dark:border-zinc-700 shadow-2xs hover:bg-[#eadbdc] dark:hover:bg-zinc-800'
            : 'bg-[#8f0a1b] text-white border-[#750816] shadow-sm hover:bg-[#7d0817]'
        }`}
      >
        {/* Left: Clickable Title & Toggle Chevron */}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isExpanded}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
        >
          <span
            className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 transition-colors ${
              isExpanded
                ? 'bg-white/75 dark:bg-zinc-700 text-[#8f0a1b] dark:text-zinc-200 group-hover:bg-white'
                : 'bg-white/15 text-white group-hover:bg-white/25'
            }`}
          >
            {isExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </span>

          {icon && (
            <span
              className={`shrink-0 ${
                !isExpanded
                  ? 'w-6 h-6 rounded-md bg-white/95 flex items-center justify-center'
                  : ''
              }`}
            >
              {icon}
            </span>
          )}

          <span
            className={`text-xs sm:text-sm font-heading font-bold uppercase tracking-wide truncate ${
              isExpanded ? 'text-[#4a060f] dark:text-zinc-100' : 'text-white'
            }`}
          >
            {displayTitle}
          </span>
        </button>

        {/* Middle/Right: Compact Summary Pills when Collapsed */}
        {!isExpanded && summaryBadges.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {summaryBadges.map((badge, idx) => (
              <span
                key={idx}
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border tabular-nums ${
                  badge.className ||
                  'bg-white/15 text-white border-white/25'
                }`}
              >
                {badge.label}
              </span>
            ))}
          </div>
        )}

        {/* Right: Quick Focus / Show All Control */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isFocusedOnly && onShowAll ? (
            <button
              type="button"
              onClick={onShowAll}
              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                isExpanded
                  ? 'bg-[#8f0a1b]/15 text-[#8f0a1b] hover:bg-[#8f0a1b]/25'
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
              title={locale === 'ta' ? 'அனைத்து பிரிவுகளையும் காட்டு' : 'Show all sections'}
            >
              <Minimize2 className="w-3 h-3" />
              <span>{locale === 'ta' ? 'அனைத்தும்' : 'Show All'}</span>
            </button>
          ) : (
            onFocusOnly && (
              <button
                type="button"
                onClick={onFocusOnly}
                className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-md transition-colors cursor-pointer ${
                  isExpanded
                    ? 'text-[#6e121e] dark:text-zinc-300 hover:bg-white/75 dark:hover:bg-zinc-700 hover:text-[#8f0a1b]'
                    : 'text-white/90 hover:bg-white/15 hover:text-white'
                }`}
                title={locale === 'ta' ? 'இந்த பிரிவை மட்டும் காட்டு' : 'Focus only this section'}
              >
                <Maximize2 className="w-3 h-3" />
                <span className="hidden sm:inline">
                  {locale === 'ta' ? 'தனித்து' : 'Focus'}
                </span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Section Body */}
      {isExpanded && <div className="animate-in fade-in duration-150">{children}</div>}
    </section>
  );
}
