'use client';

import React, { useMemo } from 'react';
import { useLocale } from 'next-intl';
import { EChartsWrapper } from './echarts-wrapper';
import { AdminOverviewData } from '@/services/api/reports';
import * as echarts from 'echarts';

interface AdminOverviewChartProps {
  data?: AdminOverviewData;
  isLoading?: boolean;
}

export function AdminOverviewChart({
  data,
  isLoading = false,
}: AdminOverviewChartProps) {
  const locale = useLocale();

  const totalAdministrators = data ? data.totalAdministrators : 0;
  const generalCount = data ? data.generalCount : 0;
  const generalPercentage = data ? data.generalPercentage : 0;
  const wingsCount = data ? data.wingsCount : 0;
  const wingsPercentage = data ? data.wingsPercentage : 0;
  const wingsBreakdown = data?.wingsBreakdown ?? [];

  const option: echarts.EChartsOption = useMemo(() => {
    return {
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          return `<div style="font-size:12px; font-weight:600; padding:2px 4px;">
            <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${params.color};margin-right:6px;"></span>
            ${params.name}: <b>${params.value.toLocaleString()}</b> (${params.percent}%)
          </div>`;
        },
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        borderColor: 'transparent',
        textStyle: { color: '#ffffff' },
      },
      legend: {
        show: false,
      },
      series: [
        {
          name: 'Administration Split',
          type: 'pie',
          radius: ['60%', '88%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          label: {
            show: true,
            position: 'center',
            formatter: () => {
              return `{total|${(totalAdministrators).toLocaleString()}}\n{label|${locale === 'ta' ? 'நிர்வாகிகள்' : 'Administrators'}}`;
            },
            rich: {
              total: {
                fontSize: 22,
                fontWeight: 'bold',
                fontFamily: 'var(--font-heading, sans-serif)',
                color: '#1e293b',
                lineHeight: 28,
              },
              label: {
                fontSize: 11,
                color: '#64748b',
                fontWeight: 600,
                textTransform: 'uppercase',
                lineHeight: 16,
              },
            },
          },
          emphasis: {
            scale: true,
            scaleSize: 5,
          },
          labelLine: {
            show: false,
          },
          itemStyle: {
            borderRadius: 4,
            borderColor: '#ffffff',
            borderWidth: 2,
          },
          data: [
            {
              value: generalCount,
              name: locale === 'ta' ? 'பொது நிர்வாகிகள்' : 'General Administration',
              itemStyle: { color: '#8F0A1B' },
            },
            {
              value: wingsCount,
              name: locale === 'ta' ? 'அணி நிர்வாகிகள்' : 'Wings Administration',
              itemStyle: { color: '#FFC72C' },
            },
          ],
        },
      ],
    };
  }, [totalAdministrators, generalCount, wingsCount, locale]);

  return (
    <div className="@container h-full">
      <div className="flex flex-col @[520px]:flex-row items-center justify-between gap-4 @[520px]:gap-5 h-full">
        {/* Donut Chart Container */}
        <div className="w-full @[520px]:w-[42%] h-[200px] shrink-0 flex items-center justify-center">
          <EChartsWrapper option={option} height={200} loading={isLoading} />
        </div>

        {/* Styled Side Legend */}
        <div className="w-full @[520px]:w-[58%] min-w-0 space-y-2.5 text-sm">
          {/* General Admin Card */}
          <div className="p-3 rounded-xl bg-red-50/80 dark:bg-red-950/30 border border-red-100 dark:border-red-900/40">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-3 h-3 rounded-full bg-[#8F0A1B] shrink-0" />
                <span className="font-bold text-[#8F0A1B] dark:text-red-300 text-sm truncate">
                  {locale === 'ta' ? 'பொது நிர்வாகிகள்' : 'General Administration'}
                </span>
              </div>
              <div className="font-extrabold text-[#8F0A1B] dark:text-red-300 tabular-nums text-sm shrink-0 whitespace-nowrap">
                {generalCount.toLocaleString()}{' '}
                <span className="text-xs font-semibold opacity-85">({generalPercentage}%)</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-1 ml-5">
              {locale === 'ta'
                ? 'செயலாளர், இணைச் செயலாளர், பொருளாளர், துணைச் செயலாளர், செயற்குழு'
                : 'Secretary, Joint Secretary, Treasurer, Deputy Secretary, EC Members'}
            </p>
          </div>

          {/* Wings Admin Card Header */}
          <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-3 h-3 rounded-full bg-[#FFC72C] shrink-0" />
                <span className="font-bold text-amber-900 dark:text-amber-300 text-sm truncate">
                  {locale === 'ta'
                    ? `அணி நிர்வாகிகள் (${wingsBreakdown.length} அணிகள்)`
                    : `Wings Administration (${wingsBreakdown.length} Wings)`}
                </span>
              </div>
              <div className="font-extrabold text-amber-900 dark:text-amber-300 tabular-nums text-sm shrink-0 whitespace-nowrap">
                {wingsCount.toLocaleString()}{' '}
                <span className="text-xs font-semibold opacity-85">({wingsPercentage}%)</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-1 ml-5">
              {locale === 'ta'
                ? 'ஒருங்கிணைப்பாளர், இணை ஒருங்கிணைப்பாளர்கள்'
                : 'Coordinator, Co-Coordinators'}
            </p>

            {/* Sub-grid of active wings */}
            <div className="grid grid-cols-1 @[320px]:grid-cols-2 gap-x-3 gap-y-1.5 mt-2 pt-2 border-t border-amber-200/60 dark:border-amber-900/40 text-xs max-h-[120px] overflow-y-auto pr-1 main-scrollbar">
              {wingsBreakdown.length > 0 ? (
                wingsBreakdown.map((w) => (
                  <div key={w.id} className="flex items-center justify-between gap-1.5 text-foreground/90 hover:bg-amber-100/40 dark:hover:bg-amber-900/20 px-1.5 py-0.5 rounded transition-colors">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: w.color || '#FFC72C' }}
                      />
                      <span className="truncate text-xs font-medium" title={locale === 'ta' && w.nameTa ? w.nameTa : w.name}>
                        {locale === 'ta' && w.nameTa ? w.nameTa : w.name}
                      </span>
                    </div>
                    <span className="font-bold tabular-nums text-xs shrink-0 text-amber-950 dark:text-amber-200">
                      {w.count}
                    </span>
                  </div>
                ))
              ) : (
                <div className="col-span-2 text-xs text-muted-foreground text-center py-1">
                  {locale === 'ta' ? 'அணி நிர்வாகிகள் இல்லை' : 'No wing cadres assigned'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
