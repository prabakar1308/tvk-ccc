'use client';

import React, { useMemo, useState } from 'react';
import { useLocale } from 'next-intl';
import { Card, CardContent } from '@/components/ui/card';
import { EChartsWrapper } from './echarts-wrapper';
import { BoothOverviewData } from '@/services/api/reports';
import { ShieldCheck, Vote, Trophy, Info, Award, MapPin, Users, GitBranch, Crown, Percent, Hash } from 'lucide-react';
import * as echarts from 'echarts';

interface BoothOverviewSectionProps {
  data?: BoothOverviewData;
  level?: 'district' | 'block' | 'union' | 'panchayat' | 'village';
  isLoading?: boolean;
  isCollapsed?: boolean;
}

export function BoothOverviewSection({
  data,
  level,
  isLoading = false,
  isCollapsed = false,
}: BoothOverviewSectionProps) {
  const locale = useLocale();
  const [toppersSortBy, setToppersSortBy] = useState<'percentage' | 'votes'>('percentage');
  const topBooths =
    toppersSortBy === 'percentage'
      ? data?.topBoothsByPercentage ?? data?.topBooths ?? []
      : data?.topBoothsByVotes ?? data?.topBooths ?? [];
  const villageBooths = data?.villageBooths ?? [];
  const showTopBooths = level !== 'village';
  const showVillageBooths = level === 'village';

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
    <div className="space-y-4">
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

      {/* 3. TOP 5 BOOTHS BY TVK VOTE COUNT (District, Block, Union, Panchayat only) */}
      {showTopBooths && (
        <Card className="py-0 gap-0 border-border/60 shadow-xs rounded-xl bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-[#8F0A1B] via-[#FFC72C] to-amber-500" />
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-border/40">
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-heading font-bold text-foreground flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/40 flex items-center justify-center shrink-0">
                    <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </span>
                  <span className="truncate">
                    {toppersSortBy === 'percentage'
                      ? locale === 'ta'
                        ? 'தவெக வாக்கு சதவீதம் அடிப்படையில் முன்னணி வாக்குச்சாவடிகள்'
                        : 'Top Booths by TVK Vote %'
                      : locale === 'ta'
                      ? 'தவெக வாக்குகள் அடிப்படையில் முன்னணி வாக்குச்சாவடிகள்'
                      : 'Top Booths by TVK Vote Count'}
                  </span>
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 ml-10">
                  {toppersSortBy === 'percentage'
                    ? locale === 'ta'
                      ? `${electionYear} • தவெக வாக்கு சதவீதம் (%) அடிப்படையில் முதல் ${topBooths.length || 5} வாக்குச்சாவடிகள்`
                      : `${electionYear} ${electionName} • Ranked by TVK vote share (%)`
                    : locale === 'ta'
                    ? `${electionYear} • தவெக வாக்கு எண்ணிக்கை அடிப்படையில் முதல் ${topBooths.length || 5} வாக்குச்சாவடிகள்`
                    : `${electionYear} ${electionName} • Ranked by TVK vote count`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div
                  role="group"
                  aria-label="Sort top booths by"
                  className="inline-flex items-center p-0.5 rounded-lg bg-muted/70 border border-border/60 text-xs font-semibold"
                >
                  <button
                    type="button"
                    onClick={() => setToppersSortBy('percentage')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                      toppersSortBy === 'percentage'
                        ? 'bg-[#8F0A1B] text-white shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Percent className="w-3 h-3" />
                    <span>{locale === 'ta' ? 'வாக்கு %' : 'Vote %'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setToppersSortBy('votes')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                      toppersSortBy === 'votes'
                        ? 'bg-[#8F0A1B] text-white shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Hash className="w-3 h-3" />
                    <span>{locale === 'ta' ? 'வாக்கு எண்ணிக்கை' : 'Vote Count'}</span>
                  </button>
                </div>

                {!isLoading && (
                  <div className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-50 to-red-50 dark:from-amber-950/40 dark:to-red-950/40 text-[#8F0A1B] dark:text-amber-300 font-bold text-xs border border-amber-200/80 dark:border-amber-800/50 whitespace-nowrap">
                    {locale === 'ta'
                      ? `${topBooths.length} வாக்குச்சாவடி${topBooths.length === 1 ? '' : 'கள்'}`
                      : `Top ${topBooths.length} ${topBooths.length === 1 ? 'Booth' : 'Booths'}`}
                  </div>
                )}
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-24 rounded-xl bg-muted/50 animate-pulse border border-border/40"
                  />
                ))}
              </div>
            ) : topBooths.length === 0 ? (
              <div className="py-8 text-center text-xs sm:text-sm text-muted-foreground bg-muted/20 rounded-xl border border-dashed border-border/60">
                {locale === 'ta'
                  ? 'இந்தப் பகுதியில் வாக்குச்சாவடி தேர்தல் முடிவுகள் இன்னும் பதிவு செய்யப்படவில்லை.'
                  : 'No booth-level election results recorded for this scope yet.'}
              </div>
            ) : (
              <div className="space-y-3">
                {topBooths.map((booth, index) => {
                  const rank = index + 1;
                  const cardTheme =
                    rank === 1
                      ? 'border-amber-300/90 dark:border-amber-700/60 bg-gradient-to-br from-amber-50/70 via-white to-red-50/40 dark:from-amber-950/25 dark:via-zinc-900 dark:to-red-950/20 shadow-xs'
                      : rank === 2
                      ? 'border-slate-300/80 dark:border-zinc-700 bg-gradient-to-br from-slate-50/70 via-white to-white dark:from-zinc-800/40 dark:via-zinc-900 dark:to-zinc-900'
                      : rank === 3
                      ? 'border-orange-200/90 dark:border-orange-800/50 bg-gradient-to-br from-orange-50/50 via-white to-white dark:from-orange-950/20 dark:via-zinc-900 dark:to-zinc-900'
                      : 'border-border/70 bg-white dark:bg-zinc-900/90';

                  const rankBadgeClass =
                    rank === 1
                      ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-xs ring-2 ring-amber-200 dark:ring-amber-900/60'
                      : rank === 2
                      ? 'bg-gradient-to-br from-slate-400 to-slate-600 text-white shadow-2xs'
                      : rank === 3
                      ? 'bg-gradient-to-br from-orange-400 to-amber-700 text-white shadow-2xs'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-border';

                  const displayBoothName =
                    locale === 'ta' && booth.nameTa ? booth.nameTa : booth.name;
                  const displayUnion =
                    locale === 'ta' && booth.unionNameTa
                      ? booth.unionNameTa
                      : booth.unionName;
                  const displayPanchayat =
                    locale === 'ta' && booth.panchayatNameTa
                      ? booth.panchayatNameTa
                      : booth.panchayatName;
                  const displayVillages =
                    locale === 'ta' && booth.villageNamesTa.length > 0
                      ? booth.villageNamesTa
                      : booth.villageNames;

                  const locationParts = [
                    displayUnion,
                    displayPanchayat,
                    displayVillages.length > 0 ? displayVillages.join(', ') : null,
                  ].filter(Boolean);

                  const polledBase =
                    booth.totalVotesPolled > 0
                      ? booth.totalVotesPolled
                      : Math.max(
                          1,
                          booth.tvkVotes + booth.topParty1Votes + booth.topParty2Votes,
                        );
                  const tvkBarPct = Math.min(100, (booth.tvkVotes / polledBase) * 100);
                  const p1BarPct = Math.min(
                    Math.max(0, 100 - tvkBarPct),
                    (booth.topParty1Votes / polledBase) * 100,
                  );
                  const p2BarPct = Math.min(
                    Math.max(0, 100 - tvkBarPct - p1BarPct),
                    (booth.topParty2Votes / polledBase) * 100,
                  );

                  return (
                    <div
                      key={booth.id}
                      className={`group p-3.5 sm:p-4 rounded-xl border transition-all duration-200 hover:shadow-md hover:border-[#8F0A1B]/40 ${cardTheme}`}
                    >
                      {/* Top Row: Identity + TVK Score Highlight */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div
                            className={`w-9 h-9 rounded-xl font-heading font-extrabold text-xs flex items-center justify-center shrink-0 tabular-nums ${rankBadgeClass}`}
                          >
                            {rank === 1 ? (
                              <Crown className="w-4 h-4" />
                            ) : (
                              `#${rank}`
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-[#8F0A1B] text-white font-mono font-bold text-xs tracking-wide shadow-2xs shrink-0">
                                #{booth.boothNo}
                              </span>
                              <h4 className="font-bold text-sm sm:text-base text-foreground truncate">
                                {displayBoothName}
                              </h4>
                              {booth.area && (
                                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-muted/70 text-muted-foreground border border-border/50">
                                  {booth.area}
                                </span>
                              )}
                            </div>

                            {locationParts.length > 0 && (
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1 min-w-0">
                                <MapPin className="w-3.5 h-3.5 text-[#8F0A1B]/70 shrink-0" />
                                <span className="truncate">{locationParts.join(' • ')}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right: TVK Votes Callout + Margin Pill */}
                        <div className="flex items-center justify-between sm:justify-end gap-3 pl-12 sm:pl-0 shrink-0">
                          <div className="px-3 py-1.5 rounded-xl bg-red-50/90 dark:bg-red-950/40 border border-red-200/70 dark:border-red-900/50 text-right">
                            {toppersSortBy === 'percentage' ? (
                              <>
                                <div className="flex items-baseline justify-end gap-1.5 tabular-nums">
                                  <span className="text-lg sm:text-xl font-heading font-black text-[#8F0A1B] dark:text-red-300 leading-none">
                                    {booth.tvkPercentage}%
                                  </span>
                                  <span className="text-xs font-extrabold text-amber-800 dark:text-amber-300 bg-amber-100/90 dark:bg-amber-950/60 px-1.5 py-0.5 rounded">
                                    {booth.tvkVotes.toLocaleString()}
                                  </span>
                                </div>
                                <div className="text-[10px] uppercase tracking-wider font-bold text-[#8F0A1B]/75 dark:text-red-300/80 mt-0.5">
                                  {locale === 'ta' ? 'தவெக வாக்கு %' : 'TVK Vote Share'}
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="flex items-baseline justify-end gap-1.5 tabular-nums">
                                  <span className="text-lg sm:text-xl font-heading font-black text-[#8F0A1B] dark:text-red-300 leading-none">
                                    {booth.tvkVotes.toLocaleString()}
                                  </span>
                                  <span className="text-xs font-extrabold text-amber-800 dark:text-amber-300 bg-amber-100/90 dark:bg-amber-950/60 px-1.5 py-0.5 rounded">
                                    {booth.tvkPercentage}%
                                  </span>
                                </div>
                                <div className="text-[10px] uppercase tracking-wider font-bold text-[#8F0A1B]/75 dark:text-red-300/80 mt-0.5">
                                  {locale === 'ta' ? 'தவெக வாக்குகள்' : 'TVK Votes'}
                                </div>
                              </>
                            )}
                          </div>

                          <span
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold tabular-nums whitespace-nowrap border ${
                              booth.isTVKLead
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50'
                                : 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/50'
                            }`}
                          >
                            {booth.isTVKLead
                              ? `${locale === 'ta' ? 'முன்னணி' : 'Lead'} +${booth.margin.toLocaleString()}`
                              : `${booth.winnerPartyName} +${booth.margin.toLocaleString()}`}
                          </span>
                        </div>
                      </div>

                      {/* Middle: Vote Share Proportional Bar */}
                      <div className="mt-3 pt-2.5 border-t border-border/40 space-y-2">
                        <div className="h-2 w-full rounded-full bg-muted/60 overflow-hidden flex gap-0.5">
                          <div
                            className="h-full bg-gradient-to-r from-[#8F0A1B] to-[#FFC72C] rounded-l-full transition-all duration-500"
                            style={{ width: `${tvkBarPct}%` }}
                            title={`TVK: ${booth.tvkVotes.toLocaleString()}`}
                          />
                          <div
                            className="h-full bg-red-500/85 transition-all duration-500"
                            style={{ width: `${p1BarPct}%` }}
                            title={`${booth.topParty1Name}: ${booth.topParty1Votes.toLocaleString()}`}
                          />
                          <div
                            className="h-full bg-emerald-500/85 transition-all duration-500"
                            style={{ width: `${p2BarPct}%` }}
                            title={`${booth.topParty2Name}: ${booth.topParty2Votes.toLocaleString()}`}
                          />
                        </div>

                        {/* Bottom Meta Strip: Party Breakdown + Voters & Agents */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2 font-semibold tabular-nums">
                            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                              <span className="w-2 h-2 rounded-full bg-[#8F0A1B]" />
                              <span>TVK:</span>
                              <b className="text-foreground">{booth.tvkVotes.toLocaleString()}</b>
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                              <span className="w-2 h-2 rounded-full bg-red-500" />
                              <span>{booth.topParty1Name}:</span>
                              <b className="text-foreground">{booth.topParty1Votes.toLocaleString()}</b>
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" />
                              <span>{booth.topParty2Name}:</span>
                              <b className="text-foreground">{booth.topParty2Votes.toLocaleString()}</b>
                            </span>
                            <span className="text-muted-foreground/80 border-l border-border/60 pl-2">
                              {locale === 'ta' ? 'பதிவானவை:' : 'Polled:'}{' '}
                              <b className="text-foreground">{booth.totalVotesPolled.toLocaleString()}</b>
                            </span>
                          </div>

                          <div className="flex items-center gap-2 font-semibold tabular-nums">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-50/80 dark:bg-cyan-950/30 text-cyan-800 dark:text-cyan-300 border border-cyan-200/60 dark:border-cyan-900/40">
                              <Users className="w-3 h-3 shrink-0" />
                              <span>
                                {booth.totalVoters.toLocaleString()}{' '}
                                {locale === 'ta' ? 'வாக்காளர்கள்' : 'Voters'}
                              </span>
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${
                                booth.agentsCount >= 2
                                  ? 'bg-emerald-50/80 text-emerald-700 border-emerald-200/60 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900/40'
                                  : booth.agentsCount === 1
                                  ? 'bg-amber-50/80 text-amber-700 border-amber-200/60 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900/40'
                                  : 'bg-slate-50 text-slate-600 border-border/60 dark:bg-zinc-800 dark:text-zinc-400'
                              }`}
                            >
                              <ShieldCheck className="w-3 h-3 shrink-0" />
                              <span>
                                {booth.agentsCount}{' '}
                                {locale === 'ta'
                                  ? 'முகவர்கள்'
                                  : booth.agentsCount === 1
                                  ? 'Agent'
                                  : 'Agents'}
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 4. VILLAGE BOOTHS DETAILS (Village level only) */}
      {showVillageBooths && (
        <Card className="py-0 gap-0 border-border/60 shadow-xs rounded-xl bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-violet-600 via-primary to-amber-500" />
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-border/40">
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-heading font-bold text-foreground flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-950/40 border border-violet-200/70 dark:border-violet-800/40 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  </span>
                  <span className="truncate">
                    {locale === 'ta'
                      ? 'கிராமத்தில் உள்ள வாக்குச்சாவடி விவரங்கள்'
                      : 'Village Polling Booths Details'}
                  </span>
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 ml-10">
                  {locale === 'ta'
                    ? 'வாக்காளர் விவரம், முகவர்கள் மற்றும் தேர்தல் முடிவுகள்'
                    : 'Voter demographics, assigned agents, and election performance'}
                </p>
              </div>
              {!isLoading && (
                <div className="px-3 py-1 rounded-full bg-violet-50 dark:bg-violet-950/40 text-violet-800 dark:text-violet-300 font-bold text-xs border border-violet-200/70 dark:border-violet-800/50 shrink-0 whitespace-nowrap">
                  {locale === 'ta'
                    ? `${villageBooths.length} வாக்குச்சாவடி${villageBooths.length === 1 ? '' : 'கள்'}`
                    : `${villageBooths.length} ${villageBooths.length === 1 ? 'Booth' : 'Booths'} Available`}
                </div>
              )}
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-28 rounded-xl bg-muted/50 animate-pulse border border-border/40"
                  />
                ))}
              </div>
            ) : villageBooths.length === 0 ? (
              <div className="py-8 text-center text-xs sm:text-sm text-muted-foreground bg-muted/20 rounded-xl border border-dashed border-border/60">
                {locale === 'ta'
                  ? 'இந்த கிராமத்திற்கு வாக்குச்சாவடிகள் எதுவும் இணைக்கப்படவில்லை.'
                  : 'No polling booths mapped to this village yet.'}
              </div>
            ) : (
              <div className={`grid gap-3.5 ${villageBooths.length > 1 ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'}`}>
                {villageBooths.map((booth) => {
                  const displayBoothName =
                    locale === 'ta' && booth.nameTa ? booth.nameTa : booth.name;
                  const displayPanchayat =
                    locale === 'ta' && booth.panchayatNameTa
                      ? booth.panchayatNameTa
                      : booth.panchayatName;
                  const er = booth.electionResult;
                  const coverageTone =
                    booth.agentsCount >= 2
                      ? {
                          label: locale === 'ta' ? `முழுமை (${booth.agentsCount})` : `Covered (${booth.agentsCount} Agents)`,
                          cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50',
                        }
                      : booth.agentsCount === 1
                      ? {
                          label: locale === 'ta' ? 'பகுதி (1 முகவர்)' : 'Partial (1 Agent)',
                          cls: 'bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50',
                        }
                      : {
                          label: locale === 'ta' ? 'முகவர் இல்லை' : 'Unassigned',
                          cls: 'bg-slate-100 text-slate-600 border-border dark:bg-zinc-800 dark:text-zinc-400',
                        };

                  return (
                    <div
                      key={booth.id}
                      className="p-4 rounded-xl border border-border/70 bg-gradient-to-br from-zinc-50/70 via-white to-violet-50/25 dark:from-zinc-800/40 dark:via-zinc-900 dark:to-violet-950/15 space-y-3 hover:shadow-md hover:border-primary/40 transition-all"
                    >
                      {/* Booth Header */}
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-md bg-[#8F0A1B] text-white font-mono font-bold text-xs shadow-2xs shrink-0">
                              #{booth.boothNo}
                            </span>
                            <h4 className="font-bold text-sm sm:text-base text-foreground truncate">
                              {displayBoothName}
                            </h4>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            {displayPanchayat && <span>{displayPanchayat}</span>}
                            {booth.area && (
                              <span className="px-2 py-0.5 rounded-full bg-muted/70 border border-border/50 text-[11px]">
                                {booth.area}
                              </span>
                            )}
                          </div>
                        </div>

                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 whitespace-nowrap ${coverageTone.cls}`}>
                          {coverageTone.label}
                        </span>
                      </div>

                      {/* Voter Demographics */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/40 text-xs font-semibold tabular-nums">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-50/80 dark:bg-cyan-950/30 text-cyan-800 dark:text-cyan-300 border border-cyan-200/60 dark:border-cyan-900/40">
                          <Users className="w-3.5 h-3.5 shrink-0" />
                          <span>{locale === 'ta' ? 'மொத்த வாக்காளர்கள்:' : 'Total Voters:'}</span>
                          <b>{booth.totalVoters.toLocaleString()}</b>
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                          {locale === 'ta' ? 'ஆண்' : 'M'}: {booth.maleCount.toLocaleString()}
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-pink-50 text-pink-700 dark:bg-pink-950/40 dark:text-pink-300">
                          {locale === 'ta' ? 'பெண்' : 'F'}: {booth.femaleCount.toLocaleString()}
                        </span>
                        {booth.thirdGenderCount > 0 && (
                          <span className="px-2 py-1 rounded-lg bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
                            {locale === 'ta' ? 'மற்' : '3rd'}: {booth.thirdGenderCount.toLocaleString()}
                          </span>
                        )}
                      </div>

                      {/* Linked Kilais & Assigned Agents */}
                      {(booth.kilaiNames.length > 0 || booth.agents.length > 0) && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {booth.kilaiNames.map((kName, i) => (
                            <span
                              key={`kilai-${i}`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50/80 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/40 font-semibold"
                            >
                              <GitBranch className="w-3 h-3 shrink-0" />
                              {kName}
                            </span>
                          ))}
                          {booth.agents.map((ag, i) => (
                            <span
                              key={`agent-${i}`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-900/40 font-semibold"
                            >
                              <ShieldCheck className="w-3 h-3 shrink-0" />
                              {ag.name}
                              {ag.role ? ` (${ag.role})` : ''}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Election Result Card Footer */}
                      {er ? (
                        <div className="p-3 rounded-xl bg-white dark:bg-zinc-950/60 border border-border/60 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-muted-foreground">
                              {er.electionYear} • {er.electionName}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums border ${
                                er.isTVKLead
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300'
                                  : 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300'
                              }`}
                            >
                              {er.isTVKLead
                                ? `${locale === 'ta' ? 'தவெக முன்னணி' : 'TVK Lead'} +${er.margin.toLocaleString()}`
                                : `${er.winnerPartyName} +${er.margin.toLocaleString()}`}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold tabular-nums">
                            <span className="text-[#8F0A1B] dark:text-red-400 font-extrabold">
                              TVK: {er.tvkVotes.toLocaleString()} ({er.tvkPercentage}%)
                            </span>
                            <span className="text-muted-foreground">
                              {er.topParty1Name}: <b className="text-foreground">{er.topParty1Votes.toLocaleString()}</b>
                            </span>
                            <span className="text-muted-foreground">
                              {er.topParty2Name}: <b className="text-foreground">{er.topParty2Votes.toLocaleString()}</b>
                            </span>
                            <span className="text-muted-foreground">
                              {locale === 'ta' ? 'பதிவு:' : 'Polled:'} <b className="text-foreground">{er.totalVotesPolled.toLocaleString()}</b>
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground italic pt-1">
                          {locale === 'ta'
                            ? 'இந்த வாக்குச்சாவடிக்கு தேர்தல் முடிவுகள் பதிவு செய்யப்படவில்லை.'
                            : 'No election results recorded for this booth.'}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
