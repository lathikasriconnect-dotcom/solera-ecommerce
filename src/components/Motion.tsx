import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../lib/format.ts';

/**
 * Scroll-reveal wrapper using IntersectionObserver.
 * Falls back cleanly to visible under prefers-reduced-motion.
 */
export function ScrollReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn('reveal-base', visible && 'reveal-visible', className)}
    >
      {children}
    </div>
  );
}

/**
 * Count-up numeric animation for editorial stats.
 */
export function CountUp({
  end,
  prefix = '',
  suffix = '',
  duration = 1100,
}: {
  end: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  const startedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(end);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          const start = performance.now();
          const tick = (now: number) => {
            const elapsed = now - start;
            const progress = Math.min(1, elapsed / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(Math.round(end * eased));
            if (progress < 1) {
              requestAnimationFrame(tick);
            }
          };
          requestAnimationFrame(tick);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [end, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {value.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}

/**
 * Instant animated success checkmark tick for forms.
 */
export function SuccessTick({
  size = 44,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <circle
        cx="20"
        cy="20"
        r="16"
        stroke="#5C1D2E"
        strokeWidth="1.6"
        fill="#FBF5DA"
        className="tick-circle"
      />
      <path
        d="M13 20.5L17.8 25.2L27.5 15.2"
        stroke="#5C1D2E"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="tick-check"
      />
    </svg>
  );
}

/**
 * Smooth sliding underline tab bar.
 */
export function SlidingTabs({
  tabs,
  activeKey,
  onChange,
  className = '',
}: {
  tabs: { key: string; label: string }[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  useLayoutEffect(() => {
    const activeBtn = btnRefs.current[activeKey];
    const container = containerRef.current;
    if (!activeBtn || !container) return;
    const cRect = container.getBoundingClientRect();
    const bRect = activeBtn.getBoundingClientRect();
    setIndicator({
      left: bRect.left - cRect.left + container.scrollLeft,
      width: bRect.width,
    });
  }, [activeKey, tabs]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      className={cn(
        'relative flex items-center gap-6 border-b border-[#DFCFC1] overflow-x-auto no-scrollbar',
        className
      )}
    >
      {tabs.map((tab) => {
        const active = tab.key === activeKey;
        return (
          <button
            key={tab.key}
            ref={(el) => {
              btnRefs.current[tab.key] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.key)}
            className={cn(
              'py-3 text-xs tracking-[0.08em] uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer',
              active
                ? 'text-[#5C1D2E] font-semibold'
                : 'text-[#7F6759] hover:text-[#5C1D2E]'
            )}
          >
            {tab.label}
          </button>
        );
      })}
      <span
        aria-hidden="true"
        style={{
          transform: `translateX(${indicator.left}px)`,
          width: `${indicator.width}px`,
        }}
        className="absolute bottom-0 left-0 h-[2px] bg-[#5C1D2E] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
      />
    </div>
  );
}

/**
 * Floating ambient looping candle video.
 * Muted autoplay, continuous looping, NO visible playback controls,
 * elegant arched editorial frame, and graceful fallback to the living-flame photo
 * when `/public/media/solera-candle-loop.mp4` (or `.webm`) has not been supplied yet.
 */
export function FloatingCandleVideo({
  hidden = false,
  liftOnMobile = false,
}: {
  hidden?: boolean;
  liftOnMobile?: boolean;
}) {
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || videoFailed) return;
    v.play().catch(() => setVideoFailed(true));
  }, [videoFailed]);

  if (hidden) return null;

  return (
    <aside
      aria-label="Ambient evening candlelight"
      className={cn(
        'fixed left-3 sm:left-5 sm:bottom-5 z-30 w-16 sm:w-24 md:w-28 rounded-t-full rounded-b-[16px] sm:rounded-b-[18px] overflow-hidden bg-[#3E121F] border border-[#E8D47C]/50 shadow-[0_14px_34px_rgba(62,18,31,0.34)] pointer-events-none select-none transition-all duration-300',
        liftOnMobile ? 'bottom-20' : 'bottom-3'
      )}
    >
      <div className="relative aspect-[3/4] overflow-hidden">
        {!videoFailed ? (
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster="/src/assets/images/solera_floating_flame_1797889396073.jpg"
            onError={() => setVideoFailed(true)}
            className="w-full h-full object-cover"
          >
            <source src="/media/solera-candle-loop.webm" type="video/webm" />
            <source src="/media/solera-candle-loop.mp4" type="video/mp4" onError={() => setVideoFailed(true)} />
          </video>
        ) : (
          <img
            src="/src/assets/images/solera_floating_flame_1797889396073.jpg"
            alt="Glowing burgundy scented candle flame"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover candle-ken-burns"
          />
        )}

        {/* Warm animated flickering lemon-gold candlelight halo */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(232,212,124,0.48)_0%,rgba(92,29,46,0.08)_46%,rgba(62,18,31,0.42)_100%)] candle-glow-pulse"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#3E121F]/60 via-transparent to-transparent"
        />
      </div>
    </aside>
  );
}
