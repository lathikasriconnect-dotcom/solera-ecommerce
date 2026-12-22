import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowDown, ArrowRight, Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatINR } from '../lib/format.ts';
import type { Product } from '../types.ts';
import { ProductCard, SoleraImage } from '../components/SoleraUI.tsx';
import { CountUp, ScrollReveal, SuccessTick } from '../components/Motion.tsx';
import { AmbientAura, BlurRevealText, MagneticLink } from '../components/CreativeUI.tsx';
import { MoodBoardSection } from '../components/MoodBoardSection.tsx';
import { ReviewsCarousel, type ReviewWithSlug } from '../components/ReviewsCarousel.tsx';

const EDITORIAL_TICKER = [
  'Light the moment. Keep the memory.',
  'Hand-poured with love.',
  'Deep burgundy · Soft musk · Buttery lemon',
  'A little warmth, delivered to your doorstep.',
  'Find your signature scent.',
];

export function HomePage() {
  const { settings, notify, addToCart, toggleWishlist, wishlistIds } = useStore();
  const { hash } = useLocation();
  const [bestsellers, setBestsellers] = useState<Product[]>([]);
  const [loadingBestsellers, setLoadingBestsellers] = useState(true);
  const [reviews, setReviews] = useState<ReviewWithSlug[]>([]);
  const [email, setEmail] = useState('');
  const [joining, setJoining] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace('#', '');
    const timer = window.setTimeout(() => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [hash]);

  useEffect(() => {
    document.title = 'SOLÉRA — Scent Your Moments | Luxury Scented Candles';
    let mounted = true;
    Promise.all([
      apiRequest<{ products: Product[] }>('/api/products?bestseller=true'),
      apiRequest<{ reviews: ReviewWithSlug[] }>('/api/reviews/featured'),
    ])
      .then(([prodRes, revRes]) => {
        if (!mounted) return;
        setBestsellers(prodRes.products.slice(0, 7));
        // Strictly cap at 7 real stored reviews
        setReviews((revRes.reviews || []).slice(0, 7));
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingBestsellers(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  async function handleNewsletterSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setJoining(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      notify(res.message, 'success');
      setSubscribed(true);
      setEmail('');
    } catch (err: any) {
      notify(err?.message || 'Unable to subscribe.', 'error');
    } finally {
      setJoining(false);
    }
  }

  const spotlight = bestsellers[0];
  const spotlightVariant =
    spotlight?.variants.find((v) => v.active && v.size === '200 g') ||
    spotlight?.variants.find((v) => v.active);
  const gridBestsellers = bestsellers.slice(1, 7);

  return (
    <div>
      {/* 1. Full-Screen Layered Editorial Hero */}
      <section className="relative w-full min-h-[88vh] flex items-center overflow-hidden bg-[#3E121F]">
        <img
          src="/src/assets/images/solera_arch_hero_1797890811033.jpg"
          alt="Deep burgundy fluted glass candle softly lit beside creamy musk stoneware and fresh yellow lemons inside a warm plaster Mediterranean arch"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
        />
        {/* Measured warm burgundy scrim for crisp legibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#3E121F]/88 via-[#3E121F]/54 to-[#3E121F]/22" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#3E121F]/80 via-transparent to-[#3E121F]/25" />

        <div className="relative z-10 max-w-[1360px] mx-auto w-full px-5 md:px-10 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left: Oversized expressive editorial typography */}
          <div className="lg:col-span-7">
            <p className="font-serif italic text-xl md:text-2xl text-[#E8D47C] mb-3 animate-fade-up">
              Hand-poured soy &amp; botanical fragrance studio
            </p>
            <h1 className="font-serif text-[clamp(3.1rem,6.8vw,6rem)] leading-[0.95] text-[#FBF5DA] tracking-[-0.015em]">
              <BlurRevealText
                text={settings?.hero_heading || 'Scent your quietest'}
                immediate
                wordDelay={70}
              />{' '}
              <span className="italic text-[#E8D47C]">
                <BlurRevealText text="moments." immediate wordDelay={110} />
              </span>
            </h1>
            <p className="mt-6 text-base md:text-lg text-[#F4ECE4]/90 max-w-lg leading-relaxed animate-fade-up delay-200">
              {settings?.hero_subheading ||
                'Small-batch candles dressed in smoked burgundy glass and warm musk stoneware, lifted with sunlit heirloom lemon.'}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-5 animate-fade-up delay-200">
              <MagneticLink
                to="/shop"
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[#E8D47C] text-[#3E121F] text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#FBF5DA] btn-squeeze transition-colors shadow-[0_12px_30px_rgba(0,0,0,0.28)] whitespace-nowrap"
              >
                <span>Explore Candles</span>
                <ArrowRight size={14} />
              </MagneticLink>
              <Link
                to="/scent-finder"
                className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-[#FBF5DA] border-b border-[#E8D47C]/80 pb-1 hover:text-[#E8D47C] transition-colors whitespace-nowrap"
              >
                <span>Find Your Signature Scent</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>

          {/* Right: Layered Floating Scrapbook Polaroid (Desktop editorial depth) */}
          <div className="hidden lg:flex lg:col-span-5 justify-end relative">
            <div className="relative w-full max-w-[340px] float-slow">
              {/* Translucent butter-lemon masking tape */}
              <span
                aria-hidden="true"
                className="mood-tape absolute -top-3 left-10 w-20 h-5 z-30 -rotate-3 rounded-[2px]"
              />
              {/* Floating wax seal sticker */}
              <div
                aria-hidden="true"
                className="wax-seal-disk absolute -top-6 -right-4 z-30 h-16 w-16 rounded-full bg-[#5C1D2E] text-[#FBF5DA] border border-[#E8D47C]/60 flex flex-col items-center justify-center font-serif italic text-[11px] leading-tight rotate-12"
              >
                <span>Small</span>
                <span>Batch</span>
              </div>

              <div className="bg-[#FFFDF9] p-3 pb-7 rounded-lg shadow-[0_24px_56px_rgba(20,4,9,0.45)] rotate-3 hover:rotate-0 transition-transform duration-500">
                <SoleraImage
                  src="/src/assets/images/solera_matchsticks_ritual_1797890812754.jpg"
                  alt="Glass jar of wooden matchsticks and antique brass candle snuffer beside lit burgundy candle"
                  aspect="aspect-[4/3]"
                  className="rounded-xs"
                />
                <p className="mt-3 font-serif italic text-base text-[#5C1D2E] text-center">
                  No. 01 — The evening matchstick ritual
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Quiet scroll indicator */}
        <a
          href="#editorial-collections"
          aria-label="Scroll to collections"
          className="hidden md:flex absolute bottom-6 right-10 z-20 items-center gap-2 text-[11px] tracking-[0.18em] uppercase text-[#FBF5DA]/80 hover:text-[#E8D47C] transition-colors"
        >
          <span>Scroll</span>
          <ArrowDown size={13} className="animate-bounce" />
        </a>
      </section>

      {/* 2. Playful Dual-Voice Buttery Lemon Editorial Ticker */}
      <div className="marquee-wrapper bg-[#E8D47C] text-[#3E121F] py-3.5 overflow-hidden border-y border-[#85701C]/25">
        <div className="marquee-track-reverse flex items-center font-serif italic text-xl md:text-2xl tracking-wide">
          {[...EDITORIAL_TICKER, ...EDITORIAL_TICKER, ...EDITORIAL_TICKER].map((phrase, idx) => (
            <span key={idx} className="inline-flex items-center shrink-0 px-8 whitespace-nowrap">
              <span>{phrase}</span>
              <span aria-hidden="true" className="ml-8 text-sm text-[#5C1D2E] not-italic">
                ✦
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* 3. Asymmetrical Editorial Featured Collections */}
      <section
        id="editorial-collections"
        className="max-w-[1360px] mx-auto px-5 md:px-10 py-20 md:py-28"
      >
        <ScrollReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="max-w-2xl">
              <p className="font-serif italic text-xl text-[#85701C] mb-1">
                Curated by mood &amp; botanical family
              </p>
              <h2 className="font-serif text-4xl md:text-6xl leading-[1.02] text-[#5C1D2E]">
                <BlurRevealText text="Featured Fragrance Worlds" />
              </h2>
            </div>
            <Link
              to="/collections"
              className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#5C1D2E] border-b border-[#5C1D2E] pb-1 hover:text-[#7B2D41] self-start md:self-end"
            >
              <span>View All Collections</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </ScrollReveal>

        {/* Row A: Wide Editorial (Floral) + Tall Moody Portrait (Woody) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 mb-7">
          <ScrollReveal className="lg:col-span-7">
            <Link
              to="/shop?family=Floral"
              className="group relative block h-full min-h-[360px] md:min-h-[440px] rounded-3xl overflow-hidden bg-[#EDE0E1] border border-[#DFCFC1] shadow-[0_12px_34px_rgba(92,29,46,0.08)]"
            >
              <img
                src="/src/assets/images/solera_floral_candle_1797888536832.jpg"
                alt="Matte ivory floral candle beside fresh rosebuds and jasmine"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#3E121F]/80 via-[#3E121F]/18 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-7 md:p-10 text-[#FBF5DA] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <span className="font-serif italic text-lg text-[#E8D47C]">01 · Botanical Petals</span>
                  <h3 className="font-serif text-4xl md:text-5xl leading-none mt-1">Floral</h3>
                  <p className="mt-2 text-sm text-[#F4ECE4]/88 max-w-sm">
                    Velvet Damask rose, night jasmine &amp; powdery iris petals.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#E8D47C] group-hover:translate-x-1 transition-transform whitespace-nowrap">
                  <span>Explore</span>
                  <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          </ScrollReveal>

          <ScrollReveal delay={80} className="lg:col-span-5">
            <Link
              to="/shop?family=Woody"
              className="group relative block h-full min-h-[360px] md:min-h-[440px] rounded-3xl overflow-hidden bg-[#3E121F] border border-[#5C1D2E] shadow-[0_12px_34px_rgba(62,18,31,0.16)]"
            >
              <img
                src="/src/assets/images/solera_woody_candle_1797888535756.jpg"
                alt="Smoked espresso glass candle with walnut lid beside cedar bark"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#2B0C15]/88 via-[#3E121F]/28 to-transparent" />
              <div className="absolute top-5 right-5 font-serif italic text-4xl text-[#E8D47C]/80">
                02
              </div>
              <div className="absolute inset-x-0 bottom-0 p-7 md:p-9 text-[#FBF5DA]">
                <p className="text-xs tracking-[0.16em] uppercase text-[#E8D47C] mb-1">
                  Evening Woods
                </p>
                <h3 className="font-serif text-4xl md:text-5xl leading-none">Woody</h3>
                <p className="mt-2 text-sm text-[#F4ECE4]/86">
                  Atlas cedarwood, Mysore sandalwood &amp; smoked vetiver bark.
                </p>
              </div>
            </Link>
          </ScrollReveal>
        </div>

        {/* Row B: Mobile Swipeable / Desktop Staggered Trio */}
        <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-5 pb-3 -mx-5 px-5 md:mx-0 md:px-0 md:pb-0 md:overflow-visible md:grid md:grid-cols-3 md:gap-7 mb-7 items-stretch">
          <ScrollReveal delay={40} className="snap-start shrink-0 w-[82vw] sm:w-[60vw] md:w-auto">
            <Link
              to="/shop?family=Citrus"
              className="group block h-full rounded-3xl overflow-hidden bg-[#FBF5DA] border border-[#E8D47C]/60 p-3 shadow-[0_10px_28px_rgba(92,29,46,0.06)] hover:-translate-y-1 transition-all duration-300"
            >
              <div className="rounded-2xl overflow-hidden">
                <SoleraImage
                  src="/src/assets/images/solera_citrus_linen_table_1797890811290.jpg"
                  alt="Amber fluted candle beside whole lemons on butter-yellow plate"
                  aspect="aspect-[4/3]"
                  className="group-hover:scale-[1.06]"
                />
              </div>
              <div className="p-4 pt-5">
                <div className="flex items-center justify-between text-xs text-[#85701C] mb-1">
                  <span className="font-serif italic text-base">03 · Bright &amp; Airy</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </div>
                <h3 className="font-serif text-3xl text-[#5C1D2E]">Fresh &amp; Citrus</h3>
                <p className="mt-1.5 text-xs text-[#7F6759] leading-relaxed">
                  Heirloom lemon peel, bergamot, eucalyptus &amp; crushed sage.
                </p>
              </div>
            </Link>
          </ScrollReveal>

          <ScrollReveal delay={100} className="snap-start shrink-0 w-[82vw] sm:w-[60vw] md:w-auto">
            <Link
              to="/shop?family=Gourmand"
              className="group block h-full rounded-3xl overflow-hidden bg-[#FAF5F0] border border-[#DFCFC1] p-3 md:mt-5 shadow-[0_10px_28px_rgba(92,29,46,0.06)] hover:-translate-y-1 transition-all duration-300"
            >
              <div className="rounded-2xl overflow-hidden">
                <SoleraImage
                  src="/src/assets/images/solera_gourmand_citrus_1797888537401.jpg"
                  alt="Champagne ribbed glass candle with vanilla pods and dried blood orange"
                  aspect="aspect-[4/3]"
                  className="group-hover:scale-[1.06]"
                />
              </div>
              <div className="p-4 pt-5">
                <div className="flex items-center justify-between text-xs text-[#85701C] mb-1">
                  <span className="font-serif italic text-base">04 · Warm Comfort</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </div>
                <h3 className="font-serif text-3xl text-[#5C1D2E]">Sweet &amp; Gourmand</h3>
                <p className="mt-1.5 text-xs text-[#7F6759] leading-relaxed">
                  Madagascar vanilla bean, roasted fig, tonka &amp; spiced chai.
                </p>
              </div>
            </Link>
          </ScrollReveal>

          <ScrollReveal delay={160} className="snap-start shrink-0 w-[82vw] sm:w-[60vw] md:w-auto">
            <Link
              to="/shop?mood=Relax"
              className="group relative block h-full min-h-[340px] rounded-3xl overflow-hidden bg-[#5C1D2E] border border-[#5C1D2E] shadow-[0_12px_32px_rgba(92,29,46,0.14)] hover:-translate-y-1 transition-all duration-300"
            >
              <img
                src="/src/assets/images/solera_floating_flame_1797889396073.jpg"
                alt="Vertical ribbed burgundy glass candle flame glowing"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#3E121F]/90 via-[#5C1D2E]/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-[#FBF5DA]">
                <span className="font-serif italic text-base text-[#E8D47C]">05 · Slow Rituals</span>
                <h3 className="font-serif text-3xl leading-tight mt-0.5">
                  Relaxation &amp; Self-Care
                </h3>
                <p className="mt-1.5 text-xs text-[#F4ECE4]/85">
                  Lavender, Roman chamomile, palo santo &amp; bedtime stillness.
                </p>
              </div>
            </Link>
          </ScrollReveal>
        </div>

        {/* Row C: Full-Width Split Luxury Gifting & Seasonal Edition */}
        <ScrollReveal>
          <div className="rounded-3xl overflow-hidden bg-[#FAF5F0] border border-[#DFCFC1] grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-[0_12px_36px_rgba(92,29,46,0.07)]">
            <div className="lg:col-span-6 p-8 md:p-12 flex flex-col justify-center">
              <span className="font-serif italic text-xl text-[#85701C]">
                06 · Atelier Releases &amp; Gifting
              </span>
              <h3 className="mt-1 font-serif text-4xl md:text-5xl text-[#5C1D2E] leading-[1.05]">
                Seasonal &amp; Limited Edition
              </h3>
              <p className="mt-4 text-sm md:text-base text-[#7F6759] leading-relaxed max-w-md">
                Small-batch seasonal pours nestled in textured linen coffrets, finished with deep burgundy silk ribbon, antique brass tools, and hand-pressed wax seals.
              </p>
              <div className="mt-7">
                <MagneticLink
                  to="/collections/gifting-moments"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#5C1D2E] text-[#FBF5DA] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#3E121F] btn-squeeze transition-colors"
                >
                  <span>Shop Limited &amp; Gift Sets</span>
                  <ArrowRight size={14} />
                </MagneticLink>
              </div>
            </div>
            <div className="lg:col-span-6">
              <SoleraImage
                src="/src/assets/images/solera_ribbon_gift_flatlay_1797890812144.jpg"
                alt="Luxury linen gift box tied with burgundy silk ribbon, dried lemon slices, rose petals, and antique brass scissors"
                aspect="aspect-[4/3] lg:h-full"
              />
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* Reference 1 Editorial Statement: Deep Burgundy, Oversized Cream Type & Sculptural Candle */}
      <section className="relative overflow-hidden bg-[#3E121F] text-[#FBF5DA] py-20 md:py-28 px-5 md:px-10 paper-grain-dark">
        <AmbientAura tone="dark" />
        <div className="relative z-10 max-w-[1320px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 text-center lg:text-left">
            <p className="text-xs tracking-[0.24em] uppercase text-[#E8D47C] mb-4 inline-flex items-center gap-2">
              <span aria-hidden="true">✦</span>
              <span>Sculptural Botanical Fragrance</span>
              <span aria-hidden="true">✦</span>
            </p>
            <h2 className="font-serif text-[clamp(3.6rem,8.4vw,7.4rem)] leading-[0.88] tracking-[-0.02em] text-[#FBF5DA]">
              <BlurRevealText text="Quiet" />{' '}
              <span className="italic text-[#E8D47C]">
                <BlurRevealText text="Fire." />
              </span>
            </h2>
            <p className="mt-6 font-serif italic text-xl md:text-2xl text-[#F4ECE4]/86 max-w-lg mx-auto lg:mx-0">
              Hand-poured wax vessels shaped to hold warmth, floral shadow, and calm long after dusk.
            </p>
          </div>
          <div className="lg:col-span-5 flex justify-center lg:justify-end relative">
            <div className="relative w-60 sm:w-72 md:w-80">
              <div className="rounded-t-full rounded-b-[28px] overflow-hidden border border-[#E8D47C]/45 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
                <SoleraImage
                  src="/src/assets/images/solera_floating_flame_1797889396073.jpg"
                  alt="Sculptural ribbed burgundy glass candle softly lit against deep shadow"
                  aspect="aspect-[3/4]"
                  className="candle-ken-burns"
                />
              </div>
              <span
                aria-hidden="true"
                className="hidden sm:flex wax-seal-disk absolute -bottom-4 -left-6 h-16 w-16 rounded-full bg-[#E8D47C] text-[#3E121F] items-center justify-center font-serif italic text-xs font-semibold -rotate-12"
              >
                55 hrs
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Featured Products — Spotlight + Curated Grid */}
      <section className="bg-[#FAF5F0] border-y border-[#DFCFC1] py-20 md:py-28">
        <div className="max-w-[1360px] mx-auto px-5 md:px-10">
          <ScrollReveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
              <div>
                <p className="font-serif italic text-xl text-[#85701C] mb-1">
                  Most loved in the studio
                </p>
                <h2 className="font-serif text-4xl md:text-6xl leading-[1.02] text-[#5C1D2E]">
                  Signature Pours
                </h2>
              </div>
              <Link
                to="/shop"
                className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.12em] uppercase text-[#5C1D2E] border-b border-[#5C1D2E] pb-1 hover:text-[#7B2D41] self-start sm:self-end"
              >
                <span>Shop All 24 Candles</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </ScrollReveal>

          {loadingBestsellers ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="rounded-2xl overflow-hidden border border-[#DFCFC1]">
                  <div className="aspect-[4/3] shimmer-bg" />
                  <div className="p-5 space-y-2.5 bg-[#FAF5F0]">
                    <div className="h-3 w-1/3 rounded shimmer-bg" />
                    <div className="h-5 w-2/3 rounded shimmer-bg" />
                    <div className="h-3 w-full rounded shimmer-bg" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Hero Bestseller Feature Split */}
              {spotlight && (
                <ScrollReveal className="mb-10">
                  <div className="rounded-3xl overflow-hidden bg-[#F4ECE4] border border-[#DFCFC1] grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-[0_14px_38px_rgba(92,29,46,0.08)]">
                    <Link
                      to={`/product/${spotlight.slug}`}
                      className="lg:col-span-6 block overflow-hidden group"
                    >
                      <SoleraImage
                        src={spotlight.images?.[0]?.image_url}
                        alt={spotlight.name}
                        aspect="aspect-[4/3] lg:h-full"
                        className="group-hover:scale-[1.05]"
                      />
                    </Link>
                    <div className="lg:col-span-6 p-7 md:p-11 flex flex-col justify-center relative">
                      {/* Reference 2 inspired handwritten annotation & curved SVG arrow */}
                      <div
                        aria-hidden="true"
                        className="hidden sm:flex items-center gap-2 text-[#85701C] mb-2"
                      >
                        <svg width="42" height="22" viewBox="0 0 42 22" fill="none" className="shrink-0">
                          <path
                            d="M40 5C28 2 14 7 4 17M4 17L12 16M4 17L5 9"
                            stroke="currentColor"
                            strokeWidth="1.35"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span className="font-serif italic text-base">
                          our most-loved evening pour
                        </span>
                      </div>
                      <p className="font-serif italic text-lg text-[#85701C]">
                        Studio Spotlight · {spotlight.fragrance_family} · {spotlight.burn_time}
                      </p>
                      <Link to={`/product/${spotlight.slug}`}>
                        <h3 className="mt-1 font-serif text-4xl md:text-5xl text-[#5C1D2E] hover:text-[#7B2D41] transition-colors leading-[1.06]">
                          {spotlight.name}
                        </h3>
                      </Link>
                      <p className="mt-4 text-sm md:text-base text-[#7F6759] leading-relaxed max-w-md">
                        {spotlight.short_description}
                      </p>
                      <div className="mt-5 pt-4 border-t border-[#DFCFC1] grid grid-cols-3 gap-3 text-xs">
                        <div>
                          <span className="text-[#85701C] uppercase tracking-wider block">Top</span>
                          <span className="text-[#5C1D2E]">{spotlight.top_notes}</span>
                        </div>
                        <div>
                          <span className="text-[#85701C] uppercase tracking-wider block">Heart</span>
                          <span className="text-[#5C1D2E]">{spotlight.middle_notes}</span>
                        </div>
                        <div>
                          <span className="text-[#85701C] uppercase tracking-wider block">Base</span>
                          <span className="text-[#5C1D2E]">{spotlight.base_notes}</span>
                        </div>
                      </div>
                      <div className="mt-7 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={(e) =>
                            void addToCart(spotlight, spotlightVariant?.id, 1, true, e.currentTarget)
                          }
                          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#5C1D2E] text-[#FBF5DA] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#3E121F] btn-squeeze cursor-pointer"
                        >
                          <ShoppingBag size={14} />
                          <span>Add to Bag · {formatINR(spotlightVariant?.price ?? spotlight.price)}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleWishlist(spotlight)}
                          aria-label={`Save ${spotlight.name} to wishlist`}
                          className="h-11 w-11 rounded-full border border-[#DFCFC1] bg-[#FAF5F0] flex items-center justify-center text-[#5C1D2E] hover:border-[#5C1D2E] btn-squeeze cursor-pointer"
                        >
                          <Heart
                            size={17}
                            className={wishlistIds.has(spotlight.id) ? 'fill-[#5C1D2E]' : ''}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {gridBestsellers.map((prod, idx) => (
                  <ScrollReveal key={prod.id} delay={idx * 55}>
                    <ProductCard product={prod} />
                  </ScrollReveal>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* 5. Pinterest-Inspired Scrapbook Mood Boards ("A Mood You Can Feel") */}
      <MoodBoardSection />

      {/* Reference 3 Inspired: Warm Spring & Summer Seasonal Living Edit */}
      <section className="max-w-[1360px] mx-auto px-5 md:px-10 py-20 md:py-24">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-serif italic text-xl text-[#85701C] mb-1">
                Sunlit windows &amp; open linen
              </p>
              <h2 className="font-serif text-4xl md:text-5xl text-[#5C1D2E]">
                Spring &amp; Summer Living
              </h2>
            </div>
            <Link
              to="/shop?family=Citrus"
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.12em] uppercase text-[#5C1D2E] border-b border-[#5C1D2E] pb-1 self-start sm:self-end"
            >
              <span>Shop Warm-Weather Scents</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </ScrollReveal>

        <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-5 pb-3 -mx-5 px-5 md:mx-0 md:px-0 md:pb-0 md:overflow-visible md:grid md:grid-cols-3 md:gap-7">
          {[
            {
              title: 'Sun-Drenched Citrus',
              note: 'Heirloom lemon peel & crisp linen',
              src: '/src/assets/images/solera_citrus_linen_table_1797890811290.jpg',
              alt: 'Amber candle beside heirloom lemons on butter-yellow plate in morning light',
              to: '/shop?family=Citrus',
            },
            {
              title: 'Courtyard Botanicals',
              note: 'Eucalyptus leaf & crushed garden sage',
              src: '/src/assets/images/solera_fresh_botanical_1797888537589.jpg',
              alt: 'Frosted sage glass candle surrounded by eucalyptus sprigs',
              to: '/shop?family=Fresh',
            },
            {
              title: 'Golden Hour Arch',
              note: 'Burgundy glass & warm musk stoneware',
              src: '/src/assets/images/solera_arch_hero_1797890811033.jpg',
              alt: 'Deep burgundy glass candle with lemon branch inside warm plaster arch',
              to: '/shop?mood=Refresh',
            },
          ].map((item, idx) => (
            <Link
              key={item.title}
              to={item.to}
              className="snap-start shrink-0 w-[82vw] sm:w-[60vw] md:w-auto group rounded-3xl overflow-hidden bg-[#FAF5F0] border border-[#DFCFC1] p-3 shadow-[0_10px_28px_rgba(92,29,46,0.06)] hover:-translate-y-1 transition-all duration-300"
            >
              <div className="rounded-2xl overflow-hidden">
                <SoleraImage
                  src={item.src}
                  alt={item.alt}
                  aspect="aspect-[4/3]"
                  className="group-hover:scale-[1.06]"
                />
              </div>
              <div className="px-2 pt-4 pb-2 flex items-end justify-between gap-2">
                <div>
                  <p className="font-serif italic text-sm text-[#85701C]">
                    0{idx + 1} · {item.note}
                  </p>
                  <h3 className="font-serif text-2xl md:text-3xl text-[#5C1D2E] mt-0.5">
                    {item.title}
                  </h3>
                </div>
                <ArrowRight size={15} className="text-[#5C1D2E] shrink-0 group-hover:translate-x-1 transition-transform mb-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 6. Dramatic Dark-Burgundy Interactive Scent Finder Invitation */}
      <section className="relative overflow-hidden bg-[#3E121F] text-[#FBF5DA] py-24 md:py-28 px-5 md:px-10 paper-grain-dark">
        <AmbientAura tone="dark" />
        <div className="relative z-10 max-w-[1260px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <p className="font-serif italic text-xl text-[#E8D47C] mb-2">
              A seven-step discovery journey
            </p>
            <h2 className="font-serif text-4xl md:text-6xl leading-[1.02]">
              <BlurRevealText text="Find the scent meant for your quietest hours." />
            </h2>
            <p className="mt-5 text-sm md:text-base text-[#F4ECE4]/86 max-w-lg leading-relaxed">
              Choose the mood, botanical family, time of day, room scale, and vessel silhouette that speak to you—we’ll compose your personal candle edit in moments.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <MagneticLink
                to="/scent-finder"
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[#E8D47C] text-[#3E121F] text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#FBF5DA] btn-squeeze transition-colors"
              >
                <span>Begin Scent Finder</span>
                <ArrowRight size={14} />
              </MagneticLink>
              <span className="font-serif italic text-lg text-[#CBB5A4]">
                Takes under 60 seconds
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[300px] sm:min-h-[370px] flex items-center justify-center">
            <div className="w-[70%] bg-[#FFFDF9] p-2.5 pb-6 rounded-md shadow-[0_22px_50px_rgba(12,2,6,0.45)] -rotate-3 hover:rotate-0 transition-transform duration-500 z-10">
              <SoleraImage
                src="/src/assets/images/solera_fresh_botanical_1797888537589.jpg"
                alt="Frosted botanical candle vessel with eucalyptus"
                aspect="aspect-[4/3]"
                className="rounded-xs"
              />
              <p className="mt-2 font-serif italic text-xs text-[#5C1D2E] text-center">
                Fresh, herbal, effortless
              </p>
            </div>
            <div className="hidden sm:block w-[46%] bg-[#FFFDF9] p-2 pb-5 rounded-md shadow-[0_18px_40px_rgba(12,2,6,0.5)] rotate-6 absolute right-0 bottom-0 float-slow-alt z-20">
              <SoleraImage
                src="/src/assets/images/solera_cozy_corner_1797890413244.jpg"
                alt="Cozy reading corner candle on travertine"
                aspect="aspect-[4/3]"
                className="rounded-xs"
              />
              <p className="mt-1.5 font-serif italic text-[11px] text-[#5C1D2E] text-center">
                Warm musk &amp; linen
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. "Little Notes of Love" Horizontal Sliding Reviews Carousel (max 7 real reviews) */}
      {reviews.length > 0 && (
        <section className="max-w-[1360px] mx-auto px-5 md:px-10 py-20 md:py-28">
          <ReviewsCarousel
            reviews={reviews}
            heading="Little Notes of Love"
            kicker="Approved impressions & studio tasting notes"
            showViewAll
            compact
          />
        </section>
      )}

      {/* 8. Crafted by Hand Story Teaser + Asymmetric Gallery Collage */}
      <section className="bg-[#FAF5F0] border-y border-[#DFCFC1] py-20 md:py-28">
        <div className="max-w-[1360px] mx-auto px-5 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <ScrollReveal className="lg:col-span-5">
            <p className="font-serif italic text-xl text-[#85701C] mb-1">
              From our studio table
            </p>
            <h2 className="font-serif text-4xl md:text-5xl leading-[1.06] text-[#5C1D2E]">
              Warm burgundy shadows, powdered musk, and sunlit lemon zest.
            </h2>
            <p className="mt-5 text-sm md:text-base text-[#7F6759] leading-relaxed">
              Every SOLÉRA vessel is hand-poured in small batches using pure soy and coconut wax, unbleached cotton wicks, and fine botanical fragrance oils designed to turn everyday corners into quiet rituals.
            </p>
            <div className="mt-8 grid grid-cols-3 gap-6 pt-6 border-t border-[#DFCFC1]">
              <div>
                <p className="font-serif text-3xl text-[#5C1D2E]">
                  <CountUp end={55} suffix=" hrs" />
                </p>
                <p className="text-xs text-[#7F6759] mt-0.5">Clean burn time</p>
              </div>
              <div>
                <p className="font-serif text-3xl text-[#5C1D2E]">
                  <CountUp end={100} suffix="%" />
                </p>
                <p className="text-xs text-[#7F6759] mt-0.5">Soy &amp; coconut</p>
              </div>
              <div>
                <p className="font-serif text-3xl text-[#5C1D2E]">
                  <CountUp end={24} />
                </p>
                <p className="text-xs text-[#7F6759] mt-0.5">Signature scents</p>
              </div>
            </div>
            <Link
              to="/about"
              className="mt-8 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#5C1D2E] border-b border-[#5C1D2E] pb-1 hover:text-[#7B2D41]"
            >
              <span>Read Our Story</span>
              <ArrowRight size={13} />
            </Link>
          </ScrollReveal>

          <ScrollReveal delay={100} className="lg:col-span-7">
            <div className="grid grid-cols-2 gap-4 md:gap-5 items-center">
              <div className="space-y-4 md:space-y-5">
                <div className="rounded-2xl overflow-hidden border border-[#DFCFC1] shadow-[0_10px_28px_rgba(92,29,46,0.08)]">
                  <SoleraImage
                    src="/src/assets/images/solera_wax_texture_macro_1797890412938.jpg"
                    alt="Swirled soy wax and antique brass pouring pitcher"
                    aspect="aspect-[4/3]"
                  />
                </div>
                <div className="rounded-2xl overflow-hidden border border-[#DFCFC1] shadow-[0_10px_28px_rgba(92,29,46,0.08)]">
                  <SoleraImage
                    src="/src/assets/images/solera_flatlay_ingredients_1797890412971.jpg"
                    alt="Botanical flat-lay with dried lemon slices and roses"
                    aspect="aspect-square"
                  />
                </div>
              </div>
              <div className="space-y-4 md:space-y-5 pt-6 md:pt-12">
                <div className="rounded-2xl overflow-hidden border border-[#DFCFC1] shadow-[0_10px_28px_rgba(92,29,46,0.08)]">
                  <SoleraImage
                    src="/src/assets/images/solera_matchsticks_ritual_1797890812754.jpg"
                    alt="Apothecary jar of wooden matches and brass snuffer"
                    aspect="aspect-square"
                  />
                </div>
                <div className="rounded-2xl overflow-hidden border border-[#DFCFC1] shadow-[0_10px_28px_rgba(92,29,46,0.08)]">
                  <SoleraImage
                    src="/src/assets/images/solera_ribbon_gift_flatlay_1797890812144.jpg"
                    alt="Burgundy silk ribbon wrapped linen gift box"
                    aspect="aspect-[4/3]"
                  />
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 9. Newsletter Band */}
      <section className="relative overflow-hidden bg-[#EDE0E1]/70 border-b border-[#DFCFC1] py-20 px-5 md:px-10 paper-grain">
        <div className="max-w-xl mx-auto text-center">
          <p className="font-serif italic text-xl text-[#85701C] mb-1">
            The Journal
          </p>
          <h2 className="font-serif text-4xl md:text-5xl text-[#5C1D2E]">
            Quiet notes from our studio
          </h2>
          <p className="mt-3 text-sm md:text-base text-[#7F6759]">
            Receive seasonal small-batch invitations, candle care notes, and first looks at limited burgundy editions.
          </p>
          {subscribed ? (
            <div className="mt-7 inline-flex items-center gap-3 px-6 py-3.5 rounded-full bg-[#FAF5F0] border border-[#DFCFC1] shadow-xs">
              <SuccessTick size={30} />
              <span className="text-sm text-[#5C1D2E]">Thank you for joining the SOLÉRA journal.</span>
            </div>
          ) : (
            <form onSubmit={handleNewsletterSubmit} className="mt-7 flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address"
                className="flex-1 rounded-full bg-[#FFFFFF] border border-[#DFCFC1] px-5 py-3.5 text-sm text-[#5C1D2E] placeholder:text-[#A99080] focus:border-[#5C1D2E] focus:outline-none"
              />
              <button
                type="submit"
                disabled={joining}
                className="px-8 py-3.5 rounded-full bg-[#5C1D2E] text-[#FBF5DA] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#3E121F] btn-squeeze cursor-pointer whitespace-nowrap"
              >
                {joining ? 'Joining...' : 'Subscribe'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
