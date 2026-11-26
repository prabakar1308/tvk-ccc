'use client';

import React, { useMemo } from 'react';
import { useLocale } from 'next-intl';
import { EChartsWrapper } from './echarts-wrapper';
import { UnionStrengthBar } from '@/services/api/reports';
import * as echarts from 'echarts';

interface UnionStrengthChartProps {
  data?: UnionStrengthBar[];
  onViewAllUnions?: () => void;
  isLoading?: boolean;
}

export function UnionStrengthChart({
  data = [],
  onViewAllUnions,
  isLoading = false,
}: UnionStrengthChartProps) {
  const locale = useLocale();

  const formattedData = useMemo(() => {
    if (data.length > 0) return data.slice(0, 5);
    return [
      { unionId: '1', name: 'Thenkizhakku Ondriyam', nameTa: 'தென்கிழக்கு ஒன்றியம்', count: 420 },
      { unionId: '2', name: 'Vadakku Ondriyam', nameTa: 'வடக்கு ஒன்றியம்', count: 350 },
      { unionId: '3', name: 'Merku Ondriyam', nameTa: 'மேற்கு ஒன்றியம்', count: 290 },
      { unionId: '4', name: 'Therkku Ondriyam', nameTa: 'தெற்கு ஒன்றியம்', count: 250 },
      { unionId: '5', name: 'Kizhakku Ondriyam', nameTa: 'கிழக்கு ஒன்றியம்', count: 210 },
    ];
  }, [data]);

  const option: echarts.EChartsOption = useMemo(() => {
    // Reverse for ECharts horizontal bar so highest is at top
    const reversed = [...formattedData].reverse();
    const categories = reversed.map((d) => (locale === 'ta' && d.nameTa ? d.nameTa : d.name));
    const values = reversed.map((d) => d.count);

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: any) => {
          const item = params[0];
          return `<div style="font-size:12px; font-weight:600; padding:2px 4px;">
            ${item.name}: <b>${item.value.toLocaleString()}</b>
          </div>`;
        },
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        borderColor: 'transparent',
        textStyle: { color: '#ffffff' },
      },
      grid: {
        top: '6%',
        left: '2%',
        right: '12%',
        bottom: '4%',
        containLabel: true,
      },
      xAxis: {
        type: 'value',
        show: false,
      },
      yAxis: {
        type: 'category',
        data: categories,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: '#475569',
          fontSize: 11,
          fontWeight: 500,
          formatter: (value: string) => {
            return value.length > 18 ? `${value.slice(0, 18)}...` : value;
          },
        },
      },
      series: [
        {
          name: 'Administrators',
          type: 'bar',
          data: values.map((val, idx) => {
            const isTop = idx === values.length - 1;
            return {
              value: val,
              itemStyle: {
                borderRadius: [0, 4, 4, 0],
                color: isTop
                  ? new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                      { offset: 0, color: '#8F0A1B' },
                      { offset: 1, color: '#700815' },
                    ])
                  : '#f59e0b',
              },
            };
          }),
          barWidth: 14,
          label: {
            show: true,
            position: 'right',
            formatter: '{c}',
            color: '#1e293b',
            fontSize: 11,
            fontWeight: 700,
          },
        },
      ],
    };
  }, [formattedData, locale]);

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="h-[180px] w-full">
        <EChartsWrapper option={option} height={180} loading={isLoading} />
      </div>

      {/* Link to table */}
      <div className="flex justify-end pt-1">
        <button
          onClick={onViewAllUnions}
          className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer transition-colors"
        >
          <span>{locale === 'ta' ? 'அனைத்து ஒன்றியங்களையும் பார்க்க →' : 'View all unions →'}</span>
        </button>
      </div>
    </div>
  );
}
