'use client';

import React, { useMemo } from 'react';
import { useLocale } from 'next-intl';
import { EChartsWrapper } from './echarts-wrapper';
import { WingDistributionSlice } from '@/services/api/reports';
import * as echarts from 'echarts';

interface WingDistributionChartProps {
  data?: WingDistributionSlice[];
  totalAdministrators?: number;
  isLoading?: boolean;
}

export function WingDistributionChart({
  data = [],
  totalAdministrators = 2450,
  isLoading = false,
}: WingDistributionChartProps) {
  const locale = useLocale();

  const formattedData = useMemo(() => {
    if (data.length > 0) return data;
    return [
      { id: '1', name: 'Youth Wing', nameTa: 'இளைஞர் அணி', count: 686, percentage: 28, color: '#8F0A1B' },
      { id: '2', name: "Women's Wing", nameTa: 'மகளிர் அணி', count: 539, percentage: 22, color: '#FFC72C' },
      { id: '3', name: 'Students Wing', nameTa: 'மாணவர் அணி', count: 294, percentage: 12, color: '#6366F1' },
      { id: '4', name: 'IT Wing', nameTa: 'தகவல் தொழில்நுட்ப அணி', count: 245, percentage: 10, color: '#06B6D4' },
      { id: '5', name: 'Farmers Wing', nameTa: 'விவசாய அணி', count: 196, percentage: 8, color: '#10B981' },
      { id: '6', name: 'Other Wings', nameTa: 'மற்ற அணிகள்', count: 490, percentage: 20, color: '#9CA3AF' },
    ];
  }, [data]);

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
        show: false, // We render the custom side legend matching the visual reference exactly
      },
      series: [
        {
          name: 'Wing Distribution',
          type: 'pie',
          radius: ['60%', '88%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          label: {
            show: true,
            position: 'center',
            formatter: () => {
              return `{total|${(totalAdministrators || 2450).toLocaleString()}}\n{label|${locale === 'ta' ? 'நிர்வாகிகள்' : 'Administrators'}}`;
            },
            rich: {
              total: {
                fontSize: 20,
                fontWeight: 'bold',
                fontFamily: 'var(--font-heading, sans-serif)',
                color: '#1e293b',
                lineHeight: 26,
              },
              label: {
                fontSize: 10,
                color: '#64748b',
                fontWeight: 600,
                textTransform: 'uppercase',
                lineHeight: 14,
              },
            },
          },
          emphasis: {
            scale: true,
            scaleSize: 6,
            label: {
              show: true,
            },
          },
          labelLine: {
            show: false,
          },
          itemStyle: {
            borderRadius: 4,
            borderColor: '#ffffff',
            borderWidth: 2,
          },
          data: formattedData.map((d) => ({
            name: locale === 'ta' && d.nameTa ? d.nameTa : d.name,
            value: d.count,
            itemStyle: { color: d.color },
          })),
        },
      ],
    };
  }, [formattedData, totalAdministrators, locale]);

  return (
    <div className="flex flex-col sm:flex-row xl:flex-row items-center justify-between gap-3 sm:gap-4 h-full">
      {/* Donut Chart Container */}
      <div className="w-full sm:w-[48%] h-[180px] shrink-0">
        <EChartsWrapper option={option} height={180} loading={isLoading} />
      </div>

      {/* Styled Side Legend */}
      <div className="w-full sm:w-[52%] grid grid-cols-2 sm:grid-cols-1 gap-x-3 gap-y-1.5 sm:space-y-1.5 text-xs">
        {formattedData.map((w) => (
          <div key={w.id} className="flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: w.color }} />
              <span className="truncate text-foreground font-medium text-[11px] sm:text-xs">
                {locale === 'ta' && w.nameTa ? w.nameTa : w.name}
              </span>
            </div>
            <div className="font-semibold text-muted-foreground shrink-0 text-[10px] sm:text-[11px] tabular-nums">
              <span>{w.percentage}%</span>{' '}
              <span className="text-muted-foreground/60 font-normal">({w.count.toLocaleString()})</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
