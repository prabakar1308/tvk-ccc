'use client';

import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

interface EChartsWrapperProps {
  option: echarts.EChartsOption;
  height?: string | number;
  width?: string | number;
  className?: string;
  loading?: boolean;
}

export function EChartsWrapper({
  option,
  height = '100%',
  width = '100%',
  className = '',
  loading = false,
}: EChartsWrapperProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartInstanceRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (!chartInstanceRef.current) {
      chartInstanceRef.current = echarts.init(containerRef.current);
    }

    const chart = chartInstanceRef.current;

    if (loading) {
      chart.showLoading({
        text: '',
        color: '#8F0A1B',
        textColor: '#8F0A1B',
        maskColor: 'rgba(255, 255, 255, 0.4)',
      });
    } else {
      chart.hideLoading();
      chart.setOption(option, true);
    }

    const resizeObserver = new ResizeObserver(() => {
      chart.resize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, [option, loading]);

  useEffect(() => {
    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.dispose();
        chartInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{ 
        height, 
        width,
        minHeight: typeof height === 'number' ? `${height}px` : undefined,
      }}
      className={`relative ${className}`}
    />
  );
}
