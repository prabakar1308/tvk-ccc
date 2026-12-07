'use client';

import { useState, useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Image as ImageIcon, PlayCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { JourneyEvent, JourneyMediaItem } from '@/services/api/journey';
import { getLocalizedField } from './journey-helpers';

interface GalleryItem {
  id: string;
  url: string;
  type: 'IMAGE' | 'VIDEO';
  caption: string;
  eventTitle: string;
  event: JourneyEvent;
}

interface JourneyGalleryProps {
  events: JourneyEvent[];
  year: number;
}

export function JourneyGallery({ events, year }: JourneyGalleryProps) {
  const t = useTranslations('Journey');
  const locale = useLocale();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const items = useMemo<GalleryItem[]>(() => {
    const list: GalleryItem[] = [];
    events.forEach((event) => {
      const eventTitle = getLocalizedField(event.title, event.titleTa, locale);
      const mediaArr = Array.isArray(event.media) ? (event.media as JourneyMediaItem[]) : [];

      if (mediaArr.length > 0) {
        mediaArr.forEach((m, idx) => {
          list.push({
            id: m.id || `${event.id}-${idx}`,
            url: m.url,
            type: m.type || 'IMAGE',
            caption: getLocalizedField(m.caption, m.captionTa, locale) || eventTitle,
            eventTitle,
            event,
          });
        });
      } else if (event.coverImageUrl) {
        list.push({
          id: `${event.id}-cover`,
          url: event.coverImageUrl,
          type: 'IMAGE',
          caption: eventTitle,
          eventTitle,
          event,
        });
      }
    });
    return list;
  }, [events, locale]);

  if (items.length === 0) {
    return (
      <Card className="p-8 sm:p-12 text-center border-dashed border-2 border-[#8F0A1B]/20 bg-white/70 dark:bg-zinc-900/60">
        <div className="mx-auto w-12 h-12 rounded-full bg-[#8F0A1B]/10 text-[#8F0A1B] flex items-center justify-center mb-3">
          <ImageIcon className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-heading font-bold text-foreground">
          {t('noEventsTitle', { year })}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">{t('noEventsFiltered')}</p>
      </Card>
    );
  }

  const activeItem = activeIndex !== null ? items[activeIndex] : null;

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-[#8F0A1B]/15 bg-black/5 shadow-xs hover:shadow-md transition-all cursor-pointer text-left"
          >
            {item.type === 'VIDEO' ? (
              <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
                <video src={item.url} className="w-full h-full object-cover opacity-80" muted />
                <PlayCircle className="w-10 h-10 text-[#FFD700] absolute" />
              </div>
            ) : (
              <img
                src={item.url}
                alt={item.caption}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            )}
            <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
              <p className="text-[11px] font-semibold text-white line-clamp-1">
                {item.eventTitle}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox Dialog */}
      <Dialog open={activeIndex !== null} onOpenChange={(open) => !open && setActiveIndex(null)}>
        <DialogContent className="sm:max-w-3xl p-4 sm:p-6">
          {activeItem && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base font-heading font-bold">
                  {activeItem.eventTitle}
                </DialogTitle>
              </DialogHeader>
              <div className="relative rounded-xl overflow-hidden bg-black flex items-center justify-center max-h-[65vh]">
                {activeItem.type === 'VIDEO' ? (
                  <video src={activeItem.url} controls className="max-h-[65vh] w-full" />
                ) : (
                  <img
                    src={activeItem.url}
                    alt={activeItem.caption}
                    className="max-h-[65vh] w-auto object-contain"
                  />
                )}
              </div>
              <div className="flex items-center justify-between gap-4 pt-2">
                <p className="text-xs text-muted-foreground">{activeItem.caption}</p>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={activeIndex === 0}
                    onClick={() =>
                      setActiveIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev))
                    }
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <span className="text-xs font-medium">
                    {(activeIndex ?? 0) + 1} / {items.length}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={activeIndex === items.length - 1}
                    onClick={() =>
                      setActiveIndex((prev) =>
                        prev !== null && prev < items.length - 1 ? prev + 1 : prev,
                      )
                    }
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
