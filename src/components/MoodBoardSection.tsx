import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ScrollReveal, SlidingTabs } from './Motion.tsx';
import { AmbientAura, BlurRevealText, MagneticLink, SpotlightCard } from './CreativeUI.tsx';
import { SoleraImage } from './SoleraUI.tsx';
import { cn } from '../lib/format.ts';

interface MoodSwatch {
  name: string;
  hex: string;
}

interface MoodBoardItem {
  id: string;
  number: string;
  title: string;
  handwrittenNote: string;
  stampLabel: string;
  tagline: string;
  quote: string;
  textureNote: string;
  notes: string[];
  swatches: MoodSwatch[];
  collectionLabel: string;
  collectionHref: string;
  primaryImage: { src: string; alt: string; caption: string };
  secondaryImage: { src: string; alt: string; caption: string };
  detailImage: { src: string; alt: string; caption: string };
  cardBg: string;
  tapeClass: string;
  tiltClass: string;
}

const MOOD_BOARDS: MoodBoardItem[] = [
  {
    id: 'slow-mornings',
    number: '01',
    title: 'Slow Mornings',
    handwrittenNote: 'for sunlit linen & unhurried pages',
    stampLabel: '8 AM',
    tagline: 'Open curtains, warm travertine & heirloom lemon peel',
    quote: 'Start before the noise—warm stoneware, quiet sketchbook pages, and a bright ribbon of lemon zest drifting across striped window light.',
    textureNote: 'Muslin Curtains · Butter-Yellow Ceramic · Travertine',
    notes: ['Lemon Peel', 'Eucalyptus Leaf', 'White Tea'],
    swatches: [
      { name: 'Morning Linen', hex: '#FAF5F0' },
      { name: 'Butter Lemon', hex: '#FBF5DA' },
      { name: 'Heirloom Zest', hex: '#E8D47C' },
      { name: 'Olive Leaf', hex: '#8F967B' },
    ],
    collectionLabel: 'Shop Morning & Refresh',
    collectionHref: '/shop?mood=Refresh',
    primaryImage: {
      src: '/src/assets/images/solera_citrus_linen_table_1797890811290.jpg',
      alt: 'Sun-drenched morning table with amber fluted candle, heirloom lemons on butter-yellow plate, and open linen sketchbook',
      caption: 'Morning light & whole lemons',
    },
    secondaryImage: {
      src: '/src/assets/images/solera_flatlay_ingredients_1797890412971.jpg',
      alt: 'Overhead flat-lay of dried lemon slices, soy wax flakes, roses, and brass wick trimmer on linen',
      caption: 'Citrus peel & wax study',
    },
    detailImage: {
      src: '/src/assets/images/solera_hero_editorial_1797888536382.jpg',
      alt: 'Fluted ivory ceramic candle resting on warm travertine stone',
      caption: 'Quiet fluted stoneware',
    },
    cardBg: 'bg-[#FBF7EE]',
    tapeClass: '-rotate-3 left-6',
    tiltClass: 'lg:-rotate-[1deg]',
  },
  {
    id: 'romantic-evenings',
    number: '02',
    title: 'Romantic Evenings',
    handwrittenNote: 'after dusk, velvet & wine glass',
    stampLabel: '9 PM',
    tagline: 'Deep burgundy shadow, Damask roses & flickering brass',
    quote: 'When daylight turns to wine, smoked glass catches the flicker of a wooden matchstick and petals linger across warm musk linen.',
    textureNote: 'Burgundy Glass · Silk Ribbon · Antique Brass',
    notes: ['Burgundy Rose', 'Night Jasmine', 'Soft Musk'],
    swatches: [
      { name: 'Burgundy Deep', hex: '#3E121F' },
      { name: 'Velvet Wine', hex: '#5C1D2E' },
      { name: 'Petal Mist', hex: '#EDE0E1' },
      { name: 'Candle Gold', hex: '#E8D47C' },
    ],
    collectionLabel: 'Shop Romance Edit',
    collectionHref: '/shop?mood=Romance',
    primaryImage: {
      src: '/src/assets/images/solera_matchsticks_ritual_1797890812754.jpg',
      alt: 'Burgundy glass candle glowing beside clear apothecary jar of wooden matchsticks and brass snuffer on musk cloth',
      caption: 'The first strike at dusk',
    },
    secondaryImage: {
      src: '/src/assets/images/solera_floral_candle_1797888536832.jpg',
      alt: 'Matte ivory floral scented candle beside fresh rosebuds and jasmine blooms',
      caption: 'Damask rose & jasmine',
    },
    detailImage: {
      src: '/src/assets/images/solera_floating_flame_1797889396073.jpg',
      alt: 'Warm candle flame inside ribbed burgundy glass jar',
      caption: 'Molten evening glow',
    },
    cardBg: 'bg-[#F5EBED]',
    tapeClass: 'rotate-2 right-6',
    tiltClass: 'lg:rotate-[1.1deg] lg:mt-6',
  },
  {
    id: 'sunday-reset',
    number: '03',
    title: 'Sunday Reset',
    handwrittenNote: 'clean linen & soft garden steam',
    stampLabel: 'Reset',
    tagline: 'Cleared tables, raw soy wax & crushed sage calm',
    quote: 'Folded cotton throws, quiet herbal steam, and creamy poured wax—the kind of gentle pause that resets your whole week.',
    textureNote: 'Swirled Soy Wax · Brushed Brass · Unbleached Linen',
    notes: ['Crushed Sage', 'Chamomile', 'Cedar Bark'],
    swatches: [
      { name: 'Alabaster Wax', hex: '#F4ECE4' },
      { name: 'Powdered Musk', hex: '#CBB5A4' },
      { name: 'Sage Mist', hex: '#9A9F88' },
      { name: 'Espresso Wine', hex: '#5C1D2E' },
    ],
    collectionLabel: 'Shop Focus & Reset',
    collectionHref: '/shop?mood=Focus',
    primaryImage: {
      src: '/src/assets/images/solera_wax_texture_macro_1797890412938.jpg',
      alt: 'Macro study of swirled soy wax pool, antique brass pitcher, chamomile buds, and lemon zest',
      caption: 'Small-batch botanical wax',
    },
    secondaryImage: {
      src: '/src/assets/images/solera_fresh_botanical_1797888537589.jpg',
      alt: 'Frosted botanical glass candle with eucalyptus and sage sprigs',
      caption: 'Eucalyptus & sage accord',
    },
    detailImage: {
      src: '/src/assets/images/solera_arch_hero_1797890811033.jpg',
      alt: 'Warm plaster arch with burgundy glass candle and fresh lemon branch',
      caption: 'Restored afternoon shelf',
    },
    cardBg: 'bg-[#F7F2E9]',
    tapeClass: '-rotate-2 left-8',
    tiltClass: 'lg:-rotate-[0.7deg]',
  },
  {
    id: 'cozy-corners',
    number: '04',
    title: 'Cozy Corners',
    handwrittenNote: 'for wool throws & favourite chapters',
    stampLabel: 'Cozy',
    tagline: 'Linen-bound books, smoked wood & toasted vanilla warmth',
    quote: 'Tuck into a quiet nook layered with Atlas cedar, warm stoneware, and the comforting hush of amber shadows.',
    textureNote: 'Woven Wool · Smoked Glass · Walnut Grain',
    notes: ['Atlas Cedar', 'Vanilla Bean', 'Sandalwood'],
    swatches: [
      { name: 'Walnut Bark', hex: '#4B2E26' },
      { name: 'Champagne Musk', hex: '#CBB5A4' },
      { name: 'Honey Amber', hex: '#B98E5E' },
      { name: 'Burgundy', hex: '#5C1D2E' },
    ],
    collectionLabel: 'Shop Unwind & Woody',
    collectionHref: '/shop?mood=Unwind',
    primaryImage: {
      src: '/src/assets/images/solera_cozy_corner_1797890413244.jpg',
      alt: 'Serene interior reading corner with ceramic candle, linen books, woven throw, and lemon blossoms',
      caption: 'Quiet reading sanctuary',
    },
    secondaryImage: {
      src: '/src/assets/images/solera_woody_candle_1797888535756.jpg',
      alt: 'Smoked dark glass candle with walnut lid beside cedar bark',
      caption: 'Smoked cedar & walnut',
    },
    detailImage: {
      src: '/src/assets/images/solera_gourmand_citrus_1797888537401.jpg',
      alt: 'Champagne ribbed glass candle with vanilla pods and dried blood orange',
      caption: 'Vanilla & amber warmth',
    },
    cardBg: 'bg-[#F3E9DF]',
    tapeClass: 'rotate-3 right-8',
    tiltClass: 'lg:rotate-[0.8deg]',
  },
  {
    id: 'fresh-beginnings',
    number: '05',
    title: 'Fresh Beginnings',
    handwrittenNote: 'bright zest, new notebooks & light',
    stampLabel: 'Citrus',
    tagline: 'Heirloom lemon, pressed botanicals & sunlit optimism',
    quote: 'Vibrant notes of blood orange, sunlit lemon peel, and crisp green leaves poured for fresh starts and open windows.',
    textureNote: 'Ribbed Glass · Dried Citrus Wheels · Cotton Paper',
    notes: ['Blood Orange', 'Heirloom Lemon', 'Bergamot'],
    swatches: [
      { name: 'Lemon Cream', hex: '#FBF5DA' },
      { name: 'Zest Gold', hex: '#E8D47C' },
      { name: 'Citrus Peel', hex: '#C98A4B' },
      { name: 'Soft Musk', hex: '#F4ECE4' },
    ],
    collectionLabel: 'Shop Fresh & Citrus',
    collectionHref: '/shop?family=Citrus',
    primaryImage: {
      src: '/src/assets/images/solera_gourmand_citrus_1797888537401.jpg',
      alt: 'Ribbed champagne glass candle surrounded by whole vanilla pods and bright citrus slices',
      caption: 'Sun-ripened citrus glow',
    },
    secondaryImage: {
      src: '/src/assets/images/solera_citrus_linen_table_1797890811290.jpg',
      alt: 'Whole lemons on butter-yellow plate beside lit amber glass candle',
      caption: 'Open-window morning',
    },
    detailImage: {
      src: '/src/assets/images/solera_flatlay_ingredients_1797890412971.jpg',
      alt: 'Botanical fragrance ingredients flat-lay on musk linen and travertine stone',
      caption: 'Pressed petal study',
    },
    cardBg: 'bg-[#FBF5DE]',
    tapeClass: '-rotate-1 left-7',
    tiltClass: 'lg:-rotate-[1.1deg] lg:mt-6',
  },
  {
    id: 'self-care-rituals',
    number: '06',
    title: 'Self-Care Rituals',
    handwrittenNote: 'wrap gently, trim the wick, breathe',
    stampLabel: 'Ritual',
    tagline: 'Burgundy silk ribbons, wax seals & unhurried gifting',
    quote: 'An intentional pause shaped by brass care tools, textured linen boxes, and keepsake vessels meant to outlive the flame.',
    textureNote: 'Silk Ribbon · Wax Seal · Ivory Linen Box',
    notes: ['Roman Chamomile', 'Damask Rose', 'Palo Santo'],
    swatches: [
      { name: 'Burgundy Silk', hex: '#5C1D2E' },
      { name: 'Rose Mist', hex: '#EDE0E1' },
      { name: 'Wax Seal Ivory', hex: '#FBF5DA' },
      { name: 'Warm Taupe', hex: '#A99080' },
    ],
    collectionLabel: 'Shop Self-Care & Gifts',
    collectionHref: '/shop?mood=Relax',
    primaryImage: {
      src: '/src/assets/images/solera_ribbon_gift_flatlay_1797890812144.jpg',
      alt: 'Luxury ivory linen gift box tied with burgundy silk ribbon, wax seal, brass scissors, and dried lemon wheels',
      caption: 'Tied in burgundy silk',
    },
    secondaryImage: {
      src: '/src/assets/images/solera_gift_set_editorial_1797888537333.jpg',
      alt: 'SOLÉRA linen gift coffret trio alongside antique brass wick trimmer',
      caption: 'The discovery coffret',
    },
    detailImage: {
      src: '/src/assets/images/solera_matchsticks_ritual_1797890812754.jpg',
      alt: 'Glass jar of long wooden matchsticks and brass candle snuffer beside lit burgundy candle',
      caption: 'Brass care essentials',
    },
    cardBg: 'bg-[#F6ECEE]',
    tapeClass: 'rotate-2 right-7',
    tiltClass: 'lg:rotate-[0.6deg]',
  },
];

