import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { ScrollReveal } from '../components/Motion.tsx';
import { AmbientAura, BlurRevealText, MagneticLink } from '../components/CreativeUI.tsx';
import { ReviewsCarousel, type ReviewWithSlug } from '../components/ReviewsCarousel.tsx';

export function ReviewsPage() {
  const [reviews, setReviews] = useState<ReviewWithSlug[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Little Notes of Love — Reviews | SOLÉRA';
    apiRequest<{ reviews: ReviewWithSlug[] }>('/api/reviews/featured')
      .then((res) => {
        // Strictly cap at 7 real stored review cards from backend data
        setReviews((res.reviews || []).slice(0, 7));
      })
      .catch(() => setReviews([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="relative overflow-hidden py-14 md:py-20 paper-grain">
      <AmbientAura tone="light" />

      <section className="relative z-10 max-w-[1360px] mx-auto px-5 md:px-10 mb-10">
        <div className="max-w-2xl">
          <p className="font-serif italic text-2xl text-[#85701C] mb-1">
            Community &amp; Studio Reflections
          </p>
          <h1 className="font-serif text-4xl md:text-6xl leading-[1.03] text-[#5C1D2E]">
            <BlurRevealText text="Little Notes of Love" immediate wordDelay={70} />
          </h1>
          <p className="mt-4 text-sm md:text-base text-[#7F6759] leading-relaxed">
            Approved customer impressions and transparently labeled studio tasting notes, curated directly from our store records. Swipe or use the arrows to browse up to seven notes.
          </p>
        </div>
      </section>

      <section className="relative z-10 max-w-[1360px] mx-auto px-5 md:px-10">
        {loading ? (
          <div className="flex gap-6 overflow-hidden py-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="w-[82vw] sm:w-[370px] h-[275px] shrink-0 rounded-2xl shimmer-bg"
              />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-14 rounded-3xl bg-[#FAF5F0] border border-[#DFCFC1] text-center">
            <p className="font-serif text-3xl text-[#5C1D2E]">No approved reviews yet</p>
            <p className="mt-2 text-sm text-[#7F6759]">
              Once customer reviews are submitted and approved in the studio, they will appear here.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-block px-7 py-3 rounded-full bg-[#5C1D2E] text-[#FBF5DA] text-xs uppercase tracking-wider"
            >
              Browse Candles
            </Link>
          </div>
        ) : (
          <ReviewsCarousel
            reviews={reviews}
            heading="Swipe through candlelight notes"
            kicker={`${reviews.length} Approved Note${reviews.length === 1 ? '' : 's'}`}
          />
        )}
      </section>

      <ScrollReveal className="relative z-10 max-w-[960px] mx-auto px-5 md:px-10 mt-20">
        <div className="relative overflow-hidden p-10 md:p-14 rounded-3xl bg-[#3E121F] text-[#FBF5DA] text-center shadow-[0_18px_46px_rgba(62,18,31,0.2)]">
          <AmbientAura tone="dark" />
          <div className="relative z-10">
            <p className="font-serif italic text-xl text-[#E8D47C] mb-2">
              Share your ritual
            </p>
            <h2 className="font-serif text-3xl md:text-5xl">
              Have a favourite SOLÉRA scent?
            </h2>
            <p className="mt-3 text-sm text-[#F4ECE4]/85 max-w-md mx-auto">
              Visit any candle page while signed in to leave a reflection. New reviews appear here once approved by our studio.
            </p>
            <MagneticLink
              to="/shop"
              className="mt-7 inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-[#E8D47C] text-[#3E121F] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#FBF5DA] btn-squeeze"
            >
              <span>Browse Candles</span>
              <ArrowRight size={14} />
            </MagneticLink>
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
}
