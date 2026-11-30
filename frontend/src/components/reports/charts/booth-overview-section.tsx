'use client';

import React, { useMemo } from 'react';
import { useLocale } from 'next-intl';
import { Card, CardContent } from '@/components/ui/card';
import { EChartsWrapper } from './echarts-wrapper';
import { BoothOverviewData } from '@/services/api/reports';
import { ShieldCheck, Vote, Trophy, Info, Award } from 'lucide-react';
import * as echarts from 'echarts';

interface BoothOverviewSectionProps {
  data?: BoothOverviewData;
  isLoading?: boolean;
  isCollapsed?: boolean;
}

export function BoothOverviewSection({
  data,
  isLoading = false,
  isCollapsed = false,
}: BoothOverviewSectionProps) {
  const locale = useLocale();

  // 1. Coverage Metrics
  const totalBooths = data?.coverage?.totalBooths ?? 278;
  const coveredCount = data?.coverage?.coveredCount ?? 228;
  const coveredPct = data?.coverage?.coveredPercentage ?? 82;
  const partialCount = data?.coverage?.partialCount ?? 33;
  const partialPct = data?.coverage?.partialPercentage ?? 12;
  const unassignedCount = data?.coverage?.unassignedCount ?? 17;
  const unassignedPct = data?.coverage?.unassignedPercentage ?? 6;

  // 2. Election Comparison Metrics
  const electionYear = data?.election?.electionYear ?? '2024';
  const electionName = data?.election?.electionName ?? 'Parliamentary Election';
  const totalVotes = data?.election?.totalVotesPolled ?? 184500;
  const tvkVotes = data?.election?.tvkVotes ?? 70110;
  const tvkPct = data?.election?.tvkPercentage ?? 38;
  const party1Name = data?.election?.topParty1Name ?? 'DMK';
  const party1Votes = data?.election?.topParty1Votes ?? 62730;
  const party1Pct = data?.election?.topParty1Percentage ?? 34;
  const party2Name = data?.election?.topParty2Name ?? 'AIADMK';
  const party2Votes = data?.election?.topParty2Votes ?? 40590;
  const party2Pct = data?.election?.topParty2Percentage ?? 22;
  const isTVKLead = data?.election?.isTVKLead ?? true;
  const margin = data?.election?.margin ?? 7380;

  // Agent Coverage Donut Option
  const coverageOption: echarts.EChartsOption = useMemo(() => {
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
          radius: ['58%', '86%'],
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
                fontSize: 22,
                fontWeight: 'bold',
                fontFamily: 'var(--font-heading, sans-serif)',
                color: '#1e293b',
                lineHeight: 26,
              },
              label: {
                fontSize: 11,
                color: '#64748b',
                fontWeight: 600,
                lineHeight: 14,
              },
            },
          },
          itemStyle: {
            borderRadius: 4,
            borderColor: '#ffffff',
            borderWidth: 2,
          },
          data: [
            {
              value: coveredCount,
              name: locale === 'ta' ? 'அமைக்கப்பட்டவை (முழு)' : 'Covered (Full)',
              itemStyle: { color: '#10b981' },
            },
            {
              value: partialCount,
              name: locale === 'ta' ? 'பகுதி அளவு' : 'Partial Agents',
              itemStyle: { color: '#f59e0b' },
            },
            {
              value: unassignedCount,
              name: locale === 'ta' ? 'அமைக்கப்படாதவை' : 'Unassigned',
              itemStyle: { color: '#94a3b8' },
            },
          ],
        },
      ],
    };
  }, [totalBooths, coveredCount, partialCount, unassignedCount, locale]);

  return (
    <div className={`grid gap-4 ${
      isCollapsed 
        ? 'grid-cols-1 xl:grid-cols-2' 
        : 'grid-cols-1 2xl:grid-cols-2'
    }`}>
      {/* 1. BOOTH AGENT COVERAGE CARD */}
      <Card className="py-0 gap-0 border-border/60 shadow-xs rounded-xl bg-white dark:bg-zinc-900">
        <CardContent className="@container p-4 sm:p-5 flex flex-col justify-between h-full">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-border/40">
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-heading font-bold text-foreground flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className="truncate">{locale === 'ta' ? 'வாக்குச்சாவடி முகவர் பரவல்' : 'Booth Agent Coverage'}</span>
                <Info className="w-4 h-4 text-muted-foreground/70 shrink-0" />
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                {locale === 'ta' ? 'வாக்குச்சாவடி அளவிலான முகவர் நியமன நிலை' : 'Agent presence and verification status'}
              </p>
            </div>
            <div className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-extrabold text-xs sm:text-sm border border-emerald-200/50 shrink-0 whitespace-nowrap">
              {coveredPct}% {locale === 'ta' ? 'நிறைவு' : 'Ready'}
            </div>
          </div>

          <div className="pt-4 flex flex-col @[460px]:flex-row items-center justify-between gap-4 flex-1">
            {/* Donut Visual */}
            <div className="w-full @[460px]:w-[42%] h-[185px] shrink-0 flex items-center justify-center">
              <EChartsWrapper option={coverageOption} height={185} loading={isLoading} />
            </div>

            {/* Breakdown Metrics */}
            <div className="w-full @[460px]:w-[58%] min-w-0 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2 text-foreground p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-100/60">
                <span className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="font-semibold text-sm truncate">{locale === 'ta' ? 'அமைக்கப்பட்டவை' : 'Fully Covered'}</span>
                </span>
                <span className="font-extrabold tabular-nums text-sm sm:text-base text-emerald-700 dark:text-emerald-300 shrink-0 whitespace-nowrap">
                  {coveredCount} <span className="text-xs font-semibold opacity-85">({coveredPct}%)</span>
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-foreground p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-100/60">
                <span className="flex items-center gap-2 text-amber-900 dark:text-amber-300 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                  <span className="font-semibold text-sm truncate">{locale === 'ta' ? 'பகுதி அளவு (1 முகவர்)' : 'Partial (1 Agent)'}</span>
                </span>
                <span className="font-extrabold tabular-nums text-sm sm:text-base text-amber-700 dark:text-amber-300 shrink-0 whitespace-nowrap">
                  {partialCount} <span className="text-xs font-semibold opacity-85">({partialPct}%)</span>
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-foreground p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/50 border border-border/40">
                <span className="flex items-center gap-2 text-slate-700 dark:text-zinc-300 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
                  <span className="font-semibold text-sm truncate">{locale === 'ta' ? 'அமைக்கப்படாதவை' : 'Unassigned'}</span>
                </span>
                <span className="font-extrabold tabular-nums text-sm sm:text-base text-slate-600 dark:text-zinc-400 shrink-0 whitespace-nowrap">
                  {unassignedCount} <span className="text-xs font-semibold opacity-85">({unassignedPct}%)</span>
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. LAST ELECTION RESULTS COMPARISON (TVK VS 2 PARTIES) */}
      <Card className="py-0 gap-0 border-border/60 shadow-xs rounded-xl bg-white dark:bg-zinc-900">
        <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-border/40">
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-heading font-bold text-foreground flex items-center gap-2">
                <Vote className="w-5 h-5 text-primary shrink-0" />
                <span className="truncate">{locale === 'ta' ? 'கடைசி தேர்தல் முடிவுகள் ஒப்பீடு' : 'Last Election Results Comparison'}</span>
                <Info className="w-4 h-4 text-muted-foreground/70 shrink-0" />
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                {locale === 'ta' 
                  ? `தவெக மற்றும் பிற 2 கட்சிகள் வாக்கு வங்கி • ${electionYear}` 
                  : `TVK vs other 2 parties performance • ${electionYear} ${electionName}`}
              </p>
            </div>
            <div className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              isTVKLead
                ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-300/50'
                : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
            }`}>
              {isTVKLead ? <Trophy className="w-4 h-4 text-amber-600 shrink-0" /> : <Award className="w-4 h-4 shrink-0" />}
              <span>{isTVKLead ? (locale === 'ta' ? 'தவெக முன்னிலை' : 'TVK Lead') : (locale === 'ta' ? 'பின்புலம்' : 'Close Contest')}</span>
            </div>
          </div>

          <div className="pt-4 space-y-4 flex-1 flex flex-col justify-between">
            {/* 3 Parties Comparison Bars */}
            <div className="space-y-3">
              {/* 1. TVK */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm font-bold">
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded-full bg-[#8F0A1B] border border-amber-400 shrink-0" />
                    <span className="text-[#8F0A1B] dark:text-red-400 font-extrabold font-heading text-sm sm:text-base">
                      {locale === 'ta' ? 'தவெக (TVK)' : 'TVK'}
                    </span>
                  </div>
                  <div className="tabular-nums">
                    <span className="text-base font-black text-foreground">{tvkVotes.toLocaleString()}</span>{' '}
                    <span className="text-[#8F0A1B] dark:text-red-400 font-extrabold text-sm sm:text-base">({tvkPct}%)</span>
                  </div>
                </div>
                <div className="h-3.5 w-full bg-muted/60 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-[#8F0A1B] to-[#FFC72C] rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, tvkPct)}%` }}
                  />
                </div>
              </div>

              {/* 2. Top Party 1 (e.g. DMK) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm font-semibold text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-red-600 shrink-0" />
                    <span className="text-foreground/90 font-bold text-sm sm:text-base">{party1Name}</span>
                  </div>
                  <div className="tabular-nums">
                    <span className="font-bold text-foreground text-sm sm:text-base">{party1Votes.toLocaleString()}</span>{' '}
                    <span className="text-sm font-semibold">({party1Pct}%)</span>
                  </div>
                </div>
                <div className="h-3 w-full bg-muted/60 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-red-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, party1Pct)}%` }}
                  />
                </div>
              </div>

              {/* 3. Top Party 2 (e.g. AIADMK) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm font-semibold text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-emerald-600 shrink-0" />
                    <span className="text-foreground/90 font-bold text-sm sm:text-base">{party2Name}</span>
                  </div>
                  <div className="tabular-nums">
                    <span className="font-bold text-foreground text-sm sm:text-base">{party2Votes.toLocaleString()}</span>{' '}
                    <span className="text-sm font-semibold">({party2Pct}%)</span>
                  </div>
                </div>
                <div className="h-3 w-full bg-muted/60 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, party2Pct)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Bottom Lead & Margin Footnote */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-muted/40 border border-border/50 text-xs sm:text-sm">
              <span className="text-muted-foreground">
                {locale === 'ta' ? 'பதிவான வாக்குகள்:' : 'Total Votes Polled:'}{' '}
                <b className="text-foreground font-bold">{totalVotes.toLocaleString()}</b>
              </span>
              <span className="font-extrabold text-[#8F0A1B] dark:text-red-400">
                {isTVKLead
                  ? (locale === 'ta' ? `+${margin.toLocaleString()} வாக்குகள் முன்னணி` : `+${margin.toLocaleString()} votes lead`)
                  : (locale === 'ta' ? `-${margin.toLocaleString()} வாக்குகள் வித்தியாசம்` : `-${margin.toLocaleString()} votes difference`)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
