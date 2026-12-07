'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useUser } from '@/contexts/user-context';
import {
  useJourneyEvents,
  useJourneyMutations,
  useJourneyYears,
} from '@/hooks/use-journey';
import {
  JourneyCategory,
  JourneyEvent,
  JourneyEventStatus,
  JourneyYearSummary,
} from '@/services/api/journey';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar, ChevronDown, GitBranch, LayoutGrid, Search } from 'lucide-react';
import { JourneyHeroBanner } from '@/components/journey/JourneyHeroBanner';
import { YearNavigationBar } from '@/components/journey/YearNavigationBar';
import { EventTimeline } from '@/components/journey/EventTimeline';
import { JourneyGallery } from '@/components/journey/JourneyGallery';
import { EventDetailsDialog } from '@/components/journey/EventDetailsDialog';
import { JourneyManagementPanel } from '@/components/journey/JourneyManagementPanel';
import { YearlyHighlights } from '@/components/journey/YearlyHighlights';
import { JourneyMottoCard } from '@/components/journey/JourneyMottoCard';

const DEFAULT_YEARS = [2024, 2025, 2026, 2027];

const CATEGORIES: JourneyCategory[] = [
  'MAJOR_EVENT',
  'WELFARE_ACTIVITY',
  'ADMIN_MEETING',
  'PUBLIC_SERVICE',
  'CAMPAIGN',
  'GENERAL',
];

