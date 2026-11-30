 'use client';

import React, { useMemo } from 'react';
import { useLocale } from 'next-intl';
import { EChartsWrapper } from './echarts-wrapper';
import { StrengthComparisonData } from '@/services/api/reports';
import * as echarts from 'echarts';

interface EntityStrengthChartProps {
  data?: StrengthComparisonData;
  onSelectEntity?: (id: string, categoryType: string) => void;
  isLoading?: boolean;
}

export function EntityStrengthChart({
  data,
  onSelectEntity,
  isLoading = false,
}: EntityStrengthChartProps) {
  const locale = useLocale();

  const categoryType = data?.categoryType || 'union';
  const rawItems = data ? data.items : [];

  const items = useMemo(() => {
    return rawItems.slice(0, 8);
  }, [rawItems]);

  const option: echarts.EChartsOption = useMemo(() => {
    // Reverse for ECharts horizontal bar so highest is at the top
    const reversed = [...items].reverse();
    const categories = reversed.map((d) => (locale === 'ta' && d.nameTa ? d.nameTa : d.name));
    const values = reversed.map((d) => d.count);

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: any) => {
          const item = params[0];
          return `<div style="font-size:12px; font-weight:600; padding:2px 4px;">
            ${item.name}: <b>${item.value.toLocaleString()} administrators</b>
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
        bottom: '6%',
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
          color: '#334155',
          fontSize: 12,
          fontWeight: 600,
          formatter: (value: string) => {
            return value.length > 22 ? `${value.slice(0, 22)}...` : value;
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
                      { offset: 1, color: '#b91c1c' },
                    ])
                  : '#f59e0b',
              },
            };
          }),
          barWidth: 16,
          label: {
            show: true,
            position: 'right',
            formatter: '{c}',
            color: '#1e293b',
            fontSize: 12,
            fontWeight: 800,
          },
        },
      ],
    };
  }, [items, locale]);

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="h-[210px] w-full flex items-center justify-center">
        {items.length > 0 ? (
          <EChartsWrapper option={option} height={210} loading={isLoading} />
        ) : (
          <div className="text-center text-xs text-muted-foreground py-8">
            {locale === 'ta' ? 'நிர்வாகிகள் தகவல் இல்லை' : 'No administrator strength data available'}
          </div>
        )}
      </div>

      {/* Clickable pill prompt */}
      {items.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-muted-foreground border-t border-border/40 mt-2">
          <span className="text-muted-foreground font-medium">
            {locale === 'ta' ? 'விரிவான தகவலுக்கு கிளிக் செய்க:' : 'Click child entity to drill down:'}
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {items.slice(0, 4).map((item) => (
              <button
                key={item.id}
                onClick={() => onSelectEntity && onSelectEntity(item.id, categoryType)}
                className="px-2.5 py-1 rounded-lg bg-muted/70 hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer text-xs font-semibold text-foreground truncate max-w-[140px] border border-border/50"
                title={`View ${item.name}`}
              >
                {locale === 'ta' && item.nameTa ? item.nameTa : item.name} →
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
