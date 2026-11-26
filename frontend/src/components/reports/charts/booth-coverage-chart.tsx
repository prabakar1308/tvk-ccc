'use client';

import React, { useMemo } from 'react';
import { useLocale } from 'next-intl';
import { EChartsWrapper } from './echarts-wrapper';
import { BoothCoverageData } from '@/services/api/reports';
import * as echarts from 'echarts';

interface BoothCoverageChartProps {
  data?: BoothCoverageData;
  isLoading?: boolean;
}

export function BoothCoverageChart({
  data,
  isLoading = false,
}: BoothCoverageChartProps) {
  const locale = useLocale();

  const totalBooths = data?.totalBooths ?? 1059;
  const coveredCount = data?.covered?.count ?? 920;
  const coveredPct = data?.covered?.percentage ?? 87;
  const partialCount = data?.partial?.count ?? 98;
  const partialPct = data?.partial?.percentage ?? 9;
  const notCoveredCount = data?.notCovered?.count ?? 41;
  const notCoveredPct = data?.notCovered?.percentage ?? 4;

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
      series: [
        {
          name: 'Booth Coverage',
          type: 'pie',
          radius: ['60%', '88%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          label: {
            show: true,
            position: 'center',
            formatter: () => {
              return `{total|${totalBooths.toLocaleString()}}\n{label|${locale === 'ta' ? 'வாக்குச்சாவடிகள்' : 'Booths'}}`;
            },
            rich: {
              total: {
                fontSize: 16,
                fontWeight: 'bold',
                fontFamily: 'var(--font-heading, sans-serif)',
                color: '#1e293b',
                lineHeight: 20,
              },
              label: {
                fontSize: 9,
                color: '#64748b',
                fontWeight: 600,
                lineHeight: 12,
              },
            },
          },
          emphasis: {
            scale: true,
            scaleSize: 4,
          },
          labelLine: {
            show: false,
          },
          itemStyle: {
            borderRadius: 3,
            borderColor: '#ffffff',
            borderWidth: 2,
          },
          data: [
            {
              value: coveredCount,
              name: locale === 'ta' ? 'அமைக்கப்பட்டவை' : 'Covered',
              itemStyle: { color: '#10b981' },
            },
            {
              value: partialCount,
              name: locale === 'ta' ? 'பகுதி அளவு' : 'Partial',
              itemStyle: { color: '#f59e0b' },
            },
            {
              value: notCoveredCount,
              name: locale === 'ta' ? 'அமைக்கப்படாதவை' : 'Not Covered',
              itemStyle: { color: '#94a3b8' },
            },
          ],
        },
      ],
    };
  }, [totalBooths, coveredCount, partialCount, notCoveredCount, locale]);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 h-full">
      {/* Donut Visual */}
      <div className="w-full sm:w-[46%] h-[120px] shrink-0 flex items-center justify-center">
        <EChartsWrapper option={option} height={120} loading={isLoading} />
      </div>

      {/* Breakdown Metrics */}
      <div className="w-full sm:w-[54%] space-y-1.5 text-xs">
        <div className="flex items-center justify-between text-foreground gap-1">
          <span className="flex items-center gap-1.5 text-muted-foreground truncate">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="truncate text-[11px] sm:text-xs">{locale === 'ta' ? 'அமைக்கப்பட்டவை' : 'Covered'}</span>
          </span>
          <span className="font-semibold tabular-nums text-[11px] sm:text-xs shrink-0">
            {coveredCount} <span className="text-muted-foreground font-normal">({coveredPct}%)</span>
          </span>
        </div>

        <div className="flex items-center justify-between text-foreground gap-1">
          <span className="flex items-center gap-1.5 text-muted-foreground truncate">
            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
            <span className="truncate text-[11px] sm:text-xs">{locale === 'ta' ? 'பகுதி அளவு' : 'Partial'}</span>
          </span>
          <span className="font-semibold tabular-nums text-[11px] sm:text-xs shrink-0">
            {partialCount} <span className="text-muted-foreground font-normal">({partialPct}%)</span>
          </span>
        </div>

        <div className="flex items-center justify-between text-foreground gap-1">
          <span className="flex items-center gap-1.5 text-muted-foreground truncate">
            <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
            <span className="truncate text-[11px] sm:text-xs">{locale === 'ta' ? 'அமைக்கப்படாதவை' : 'Not Covered'}</span>
          </span>
          <span className="font-semibold tabular-nums text-[11px] sm:text-xs shrink-0">
            {notCoveredCount} <span className="text-muted-foreground font-normal">({notCoveredPct}%)</span>
          </span>
        </div>
      </div>
    </div>
  );
}