const MOOD_TABS = [
  { key: 'all', label: 'All 6 Boards' },
  ...MOOD_BOARDS.map((m) => ({ key: m.id, label: m.title })),
];

/**
 * Pinterest-style scrapbook card with layered polaroids, wax-seal stamp sticker,
 * handwritten-style italic caption, masking tape, and real colour swatches.
 */
function MoodCollageCard({
  mood,
  index,
  onInspect,
}: {
  mood: MoodBoardItem;
  index: number;
  onInspect: (id: string) => void;
}) {
  return (
    <ScrollReveal delay={index * 65}>
      <SpotlightCard
        className={cn(
          'group rounded-3xl border border-[#DFCFC1] shadow-[0_12px_32px_rgba(92,29,46,0.07)] hover:shadow-[0_24px_48px_rgba(92,29,46,0.16)] hover:rotate-0 hover:-translate-y-1.5 transition-all duration-500 h-full',
          mood.cardBg,
          mood.tiltClass
        )}
      >
        <div className="p-5 sm:p-6 flex flex-col h-full relative">
          {/* Playful floating wax-seal stamp sticker */}
          <div
            aria-hidden="true"
            className="wax-seal-disk absolute -top-2 right-4 z-30 h-11 w-11 rounded-full bg-[#5C1D2E] text-[#FBF5DA] border border-[#E8D47C]/50 flex items-center justify-center font-serif italic text-xs tracking-wide rotate-12 group-hover:rotate-0 group-hover:scale-105 transition-transform duration-500"
          >
            {mood.stampLabel}
          </div>

          {/* Scrapbook 3-photo layered collage */}
          <button
            type="button"
            onClick={() => onInspect(mood.id)}
            aria-label={`Inspect ${mood.title} mood board collage`}
            className="relative w-full aspect-[5/4] mb-5 block text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5C1D2E] rounded-xl"
          >
            <span
              aria-hidden="true"
              className={cn(
                'mood-tape absolute -top-2 w-16 h-4 z-30 rounded-[2px] pointer-events-none transition-transform duration-500 group-hover:scale-105',
                mood.tapeClass
              )}
            />

            {/* Primary tilted polaroid frame */}
            <div className="absolute left-0 top-2 w-[72%] bg-[#FFFFFF] p-2 pb-5 rounded-md border border-[#DFCFC1]/90 shadow-[0_10px_26px_rgba(92,29,46,0.12)] -rotate-2 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:rotate-0 group-hover:-translate-y-1 z-10">
              <SoleraImage
                src={mood.primaryImage.src}
                alt={mood.primaryImage.alt}
                aspect="aspect-[4/3]"
                className="rounded-[2px]"
              />
              <span className="block mt-1.5 text-[11px] tracking-[0.04em] italic text-[#7F6759] truncate font-serif">
                {mood.primaryImage.caption}
              </span>
            </div>

            {/* Secondary layered photo (top right) */}
            <div className="absolute right-0 top-4 w-[44%] bg-[#FFFFFF] p-1.5 rounded-md border border-[#DFCFC1]/90 shadow-[0_10px_22px_rgba(92,29,46,0.14)] rotate-3 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:rotate-1 group-hover:translate-x-0.5 group-hover:-translate-y-1 z-20">
              <SoleraImage
                src={mood.secondaryImage.src}
                alt={mood.secondaryImage.alt}
                aspect="aspect-square"
                className="rounded-[2px]"
              />
            </div>

            {/* Detail postage-stamp frame (bottom right) */}
            <div className="postage-frame absolute right-3 bottom-0 w-[35%] rounded-[4px] -rotate-3 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:rotate-0 group-hover:translate-y-0.5 z-30">
              <SoleraImage
                src={mood.detailImage.src}
                alt={mood.detailImage.alt}
                aspect="aspect-[4/3]"
                className="rounded-[2px]"
              />
            </div>
          </button>

          {/* Handwritten-style annotation & colour swatch strip */}
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="font-serif italic text-[14px] text-[#85701C]">
              “{mood.handwrittenNote}”
            </span>
            <div className="flex items-center gap-1 shrink-0" aria-label={`${mood.title} colour palette`}>
              {mood.swatches.map((sw) => (
                <span
                  key={sw.name}
                  title={`${sw.name} (${sw.hex})`}
                  style={{ backgroundColor: sw.hex }}
                  className="w-3.5 h-3.5 rounded-full border border-[#5C1D2E]/20 shadow-xs transition-transform duration-300 group-hover:scale-110"
                />
              ))}
            </div>
          </div>

          <h3 className="font-serif text-[2rem] text-[#5C1D2E] leading-tight">
            {mood.title}
          </h3>
          <p className="mt-1 text-sm text-[#7F6759] leading-relaxed">
            {mood.tagline}
          </p>

          {/* Scent notes with subtle hover reveal feel */}
          <p className="mt-4 pt-3.5 border-t border-[#DFCFC1]/80 text-[11px] tracking-[0.08em] uppercase text-[#5C1D2E]/82">
            {mood.notes.join(' · ')}
          </p>

          <div className="mt-auto pt-4 flex items-center justify-between gap-3">
            <Link
              to={mood.collectionHref}
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.08em] uppercase text-[#5C1D2E] hover:text-[#7B2D41] border-b border-[#5C1D2E] pb-0.5 transition-colors"
            >
              <span>{mood.collectionLabel}</span>
              <ArrowRight size={12} />
            </Link>
            <button
              type="button"
              onClick={() => onInspect(mood.id)}
              className="font-serif italic text-sm text-[#85701C] hover:text-[#5C1D2E] transition-colors cursor-pointer"
            >
              Open board →
            </button>
          </div>
        </div>
      </SpotlightCard>
    </ScrollReveal>
  );
}

