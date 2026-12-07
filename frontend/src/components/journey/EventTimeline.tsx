'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Camera,
  MapPin,
  Users,
  Award,
  ArrowRight,
  MoreVertical,
  Pencil,
  CheckCircle,
  Archive,
  Trash2,
  CalendarOff,
} from 'lucide-react';
import { JourneyEvent, JourneyEventStatus } from '@/services/api/journey';
import {
  CATEGORY_STYLE_MAP,
  STATUS_STYLE_MAP,
  formatEventDateParts,
  getEventMediaCount,
  getLocalizedField,
} from './journey-helpers';

interface EventTimelineProps {
  events: JourneyEvent[];
  year: number;
  isUpcoming?: boolean;
  isSuperAdmin: boolean;
  onSelectEvent: (event: JourneyEvent) => void;
  onEditEvent: (event: JourneyEvent) => void;
  onChangeStatus: (id: string, status: JourneyEventStatus) => void;
  onDeleteEvent: (id: string) => void;
}

export function EventTimeline({
  events,
  year,
  isUpcoming,
  isSuperAdmin,
  onSelectEvent,
  onEditEvent,
  onChangeStatus,
  onDeleteEvent,
}: EventTimelineProps) {
  const t = useTranslations('Journey');
  const locale = useLocale();

  if (events.length === 0) {
    return (
      <Card className="p-10 sm:p-14 text-center rounded-2xl border-dashed border-2 border-[#8F0A1B]/20 bg-white/80 dark:bg-zinc-900/60 shadow-xs">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-[#8F0A1B]/15 to-[#FFC72C]/20 text-[#8F0A1B] flex items-center justify-center mb-3.5 shadow-xs">
          <CalendarOff className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-heading font-bold text-foreground">
          {t('noEventsTitle', { year })}
        </h3>
        <p className="text-sm text-muted-foreground mt-1.5 max-w-md mx-auto">
          {isUpcoming ? t('noEventsUpcoming', { year }) : t('noEventsFiltered')}
        </p>
      </Card>
    );
  }

  return (
    <div className="relative space-y-5 pl-0 sm:pl-2">
      {/* Vertical timeline rail (visible sm+) */}
      <div className="hidden sm:block absolute left-[35px] top-8 bottom-8 w-[2px] bg-gradient-to-b from-amber-400 via-amber-300 to-amber-100" />

      {events.map((event) => {
        const { day, month, year: eventYear } = formatEventDateParts(event.eventDate, locale);
        const title = getLocalizedField(event.title, event.titleTa, locale);
        const description = getLocalizedField(event.description, event.descriptionTa, locale);
        const location = getLocalizedField(event.location, event.locationTa, locale);
        const chiefGuest = getLocalizedField(event.chiefGuest, event.chiefGuestTa, locale);
        const mediaCount = getEventMediaCount(event);
        const catStyle = CATEGORY_STYLE_MAP[event.category] ?? CATEGORY_STYLE_MAP.GENERAL;
        const thumbUrl =
          event.coverImageUrl ||
          (Array.isArray(event.media) && event.media[0]?.url) ||
          null;

        return (
          <div key={event.id} className="relative flex flex-col sm:flex-row gap-3 sm:gap-4 items-stretch">
            {/* Date Pill + Timeline Dot */}
            <div className="flex sm:flex-col items-center gap-2 sm:gap-2 shrink-0 sm:w-[58px] z-10">
              <div className="w-3.5 h-3.5 rounded-full bg-amber-400 ring-4 ring-amber-100 border-2 border-amber-600 hidden sm:block mt-5 shadow-xs" />
              <div className="overflow-hidden rounded-xl bg-white dark:bg-zinc-900 shadow-xs border border-amber-200/90 min-w-[56px] text-center">
                <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[10px] font-bold tracking-wider uppercase px-2 py-0.5">
                  {month}
                </div>
                <div className="px-2 py-1">
                  <div className="text-base sm:text-lg font-heading font-extrabold text-slate-800 dark:text-zinc-100 leading-none">
                    {day}
                  </div>
                  <div className="text-[10px] font-semibold text-muted-foreground mt-0.5">
                    {eventYear}
                  </div>
                </div>
              </div>
            </div>

            {/* Event Card */}
            <Card className="flex-1 overflow-hidden rounded-2xl border-amber-200/60 bg-white dark:bg-zinc-900 shadow-xs hover:shadow-md hover:border-amber-300 transition-all duration-200">
              <div className="flex flex-col md:flex-row">
                {/* Thumbnail */}
                <div
                  onClick={() => onSelectEvent(event)}
                  className="relative md:w-56 lg:w-64 h-48 md:h-auto shrink-0 bg-gradient-to-br from-amber-50 to-orange-50 cursor-pointer overflow-hidden group"
                >
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#8F0A1B]/35">
                      <Camera className="w-10 h-10" />
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                  {mediaCount > 0 && (
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/75 text-white text-[11px] font-semibold backdrop-blur-xs border border-white/15">
                      <Camera className="w-3 h-3 text-[#FFD700]" />
                      {t('photosCount', { count: mediaCount })}
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className={`text-[11px] font-bold rounded-full px-2.5 ${catStyle.badgeClass}`}
                        >
                          {t(`categories.${event.category}`)}
                        </Badge>
                        {isSuperAdmin && (
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-bold rounded-full px-2 ${STATUS_STYLE_MAP[event.status]}`}
                          >
                            {t(`statuses.${event.status}`)}
                          </Badge>
                        )}
                      </div>

                      {isSuperAdmin && (
                        <DropdownMenu>
                          <DropdownMenuTrigger className="inline-flex items-center justify-center h-7 w-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer">
                            <MoreVertical className="w-4 h-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => onEditEvent(event)}>
                              <Pencil className="w-3.5 h-3.5 mr-2" />
                              {t('actions.edit')}
                            </DropdownMenuItem>
                            {event.status !== 'PUBLISHED' && (
                              <DropdownMenuItem
                                onClick={() => onChangeStatus(event.id, 'PUBLISHED')}
                              >
                                <CheckCircle className="w-3.5 h-3.5 mr-2 text-emerald-600" />
                                {t('actions.publish')}
                              </DropdownMenuItem>
                            )}
                            {event.status === 'PUBLISHED' && (
                              <DropdownMenuItem
                                onClick={() => onChangeStatus(event.id, 'DRAFT')}
                              >
                                <Pencil className="w-3.5 h-3.5 mr-2 text-amber-600" />
                                {t('actions.unpublish')}
                              </DropdownMenuItem>
                            )}
                            {event.status !== 'ARCHIVED' && (
                              <DropdownMenuItem
                                onClick={() => onChangeStatus(event.id, 'ARCHIVED')}
                              >
                                <Archive className="w-3.5 h-3.5 mr-2" />
                                {t('actions.archive')}
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => onDeleteEvent(event.id)}
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-2" />
                              {t('actions.delete')}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>

                    <h3
                      onClick={() => onSelectEvent(event)}
                      className="mt-2.5 text-base sm:text-lg font-heading font-bold text-foreground hover:text-[#8F0A1B] cursor-pointer transition-colors leading-snug"
                    >
                      {title}
                    </h3>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-muted-foreground">
                      {location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#8F0A1B]" />
                          {location}
                        </span>
                      )}
                      {event.participantsCount > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#8F0A1B]" />
                          {t('participationLabel', {
                            count: event.participantsCount.toLocaleString(),
                          })}
                        </span>
                      )}
                      {chiefGuest && (
                        <span className="inline-flex items-center gap-1 text-[#8F0A1B] font-semibold">
                          <Award className="w-3.5 h-3.5 text-[#D99100]" />
                          {t('chiefGuestLabel', { name: chiefGuest })}
                        </span>
                      )}
                    </div>

                    {description && (
                      <p className="mt-2.5 text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                        {description}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end pt-2 border-t border-border/50">
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => onSelectEvent(event)}
                      className="h-auto p-0 text-xs font-bold text-amber-700 hover:text-amber-800 group"
                    >
                      {t('viewEventDetails')}
                      <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-0.5 transition-transform" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        );
      })}
    </div>
  );
}
