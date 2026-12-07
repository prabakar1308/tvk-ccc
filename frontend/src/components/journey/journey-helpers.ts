import { JourneyCategory, JourneyEvent, JourneyEventStatus } from '@/services/api/journey';

export function getLocalizedField(
  enValue: string | null | undefined,
  taValue: string | null | undefined,
  locale: string,
): string {
  if (locale === 'ta' && taValue?.trim()) {
    return taValue;
  }
  return enValue || taValue || '';
}

export const CATEGORY_STYLE_MAP: Record<
  JourneyCategory,
  { badgeClass: string; dotClass: string }
> = {
  MAJOR_EVENT: {
    badgeClass: 'bg-[#8F0A1B]/10 text-[#8F0A1B] border-[#8F0A1B]/25',
    dotClass: 'bg-[#8F0A1B]',
  },
  WELFARE_ACTIVITY: {
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    dotClass: 'bg-emerald-600',
  },
  ADMIN_MEETING: {
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800',
    dotClass: 'bg-purple-600',
  },
  PUBLIC_SERVICE: {
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
    dotClass: 'bg-sky-600',
  },
  CAMPAIGN: {
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    dotClass: 'bg-amber-500',
  },
  GENERAL: {
    badgeClass: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
    dotClass: 'bg-zinc-500',
  },
};

export const STATUS_STYLE_MAP: Record<JourneyEventStatus, string> = {
  PUBLISHED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  DRAFT: 'bg-amber-100 text-amber-800 border-amber-200',
  ARCHIVED: 'bg-zinc-200 text-zinc-700 border-zinc-300',
};

export function getEventMediaCount(event: JourneyEvent): number {
  const mediaCount = Array.isArray(event.media) ? event.media.length : 0;
  if (mediaCount > 0) return mediaCount;
  return event.coverImageUrl ? 1 : 0;
}

export function formatEventDateParts(isoDate: string, locale: string) {
  const date = new Date(isoDate);
  const day = date.toLocaleDateString(locale === 'ta' ? 'ta-IN' : 'en-US', { day: '2-digit' });
  const month = date
    .toLocaleDateString(locale === 'ta' ? 'ta-IN' : 'en-US', { month: 'short' })
    .toUpperCase();
  const year = date.getFullYear();
  const full = date.toLocaleDateString(locale === 'ta' ? 'ta-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return { day, month, year, full };
}