/**
 * Magazine-style expanded single mood board spread.
 */
function FeaturedMoodSpread({
  mood,
  onBackToAll,
}: {
  mood: MoodBoardItem;
  onBackToAll: () => void;
}) {
  return (
    <div
      key={mood.id}
      className={cn(
        'animate-fade-up rounded-3xl border border-[#DFCFC1] p-6 sm:p-10 md:p-12 shadow-[0_18px_46px_rgba(92,29,46,0.1)] relative overflow-hidden paper-grain',
        mood.cardBg
      )}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-7 relative min-h-[340px] sm:min-h-[430px] md:min-h-[470px]">
          <span
            aria-hidden="true"
            className="mood-tape absolute -top-3 left-10 w-24 h-5 z-30 -rotate-3 rounded-[2px]"
          />
          <span
            aria-hidden="true"
            className="mood-tape absolute bottom-6 right-16 w-20 h-4 z-30 rotate-6 rounded-[2px]"
          />
          <div
            aria-hidden="true"
            className="wax-seal-disk absolute top-1 left-2 sm:left-4 z-30 h-14 w-14 rounded-full bg-[#5C1D2E] text-[#FBF5DA] border border-[#E8D47C]/50 flex items-center justify-center font-serif italic text-sm -rotate-12"
          >
            {mood.stampLabel}
          </div>

          <div className="relative w-[82%] sm:w-[74%] bg-[#FFFFFF] p-3 pb-7 rounded-md border border-[#DFCFC1] shadow-[0_16px_38px_rgba(92,29,46,0.15)] -rotate-1 hover:rotate-0 transition-transform duration-500 z-10">
            <SoleraImage
              src={mood.primaryImage.src}
              alt={mood.primaryImage.alt}
              aspect="aspect-[4/3]"
              className="rounded-[2px]"
            />
            <p className="mt-2 font-serif italic text-sm text-[#7F6759]">
              {mood.primaryImage.caption} — Board {mood.number}
            </p>
          </div>

          <div className="absolute right-0 top-6 sm:top-10 w-[44%] sm:w-[39%] bg-[#FFFFFF] p-2 pb-5 rounded-md border border-[#DFCFC1] shadow-[0_14px_30px_rgba(92,29,46,0.15)] rotate-3 hover:rotate-1 hover:-translate-y-1 transition-all duration-500 z-20">
            <SoleraImage
              src={mood.secondaryImage.src}
              alt={mood.secondaryImage.alt}
              aspect="aspect-square"
              className="rounded-[2px]"
            />
            <p className="mt-1.5 font-serif italic text-[11px] text-[#7F6759] truncate">
              {mood.secondaryImage.caption}
            </p>
          </div>

          <div className="postage-frame absolute left-[46%] sm:left-[48%] bottom-0 w-[38%] sm:w-[33%] rounded-[4px] -rotate-2 hover:rotate-0 transition-transform duration-500 z-30">
            <SoleraImage
              src={mood.detailImage.src}
              alt={mood.detailImage.alt}
              aspect="aspect-[4/3]"
              className="rounded-[2px]"
            />
            <p className="mt-1 font-serif italic text-[10px] text-[#7F6759] truncate">
              {mood.detailImage.caption}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-center">
          <p className="font-serif italic text-lg text-[#85701C] mb-1">
            Board {mood.number} — “{mood.handwrittenNote}”
          </p>

          <h3 className="font-serif text-4xl sm:text-5xl text-[#5C1D2E] leading-[1.05]">
            {mood.title}
          </h3>

          <blockquote className="mt-5 font-serif italic text-xl sm:text-[1.35rem] leading-snug text-[#5C1D2E]/90">
            “{mood.quote}”
          </blockquote>

          <div className="mt-7">
            <p className="text-[10px] tracking-[0.18em] uppercase text-[#7F6759] mb-2.5">
              Curated Colour Swatches
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5">
              {mood.swatches.map((sw) => (
                <div
                  key={sw.name}
                  className="flex items-center gap-2.5 p-2 rounded-lg bg-[#FFFFFF]/80 border border-[#DFCFC1]/80"
                >
                  <span
                    style={{ backgroundColor: sw.hex }}
                    className="w-7 h-7 rounded-md border border-[#5C1D2E]/15 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#5C1D2E] truncate">{sw.name}</p>
                    <p className="text-[10px] font-mono text-[#7F6759]">{sw.hex}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#DFCFC1] space-y-2 text-xs text-[#7F6759]">
            <p>
              <span className="uppercase tracking-[0.12em] text-[#5C1D2E] font-medium mr-2">
                Textures
              </span>
              {mood.textureNote}
            </p>
            <p>
              <span className="uppercase tracking-[0.12em] text-[#5C1D2E] font-medium mr-2">
                Key Notes
              </span>
              {mood.notes.join(' · ')}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <MagneticLink
              to={mood.collectionHref}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#5C1D2E] text-[#FBF5DA] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#3E121F] btn-squeeze"
            >
              <span>{mood.collectionLabel}</span>
              <ArrowRight size={13} />
            </MagneticLink>
            <button
              type="button"
              onClick={onBackToAll}
              className="text-xs font-medium tracking-[0.1em] uppercase text-[#5C1D2E] border-b border-[#5C1D2E]/60 pb-0.5 hover:text-[#7B2D41] cursor-pointer"
            >
              All 6 Boards
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Dedicated homepage Pinterest scrapbook section: "A Mood You Can Feel"
 */
export function MoodBoardSection() {
  const [activeKey, setActiveKey] = useState<string>('all');
  const activeMood = MOOD_BOARDS.find((m) => m.id === activeKey);

  return (
    <section
      id="mood-board"
      className="relative overflow-hidden bg-[#EDE0E1]/55 border-y border-[#DFCFC1] py-20 md:py-28 paper-grain"
    >
      <AmbientAura tone="light" />

      <div className="relative z-10 max-w-[1320px] mx-auto px-5 md:px-8">
        <ScrollReveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="font-serif italic text-xl text-[#85701C] mb-1">
                Collected textures, petals &amp; quiet hours
              </p>
              <h2 className="font-serif text-4xl md:text-6xl leading-[1.02] text-[#5C1D2E]">
                <BlurRevealText text="A Mood You Can Feel" />
              </h2>
              <p className="mt-4 text-sm md:text-base text-[#7F6759] max-w-xl leading-relaxed">
                Every board gathers the candlelight, fabrics, wax studies, and botanical ingredients that define a feeling—click any board to open its palette or shop its matching scents.
              </p>
            </div>
            <Link
              to="/scent-finder"
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.12em] uppercase text-[#5C1D2E] border-b border-[#5C1D2E] pb-1 hover:text-[#7B2D41] self-start lg:self-end shrink-0"
            >
              <span>Match My Mood in 7 Steps</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </ScrollReveal>

        <div className="mb-12">
          <SlidingTabs
            tabs={MOOD_TABS}
            activeKey={activeKey}
            onChange={(key) => setActiveKey(key)}
          />
        </div>

        {activeMood ? (
          <FeaturedMoodSpread
            mood={activeMood}
            onBackToAll={() => setActiveKey('all')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-7 pb-4">
            {MOOD_BOARDS.map((mood, idx) => (
              <MoodCollageCard
                key={mood.id}
                mood={mood}
                index={idx}
                onInspect={(id) => {
                  setActiveKey(id);
                  const el = document.getElementById('mood-board');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
