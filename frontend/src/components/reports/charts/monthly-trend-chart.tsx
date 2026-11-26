'use client';

import React, { useMemo } from 'react';
import { EChartsWrapper } from './echarts-wrapper';
import { MonthlyTrendData } from '@/services/api/reports';
import * as echarts from 'echarts';

interface MonthlyTrendChartProps {
  data?: MonthlyTrendData[];
  isLoading?: boolean;
}

export function MonthlyTrendChart({
  data = [],
  isLoading = false,
}: MonthlyTrendChartProps) {
  const formattedData = useMemo(() => {
    if (data.length > 0) return data;
    return [
      { month: 'Jun', year: 2026, activities: 180 },
      { month: 'Jul', year: 2026, activities: 220 },
      { month: 'Aug', year: 2026, activities: 265 },
      { month: 'Sep', year: 2026, activities: 338 },
      { month: 'Oct', year: 2026, activities: 450 },
    ];
  }, [data]);

  const option: echarts.EChartsOption = useMemo(() => {
    const months = formattedData.map((d) => d.month);
    const values = formattedData.map((d) => d.activities);
    const lastIdx = values.length - 1;

    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          const item = params[0];
          return `<div style="font-size:12px; font-weight:600; padding:2px 4px;">
            ${item.name}: <b>${item.value.toLocaleString()} activities</b>
          </div>`;
        },
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        borderColor: 'transparent',
        textStyle: { color: '#ffffff' },
      },
      grid: {
        top: '18%',
        left: '2%',
        right: '4%',
        bottom: '8%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: months,
        boundaryGap: false,
        axisLine: { lineStyle: { color: '#e2e8f0' } },
        axisTick: { show: false },
        axisLabel: { color: '#64748b', fontSize: 10, fontWeight: 500 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: '#f1f5f9' } },
        axisLabel: { color: '#94a3b8', fontSize: 10 },
      },
      series: [
        {
          name: 'Activities',
          type: 'line',
          smooth: true,
          showSymbol: true,
          symbolSize: 6,
          itemStyle: {
            color: '#8F0A1B',
            borderColor: '#ffffff',
            borderWidth: 2,
          },
          lineStyle: {
            width: 2.5,
            color: '#8F0A1B',
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(143, 10, 27, 0.35)' },
              { offset: 1, color: 'rgba(143, 10, 27, 0.02)' },
            ]),
          },
          markPoint: {
            data: [
              {
                type: 'max',
                name: 'Peak',
                symbol: 'roundRect',
                symbolSize: [36, 18],
                symbolOffset: [0, -12],
                itemStyle: { color: '#8F0A1B' },
                label: {
                  color: '#ffffff',
                  fontSize: 10,
                  fontWeight: 'bold',
                  formatter: '{c}',
                },
              },
            ],
          },
          data: values,
        },
      ],
    };
  }, [formattedData]);

  return (
    <div className="w-full h-[125px]">
      <EChartsWrapper option={option} height={125} loading={isLoading} />
    </div>
  );
}
