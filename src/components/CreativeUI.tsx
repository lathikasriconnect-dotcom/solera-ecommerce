import React, { useEffect, useRef, useState } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '../lib/format.ts';

/**
 * React Bits–inspired editorial blur-to-crisp word reveal.
 * Renders cleanly with prefers-reduced-motion fallback.
 */
export function BlurRevealText({
  text,
  className = '',
  wordDelay = 65,
  immediate = false,
}: {
  text: string;
  className?: string;
  wordDelay?: number;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(immediate);

  useEffect(() => {
    if (immediate) {
      setVisible(true);
      return;
    }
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
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate]);

  const words = text.split(' ');

  return (
    <span ref={ref} className={cn('inline', className)}>
      {words.map((word, idx) => (
        <React.Fragment key={`${word}-${idx}`}>
          <span
            className={cn('blur-reveal-word', visible && 'is-visible')}
            style={visible ? { animationDelay: `${idx * wordDelay}ms` } : undefined}
          >
            {word}
          </span>
          {idx < words.length - 1 ? ' ' : ''}
        </React.Fragment>
      ))}
    </span>
  );
}

/**
 * Subtle magnetic cursor attraction for primary luxury CTAs.
 * Active only on fine-pointer desktop devices and respects reduced motion.
 */
function useMagneticOffset(strength = 0.2, maxPx = 6) {
  const ref = useRef<HTMLElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const canMagnet = useRef(false);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    canMagnet.current = finePointer && !reduced;
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!canMagnet.current || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    setOffset({
      x: Math.max(-maxPx, Math.min(maxPx, dx * strength)),
      y: Math.max(-maxPx, Math.min(maxPx, dy * strength)),
    });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  return {
    ref,
    style:
      offset.x === 0 && offset.y === 0
        ? undefined
        : { transform: `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)` },
    onMouseMove: handleMouseMove,
    onMouseLeave: handleMouseLeave,
  };
}

export function MagneticLink({
  className,
  children,
  strength = 0.2,
  ...rest
}: LinkProps & { strength?: number }) {
  const mag = useMagneticOffset(strength);
  return (
    <Link
      {...rest}
      ref={mag.ref as React.Ref<HTMLAnchorElement>}
      style={{ ...rest.style, ...mag.style }}
      onMouseMove={(e) => {
        mag.onMouseMove(e);
        rest.onMouseMove?.(e);
      }}
      onMouseLeave={(e) => {
        mag.onMouseLeave();
        rest.onMouseLeave?.(e);
      }}
      className={cn(
        'transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform',
        className
      )}
    >
      {children}
    </Link>
  );
}

export function MagneticButton({
  className,
  children,
  strength = 0.2,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { strength?: number }) {
  const mag = useMagneticOffset(strength);
  return (
    <button
      {...rest}
      ref={mag.ref as React.Ref<HTMLButtonElement>}
      style={{ ...rest.style, ...mag.style }}
      onMouseMove={(e) => {
        mag.onMouseMove(e);
        rest.onMouseMove?.(e);
      }}
      onMouseLeave={(e) => {
        mag.onMouseLeave();
        rest.onMouseLeave?.(e);
      }}
      className={cn(
        'transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform',
        className
      )}
    >
      {children}
    </button>
  );
}

/**
 * Watermelon UI & React Bits–inspired spotlight surface card.
 * Tracks cursor position with a delicate warm lemon-musk glow.
 */
export function SpotlightCard({
  children,
  className = '',
  glowColor = 'rgba(232, 212, 124, 0.20)',
}: {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
}) {
  const [pos, setPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={cn('relative overflow-hidden', className)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px transition-opacity duration-300 z-10"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(380px circle at ${pos.x}px ${pos.y}px, ${glowColor}, transparent 65%)`,
        }}
      />
      <div className="relative z-0 h-full">{children}</div>
    </div>
  );
}

/**
 * Quiet, organic ambient burgundy & lemon light field for section depth.
 */
export function AmbientAura({
  tone = 'light',
  className = '',
}: {
  tone?: 'light' | 'dark';
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
    >
      <div
        className={cn(
          'aura-drift absolute -top-24 -right-24 w-80 h-80 rounded-full blur-3xl',
          tone === 'dark' ? 'bg-[#E8D47C]/12' : 'bg-[#E8D47C]/22'
        )}
      />
      <div
        className={cn(
          'aura-drift-alt absolute -bottom-28 -left-24 w-96 h-96 rounded-full blur-3xl',
          tone === 'dark' ? 'bg-[#7B2D41]/28' : 'bg-[#EDE0E1]/75'
        )}
      />
    </div>
  );
}
