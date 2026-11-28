'use client';

import { useTranslations } from 'next-intl';
import { BookOpen } from 'lucide-react';

export function JourneyMottoCard() {
  const t = useTranslations('Journey');

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#FFF7DB] via-[#FFEAA7] to-[#FFD86B] p-5 text-amber-950 shadow-sm border border-amber-300/80">
      <div className="pointer-events-none absolute -right-8 -bottom-8 h-28 w-28 rounded-full bg-white/40 blur-2xl" />
      <div className="relative z-10 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-white/75 border border-amber-300/70 text-amber-700 shrink-0 shadow-2xs">
          <BookOpen className="w-6 h-6" />
        </div>
        <div>
          <p className="text-base font-heading font-extrabold text-amber-950 leading-snug">
            {t('mottoTamil')}
          </p>
          <p className="text-xs text-amber-900/80 font-semibold mt-0.5 tracking-wide">
            {t('mottoEnglish')}
          </p>
        </div>
      </div>
    </div>
  );
}
