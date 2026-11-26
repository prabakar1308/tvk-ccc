'use client';

import React, { useMemo } from 'react';
import { useLocale } from 'next-intl';
import { EChartsWrapper } from './echarts-wrapper';
import { OrgCompletionData } from '@/services/api/reports';
import * as echarts from 'echarts';

interface OrgCompletionGaugeProps {
  data?: OrgCompletionData;
  isLoading?: boolean;
}

export function OrgCompletionGauge({
  data,
  isLoading = false,
}: OrgCompletionGaugeProps) {
  const locale = useLocale();

  const completionPct = data?.overallPercentage ?? 86;
  const completedCount = data?.completed?.count ?? 298;
  const completedPct = data?.completed?.percentage ?? 86;
  const inProgressCount = data?.inProgress?.count ?? 36;
  const inProgressPct = data?.inProgress?.percentage ?? 10;
  const pendingCount = data?.pending?.count ?? 14;
  const pendingPct = data?.pending?.percentage ?? 4;

  const option: echarts.EChartsOption = useMemo(() => {
    return {
      series: [
        {
          type: 'gauge',
          startAngle: 180,
          endAngle: 0,
          center: ['50%', '75%'],
          radius: '105%',
          min: 0,
          max: 100,
          splitNumber: 5,
          axisLine: {
            lineStyle: {
              width: 14,
              color: [
                [completionPct / 100, '#10b981'],
                [1, '#e2e8f0'],
              ],
            },
          },
          pointer: {
            show: false,
          },
          axisTick: {
            show: false,
          },
          splitLine: {
            show: false,
          },
          axisLabel: {
            show: false,
          },
          title: {
            show: true,
            offsetCenter: [0, '-18%'],
            fontSize: 10,
            fontWeight: 600,
            color: '#64748b',
          },
          detail: {
            fontSize: 22,
            fontWeight: 'bold',
            fontFamily: 'var(--font-heading, sans-serif)',
            offsetCenter: [0, '-40%'],
            valueAnimation: true,
            formatter: '{value}%',
            color: '#0f172a',
          },
          data: [
            {
              value: completionPct,
              name: locale === 'ta' ? 'நிறைவு' : 'Completion',
            },
          ],
        },
      ],
    };
  }, [completionPct, locale]);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 h-full">
      {/* Gauge Visual */}
      <div className="w-full sm:w-[46%] h-[120px] shrink-0 flex items-center justify-center">
        <EChartsWrapper option={option} height={120} loading={isLoading} />
      </div>

      {/* Breakdown Metrics */}
      <div className="w-full sm:w-[54%] space-y-1.5 text-xs">
        <div className="flex items-center justify-between text-foreground gap-1">
          <span className="flex items-center gap-1.5 text-muted-foreground truncate">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="truncate text-[11px] sm:text-xs">{locale === 'ta' ? 'நிறைவுற்றவை' : 'Completed'}</span>
          </span>
          <span className="font-semibold tabular-nums text-[11px] sm:text-xs shrink-0">
            {completedCount} <span className="text-muted-foreground font-normal">({completedPct}%)</span>
          </span>
        </div>

        <div className="flex items-center justify-between text-foreground gap-1">
          <span className="flex items-center gap-1.5 text-muted-foreground truncate">
            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
            <span className="truncate text-[11px] sm:text-xs">{locale === 'ta' ? 'செயல்பாட்டில்' : 'In Progress'}</span>
          </span>
          <span className="font-semibold tabular-nums text-[11px] sm:text-xs shrink-0">
            {inProgressCount} <span className="text-muted-foreground font-normal">({inProgressPct}%)</span>
          </span>
        </div>

        <div className="flex items-center justify-between text-foreground gap-1">
          <span className="flex items-center gap-1.5 text-muted-foreground truncate">
            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
            <span className="truncate text-[11px] sm:text-xs">{locale === 'ta' ? 'நிலுவையில்' : 'Pending'}</span>
          </span>
          <span className="font-semibold tabular-nums text-[11px] sm:text-xs shrink-0">
            {pendingCount} <span className="text-muted-foreground font-normal">({pendingPct}%)</span>
          </span>
        </div>
      </div>
    </div>
  );
}
