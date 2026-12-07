'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Calendar,
  MapPin,
  Users,
  Award,
  ChevronLeft,
  ChevronRight,
  PlayCircle,
} from 'lucide-react';
import { JourneyEvent, JourneyMediaItem } from '@/services/api/journey';
import {
  CATEGORY_STYLE_MAP,
  formatEventDateParts,
  getLocalizedField,
} from './journey-helpers';
import { cn } from '@/lib/utils';

interface EventDetailsDialogProps {
  event: JourneyEvent | null;
  onClose: () => void;
}

export function EventDetailsDialog({ event, onClose }: EventDetailsDialogProps) {
  const t = useTranslations('Journey');
  const locale = useLocale();
  const [activeIndex, setActiveIndex] = useState(0);

  const mediaList = useMemo<JourneyMediaItem[]>(() => {
    if (!event) return [];
    const list: JourneyMediaItem[] = [];
    if (event.coverImageUrl) {
      list.push({
        id: 'cover',
        type: 'IMAGE',
        url: event.coverImageUrl,
      });
    }
    if (Array.isArray(event.media)) {
      event.media.forEach((item) => {
        if (item?.url && item.url !== event.coverImageUrl) {
          list.push(item);
        }
      });
    }
    return list;
  }, [event]);

  useEffect(() => {
    setActiveIndex(0);
  }, [event?.id]);

  if (!event) return null;

  const title = getLocalizedField(event.title, event.titleTa, locale);
  const description = getLocalizedField(event.description, event.descriptionTa, locale);
  const location = getLocalizedField(event.location, event.locationTa, locale);
  const chiefGuest = getLocalizedField(event.chiefGuest, event.chiefGuestTa, locale);
  const { full } = formatEventDateParts(event.eventDate, locale);
  const catStyle = CATEGORY_STYLE_MAP[event.category] ?? CATEGORY_STYLE_MAP.GENERAL;
  const activeItem = mediaList[activeIndex] ?? mediaList[0];

  return (
    <Dialog open={Boolean(event)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={`text-xs font-bold ${catStyle.badgeClass}`}>
              {t(`categories.${event.category}`)}
            </Badge>
          </div>
          <DialogTitle className="text-xl font-heading font-bold text-foreground leading-snug">
            {title}
          </DialogTitle>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-muted-foreground pt-1">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#8F0A1B]" />
              {full}
            </span>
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
        </DialogHeader>

        <div className="space-y-3.5 pt-2">
          {mediaList.length > 0 && activeItem && (
            <div className="space-y-2.5">
              {/* Main Preview */}
              <div className="relative aspect-[16/9] rounded-xl overflow-hidden bg-black/90 border border-[#8F0A1B]/20 flex items-center justify-center">
                {activeItem.type === 'VIDEO' ? (
                  <video
                    key={activeItem.url}
                    src={activeItem.url}
                    controls
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <img
                    src={activeItem.url}
                    alt={getLocalizedField(activeItem.caption, activeItem.captionTa, locale) || title}
                    className="w-full h-full object-contain"
                  />
                )}

                {mediaList.length > 1 && (
                  <>
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      disabled={activeIndex === 0}
                      onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/65 hover:bg-black/85 text-white border border-white/20 disabled:opacity-30"
                      aria-label="Previous media"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      disabled={activeIndex === mediaList.length - 1}
                      onClick={() =>
                        setActiveIndex((i) => Math.min(mediaList.length - 1, i + 1))
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/65 hover:bg-black/85 text-white border border-white/20 disabled:opacity-30"
                      aria-label="Next media"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                    <span className="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-black/70 text-white text-[11px] font-semibold border border-white/15">
                      {activeIndex + 1} / {mediaList.length}
                    </span>
                  </>
                )}
              </div>

              {/* Thumbnail Strip (Cover + All Event Media) */}
              {mediaList.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {mediaList.map((item, idx) => (
                    <button
                      key={item.id || idx}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={cn(
                        'relative h-14 w-20 rounded-lg overflow-hidden border-2 transition-all cursor-pointer bg-muted',
                        idx === activeIndex
                          ? 'border-[#8F0A1B] ring-2 ring-[#FFC72C]/60 scale-[1.03]'
                          : 'border-transparent opacity-70 hover:opacity-100',
                      )}
                    >
                      {item.type === 'VIDEO' ? (
                        <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
                          <video src={item.url} className="w-full h-full object-cover opacity-75" muted />
                          <PlayCircle className="w-5 h-5 text-[#FFD700] absolute" />
                        </div>
                      ) : (
                        <img
                          src={item.url}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {description && (
            <div className="text-sm text-foreground/90 leading-relaxed whitespace-pre-line bg-muted/30 p-4 rounded-xl border">
              {description}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
