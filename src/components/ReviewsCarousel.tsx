import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Review } from '../types.ts';
import { formatDate, cn } from '../lib/format.ts';
import { RatingStars } from './SoleraUI.tsx';

export type ReviewWithSlug = Review & { product_slug?: string };

/**
 * Reusable "Little Notes of Love" horizontal sliding review carousel.
 * Capped strictly at 7 real stored reviews from the backend.
 * Includes previous/next buttons, clickable pagination dots, and touch/swipe support.
 */
export function ReviewsCarousel({
  reviews,
  heading = 'Little Notes of Love',
  kicker = 'Customer & Studio Reflections',
  showViewAll = false,
  compact = false,
}: {
  reviews: ReviewWithSlug[];
  heading?: string;
  kicker?: string;
  showViewAll?: boolean;
  compact?: boolean;
}) {
  const capped = reviews.slice(0, 7);
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  function goToIndex(idx: number) {
    const track = trackRef.current;
    if (!track || capped.length === 0) return;
    const clamped = Math.max(0, Math.min(capped.length - 1, idx));
    const card = track.children[clamped] as HTMLElement | undefined;
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    }
    setActiveIndex(clamped);
  }

  function handleScroll() {
    const track = trackRef.current;
    if (!track || capped.length <= 1) return;
    const maxScroll = Math.max(1, track.scrollWidth - track.clientWidth);
    const ratio = track.scrollLeft / maxScroll;
    const idx = Math.round(ratio * (capped.length - 1));
    setActiveIndex(Math.max(0, Math.min(capped.length - 1, idx)));
  }

  if (capped.length === 0) return null;

  const rotations = [
    'md:-rotate-[1.2deg]',
    'md:rotate-[0.9deg]',
    'md:-rotate-[0.7deg]',
    'md:rotate-[1.3deg]',
    'md:-rotate-[1deg]',
    'md:rotate-[0.8deg]',
    'md:-rotate-[0.6deg]',
  ];

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#85701C] mb-2">
            {kicker}
          </p>
          <h2 className={cn('font-serif text-[#5C1D2E] leading-[1.06]', compact ? 'text-4xl md:text-5xl' : 'text-4xl md:text-6xl')}>
            {heading}
          </h2>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {showViewAll && (
            <Link
              to="/reviews"
              className="mr-2 inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.08em] uppercase text-[#5C1D2E] border-b border-[#5C1D2E] pb-0.5 hover:text-[#7B2D41] whitespace-nowrap"
            >
              <span>Read All Notes</span>
              <ArrowRight size={12} />
            </Link>
          )}
          <button
            type="button"
            onClick={() => goToIndex(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label="Previous review note"
            className="h-11 w-11 rounded-full border border-[#DFCFC1] bg-[#FAF5F0] text-[#5C1D2E] hover:bg-[#5C1D2E] hover:text-[#FBF5DA] hover:border-[#5C1D2E] disabled:opacity-35 btn-squeeze flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronLeft size={18} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={() => goToIndex(activeIndex + 1)}
            disabled={activeIndex >= capped.length - 1}
            aria-label="Next review note"
            className="h-11 w-11 rounded-full border border-[#DFCFC1] bg-[#FAF5F0] text-[#5C1D2E] hover:bg-[#5C1D2E] hover:text-[#FBF5DA] hover:border-[#5C1D2E] disabled:opacity-35 btn-squeeze flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronRight size={18} strokeWidth={1.6} />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="flex gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory py-4 px-1"
      >
        {capped.map((rev, idx) => (
          <article
            key={rev.id}
            className={cn(
              'snap-start shrink-0 w-[85vw] sm:w-[360px] md:w-[380px] relative p-7 rounded-2xl bg-[#FFFDF9] border border-[#DFCFC1] shadow-[0_12px_30px_rgba(92,29,46,0.07)] hover:shadow-[0_20px_42px_rgba(92,29,46,0.14)] hover:rotate-0 hover:-translate-y-1 transition-all duration-400 flex flex-col justify-between min-h-[275px]',
              rotations[idx % rotations.length]
            )}
          >
            {/* Subtle lemon masking-tape corner strip */}
            <span
              aria-hidden="true"
              className={cn(
                'mood-tape absolute -top-2.5 h-4 w-14 rounded-[2px]',
                idx % 2 === 0 ? 'left-7 -rotate-3' : 'right-7 rotate-2'
              )}
            />

            <div>
              <div className="flex items-center justify-between gap-2 mb-5">
                <RatingStars rating={rev.rating} size={14} />
                <span className="font-serif italic text-sm text-[#85701C] tabular-nums">
                  Note {String(idx + 1).padStart(2, '0')} / {String(capped.length).padStart(2, '0')}
                </span>
              </div>

              <p className="font-serif italic text-[1.45rem] leading-[1.32] text-[#5C1D2E]">
                “{rev.review_text}”
              </p>
            </div>

            <div className="mt-8 pt-4 border-t border-[#EAE0D6] space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#5C1D2E]">{rev.author_name}</span>
                <span className="text-[#8B7263] tabular-nums">{formatDate(rev.created_at)}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#85701C]">
                  {rev.verified_purchase
                    ? 'Verified Purchase'
                    : rev.is_sample
                    ? 'Studio Tasting Note · Sample'
                    : 'Customer Review'}
                </span>
                {rev.product_slug && (
                  <Link
                    to={`/product/${rev.product_slug}`}
                    className="inline-flex items-center gap-1 text-[#5C1D2E] underline underline-offset-4 hover:text-[#7B2D41] shrink-0"
                  >
                    <span className="truncate max-w-[140px]">{rev.product_name}</span>
                    <ArrowRight size={11} />
                  </Link>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Interactive pagination dots */}
      {capped.length > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          {capped.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onClick={() => goToIndex(i)}
              aria-label={`Go to note ${i + 1}`}
              className={cn(
                'h-2 rounded-full transition-all duration-300 cursor-pointer',
                i === activeIndex
                  ? 'w-8 bg-[#5C1D2E]'
                  : 'w-2 bg-[#DFCFC1] hover:bg-[#CBB5A4]'
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