export default function OurJourneyPage() {
  const t = useTranslations('Journey');
  const { user } = useUser();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const currentYear = new Date().getFullYear();

  const initialYearParam = Number(searchParams.get('year'));
  const [selectedYear, setSelectedYear] = useState<number>(
    Number.isFinite(initialYearParam) && initialYearParam > 2000
      ? initialYearParam
      : currentYear,
  );
  const [viewMode, setViewMode] = useState<'timeline' | 'gallery'>('timeline');
  const [isJourneySectionOpen, setIsJourneySectionOpen] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [selectedEvent, setSelectedEvent] = useState<JourneyEvent | null>(null);
  const [editingEvent, setEditingEvent] = useState<JourneyEvent | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { data: yearsData } = useJourneyYears();

  // Merge DB years with baseline party years so navigation is always populated
  const years = useMemo<JourneyYearSummary[]>(() => {
    const dbYears = yearsData?.years ?? [];
    const map = new Map<number, JourneyYearSummary>(dbYears.map((y) => [y.year, y]));
    DEFAULT_YEARS.forEach((yr) => {
      if (!map.has(yr)) {
        map.set(yr, {
          year: yr,
          eventCount: 0,
          totalRecordsCount: 0,
          participation: 0,
          locationsCovered: 0,
          photosArchived: 0,
          isUpcoming: yr > currentYear,
          highlights: [],
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.year - b.year);
  }, [yearsData, currentYear]);

  const activeYearSummary = useMemo(
    () => years.find((y) => y.year === selectedYear),
    [years, selectedYear],
  );

  const { data: events = [], isLoading } = useJourneyEvents({
    year: selectedYear,
    category: categoryFilter !== 'ALL' ? (categoryFilter as JourneyCategory) : undefined,
    status:
      isSuperAdmin && statusFilter !== 'ALL'
        ? (statusFilter as JourneyEventStatus)
        : undefined,
    search: search.trim() || undefined,
  });

  // Separate unfiltered list for Super Admin management dialogs
  const { data: allYearEvents = [] } = useJourneyEvents(
    isSuperAdmin ? { year: selectedYear } : { year: selectedYear, status: 'PUBLISHED' },
  );

  const {
    createEvent,
    updateEvent,
    updateStatus,
    upsertYearConfig,
    deleteEvent,
  } = useJourneyMutations();

  const handleSelectYear = (year: number) => {
    setSelectedYear(year);
    const params = new URLSearchParams(searchParams.toString());
    params.set('year', String(year));
    params.delete('event');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handleSelectEvent = (ev: JourneyEvent) => {
    setSelectedEvent(ev);
    const params = new URLSearchParams(searchParams.toString());
    params.set('year', String(selectedYear));
    params.set('event', ev.id);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handleCloseEvent = () => {
    setSelectedEvent(null);
    const params = new URLSearchParams(searchParams.toString());
    params.delete('event');
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div className="w-full max-w-full overflow-x-hidden space-y-3.5 pb-10 animate-in fade-in slide-in-from-bottom-3 duration-500 fill-mode-both">
      {/* 1. Hero Banner */}
      <JourneyHeroBanner />

      {/* 2. Merged Year-wise Navigation & At a Glance Stats */}
      <YearNavigationBar
        years={years}
        selectedYear={selectedYear}
        summary={activeYearSummary}
        onSelectYear={handleSelectYear}
      />

      {/* 4. Main Two-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Timeline / Gallery */}
        <div className="lg:col-span-8 space-y-4">
          {/* Section Header + Controls */}
          <div className="rounded-xl bg-white dark:bg-zinc-900 border border-amber-200/70 p-3.5 sm:p-4 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="p-2 rounded-lg bg-amber-50 text-amber-600 border border-amber-200/60">
                  <Calendar className="w-5 h-5" />
                </div>
                <h2 className="text-lg sm:text-xl font-heading font-bold text-slate-800 dark:text-zinc-100">
                  {t('sectionTitle', { year: selectedYear })}
                </h2>
                {/* <Badge
                  variant="secondary"
                  className="bg-amber-50 text-amber-800 border border-amber-200/80 text-xs font-semibold"
                >
                  {t('eventsCount', { count: activeYearSummary?.eventCount ?? 0 })} |{' '}
                  {t('dateSpan', { year: selectedYear })}
                </Badge> */}
              </div>

              {/* Timeline / Gallery Switcher + Collapse Toggle */}
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <div className="inline-flex rounded-lg border border-amber-200/80 bg-amber-50/50 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('timeline');
                      setIsJourneySectionOpen(true);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                      viewMode === 'timeline'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    {t('timelineView')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('gallery');
                      setIsJourneySectionOpen(true);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                      viewMode === 'gallery'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    {t('galleryView')}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsJourneySectionOpen((prev) => !prev)}
                  aria-expanded={isJourneySectionOpen}
                  aria-label="Toggle Our Journey Section"
                  className="h-8 w-8 rounded-lg border border-amber-200/80 bg-white hover:bg-amber-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <ChevronDown
                    className={`w-4 h-4 text-amber-700 transition-transform duration-200 ${
                      isJourneySectionOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>
            </div>

            {isJourneySectionOpen && (
              <>
                {/* Search & Filters */}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={t('searchPlaceholder')}
                      className="pl-9 h-9 text-sm"
                    />
                  </div>
                  <Select value={categoryFilter} onValueChange={(v) => v && setCategoryFilter(v)}>
                    <SelectTrigger className="sm:w-[190px] h-9 text-xs">
                      <SelectValue placeholder={t('allCategories')}>
                        {categoryFilter === 'ALL'
                          ? t('allCategories')
                          : t(`categories.${categoryFilter}`)}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">{t('allCategories')}</SelectItem>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {t(`categories.${cat}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {isSuperAdmin && (
                    <Select value={statusFilter} onValueChange={(v) => v && setStatusFilter(v)}>
                      <SelectTrigger className="sm:w-[150px] h-9 text-xs">
                        <SelectValue placeholder={t('allStatuses')}>
                          {statusFilter === 'ALL'
                            ? t('allStatuses')
                            : t(`statuses.${statusFilter}`)}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">{t('allStatuses')}</SelectItem>
                        <SelectItem value="PUBLISHED">{t('statuses.PUBLISHED')}</SelectItem>
                        <SelectItem value="DRAFT">{t('statuses.DRAFT')}</SelectItem>
                        <SelectItem value="ARCHIVED">{t('statuses.ARCHIVED')}</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Content Area (Milestones always visible) */}
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-40 rounded-xl bg-white/70 dark:bg-zinc-900/60 border animate-pulse"
                />
              ))}
            </div>
          ) : viewMode === 'timeline' ? (
            <EventTimeline
              events={events}
              year={selectedYear}
              isUpcoming={activeYearSummary?.isUpcoming}
              isSuperAdmin={isSuperAdmin}
              onSelectEvent={handleSelectEvent}
              onEditEvent={(ev) => {
                setEditingEvent(ev);
                setIsFormOpen(true);
              }}
              onChangeStatus={(id, status) => updateStatus.mutate({ id, status })}
              onDeleteEvent={(id) => deleteEvent.mutate(id)}
            />
          ) : (
            <JourneyGallery events={events} year={selectedYear} />
          )}
        </div>

        {/* Right Column: Management (Super Admin), Highlights, Motto */}
        <div className="lg:col-span-4 space-y-5">
          {isSuperAdmin && (
            <JourneyManagementPanel
              events={allYearEvents}
              editingEvent={editingEvent}
              isFormOpen={isFormOpen}
              onOpenCreate={() => {
                setEditingEvent(null);
                setIsFormOpen(true);
              }}
              onOpenEdit={(ev) => {
                setEditingEvent(ev);
                setIsFormOpen(true);
              }}
              onCloseForm={() => {
                setIsFormOpen(false);
                setEditingEvent(null);
              }}
              onCreateEvent={async (payload) => {
                await createEvent.mutateAsync(payload);
              }}
              onUpdateEvent={async (id, payload) => {
                await updateEvent.mutateAsync({ id, payload });
              }}
              onChangeStatus={async (id, status) => {
                await updateStatus.mutateAsync({ id, status });
              }}
              onDeleteEvent={async (id) => {
                await deleteEvent.mutateAsync(id);
              }}
            />
          )}

          <YearlyHighlights
            year={selectedYear}
            summary={activeYearSummary}
            isSuperAdmin={isSuperAdmin}
            onSaveHighlights={async ({ year, isUpcoming, highlights }) => {
              await upsertYearConfig.mutateAsync({
                year,
                payload: { isUpcoming, highlights },
              });
            }}
          />

          <JourneyMottoCard />
        </div>
      </div>

      {/* Event Details Modal */}
      <EventDetailsDialog event={selectedEvent} onClose={handleCloseEvent} />
    </div>
  );
}
