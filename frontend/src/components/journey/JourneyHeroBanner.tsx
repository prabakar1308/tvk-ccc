'use client';

import { useTranslations } from 'next-intl';
import { Sparkles } from 'lucide-react';

export function JourneyHeroBanner() {
  const t = useTranslations('Journey');

  return (
    <section className="relative w-full h-[120px] sm:h-[145px] lg:h-[165px] overflow-hidden rounded-2xl shadow-lg border border-[#FFC72C]/40 flex items-center justify-center bg-gradient-to-r from-[#7A0411] via-[#62040E] to-[#3B0208]">
      {/* Subtle Gold Micro-Dot Pattern across center backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 215, 0, 0.35) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
          maskImage: 'radial-gradient(ellipse 65% 85% at 50% 50%, black 20%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 65% 85% at 50% 50%, black 20%, transparent 100%)',
        }}
      />

      {/* Subtle Gold Sunburst Rays behind center stage */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          background:
            'conic-gradient(from 0deg at 50% 50%, transparent 0deg, rgba(255,215,0,0.28) 15deg, transparent 30deg, transparent 60deg, rgba(255,215,0,0.22) 75deg, transparent 90deg, transparent 120deg, rgba(255,215,0,0.28) 135deg, transparent 150deg, transparent 180deg, rgba(255,215,0,0.22) 195deg, transparent 210deg, transparent 240deg, rgba(255,215,0,0.28) 255deg, transparent 270deg, transparent 300deg, rgba(255,215,0,0.22) 315deg, transparent 330deg)',
          maskImage: 'radial-gradient(ellipse 55% 95% at 50% 50%, black 10%, transparent 80%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 55% 95% at 50% 50%, black 10%, transparent 80%)',
        }}
      />

      {/* Left Artwork Slice: Leader & TVK Flag extending closer to center */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[44%] sm:w-[40%] lg:w-[38%] overflow-hidden">
        <img
          src="/journey-hero-bg.png"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-left-top select-none [mask-image:linear-gradient(to_right,black_48%,transparent_100%)]"
        />
      </div>

      {/* Right Artwork Slice: Rally Stage & Crowd extending closer to center */}
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[46%] sm:w-[42%] lg:w-[42%] overflow-hidden">
        <img
          src="/journey-hero-bg.png"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-right-top select-none [mask-image:linear-gradient(to_left,black_48%,transparent_100%)]"
        />
      </div>

      {/* Warm Flanking Gold & Crimson Ambient Orbs */}
      <div className="pointer-events-none absolute left-[24%] top-1/2 -translate-y-1/2 h-36 w-36 rounded-full bg-[#FF6B00]/20 blur-2xl" />
      <div className="pointer-events-none absolute right-[24%] top-1/2 -translate-y-1/2 h-36 w-36 rounded-full bg-[#FFD700]/15 blur-2xl" />

      {/* Center Radial Spotlight Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 42% 90% at 50% 48%, rgba(255, 200, 44, 0.24) 0%, rgba(75, 4, 12, 0.58) 56%, transparent 100%)',
        }}
      />

      {/* Top & bottom subtle gold hairlines */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#FFD700]/75 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-[#FFD700]/55 to-transparent" />

      {/* Attractive Centered Typography Stage */}
      <div className="relative z-10 text-center px-4 sm:px-8 max-w-xl mx-auto flex flex-col items-center">
        {/* Eyebrow Pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-black/40 border border-[#FFD700]/50 backdrop-blur-xs shadow-sm mb-1 sm:mb-1.5">
          <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#FFD700]" />
          <span className="text-[9px] sm:text-[11px] font-bold uppercase tracking-[0.22em] sm:tracking-[0.28em] text-[#FFD700]">
            {t('brandEyebrow')}
          </span>
          <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#FFD700]" />
        </div>

        {/* Main Metallic Gold Heading */}
        <h1 className="text-2xl sm:text-4xl lg:text-[44px] font-heading font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#FFFDF0] via-[#FFD700] to-[#D99100] drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] leading-none py-0.5">
          {t('heroTitle')}
        </h1>

        {/* Ornamental Diamond Divider */}
        <div className="flex items-center justify-center gap-2 my-1.5 sm:my-2 w-40 sm:w-56">
          <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#FFD700]/85" />
          <div className="w-1.5 h-1.5 rotate-45 bg-[#FFD700] shadow-[0_0_8px_rgba(255,215,0,0.9)]" />
          <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#FFD700]/85" />
        </div>

        {/* Subtitle */}
        <p className="text-[10px] sm:text-xs lg:text-sm text-[#FFF8E7]/95 font-semibold tracking-wider drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] leading-snug">
          {t('heroSubtitle')}
        </p>
      </div>
    </section>
  );
}
