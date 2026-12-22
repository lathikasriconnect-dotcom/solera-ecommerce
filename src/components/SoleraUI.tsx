import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag, Star, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { cn, formatINR } from '../lib/format.ts';
import type { Product } from '../types.ts';

export function SoleraLogo({
  className = '',
  light = false,
}: {
  className?: string;
  light?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 font-serif tracking-[0.22em] font-medium whitespace-nowrap shrink-0',
        light ? 'text-[#FBF5DA]' : 'text-[#5C1D2E]',
        className
      )}
    >
      <svg
        width="16"
        height="22"
        viewBox="0 0 16 22"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M8 1C8 1 12.2 5.4 12.2 8.7C12.2 11.1 10.3 13 8 13C5.7 13 3.8 11.1 3.8 8.7C3.8 5.4 8 1 8 1Z"
          stroke={light ? '#E8D47C' : '#85701C'}
          fill={light ? '#E8D47C' : '#E8D47C'}
          fillOpacity={light ? '0.3' : '0.45'}
          strokeWidth="1.2"
        />
        <line
          x1="8"
          y1="13"
          x2="8"
          y2="16"
          stroke="currentColor"
          strokeWidth="1.1"
        />
        <rect
          x="4"
          y="16"
          width="8"
          height="5"
          stroke="currentColor"
          strokeWidth="1.1"
        />
      </svg>
      <span className="text-[1.18rem] leading-none">SOLÉRA</span>
    </span>
  );
}

export function SoleraImage({
  src,
  alt,
  className = '',
  focalPoint = 'center',
  aspect = 'aspect-[4/3]',
}: {
  src?: string;
  alt: string;
  className?: string;
  focalPoint?: string;
  aspect?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          aspect,
          'w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#EDE0E1] via-[#F4ECE4] to-[#FBF5DA] text-[#7F6759] p-6 text-center',
          className
        )}
      >
        <svg
          width="24"
          height="32"
          viewBox="0 0 16 22"
          fill="none"
          aria-hidden="true"
          className="mb-2 opacity-80 text-[#5C1D2E]"
        >
          <path
            d="M8 1C8 1 12.2 5.4 12.2 8.7C12.2 11.1 10.3 13 8 13C5.7 13 3.8 11.1 3.8 8.7C3.8 5.4 8 1 8 1Z"
            stroke="currentColor"
            fill="#E8D47C"
            fillOpacity="0.4"
            strokeWidth="1.1"
          />
          <rect x="4" y="16" width="8" height="5" stroke="currentColor" strokeWidth="1.1" />
        </svg>
        <span className="font-serif text-base tracking-wide text-[#5C1D2E]">{alt}</span>
      </div>
    );
  }

  return (
    <div className={cn(aspect, 'w-full overflow-hidden bg-[#EBE0D5]')}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        style={{ objectPosition: focalPoint }}
        className={cn(
          'w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]',
          className
        )}
      />
    </div>
  );
}

export function RatingStars({
  rating,
  count,
  size = 13,
}: {
  rating: number;
  count?: number;
  size?: number;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[#7F6759] tabular-nums">
      <span className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            strokeWidth={1.35}
            className={
              star <= Math.round(rating)
                ? 'fill-[#D4B94F] text-[#85701C]'
                : 'text-[#DFCFC1]'
            }
          />
        ))}
      </span>
      {count !== undefined && count > 0 && (
        <span>
          {rating.toFixed(1)} ({count})
        </span>
      )}
    </span>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, toggleWishlist, wishlistIds, setQuickViewProduct } = useStore();
  const [heartAnimating, setHeartAnimating] = useState(false);
  const inWishlist = wishlistIds.has(product.id);
  const primaryImg = product.images?.[0];
  const secondaryImg = product.images?.[1];
  const defaultVariant =
    product.variants.find((v) => v.active && v.size === '200 g') ||
    product.variants.find((v) => v.active);
  const outOfStock = !product.variants.some((v) => v.active && v.stock_quantity > 0);

  function handleWishlistClick() {
    setHeartAnimating(true);
    window.setTimeout(() => setHeartAnimating(false), 400);
    void toggleWishlist(product);
  }

  return (
    <article className="group flex flex-col bg-[#FAF5F0] border border-[#DFCFC1] rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_38px_rgba(92,29,46,0.12)]">
      <div className="relative overflow-hidden bg-[#EBE0D5]">
        <Link to={`/product/${product.slug}`} className="block relative">
          <SoleraImage
            src={primaryImg?.image_url}
            alt={primaryImg?.alt_text || product.name}
            focalPoint={primaryImg?.focal_point || 'center'}
            aspect="aspect-[4/3]"
            className={cn(
              'transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]',
              secondaryImg ? 'group-hover:opacity-0 group-hover:scale-105' : 'group-hover:scale-[1.06]'
            )}
          />
          {secondaryImg && (
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] pointer-events-none">
              <SoleraImage
                src={secondaryImg.image_url}
                alt={secondaryImg.alt_text || product.name}
                focalPoint={secondaryImg.focal_point || 'center'}
                aspect="aspect-[4/3]"
                className="group-hover:scale-[1.04]"
              />
            </div>
          )}
        </Link>

        {/* Quiet top-right wishlist button with filling heart animation */}
        <button
          type="button"
          onClick={handleWishlistClick}
          aria-label={inWishlist ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className="absolute top-3 right-3 h-9 w-9 rounded-full flex items-center justify-center bg-[#FAF5F0]/92 text-[#5C1D2E] hover:bg-[#FBF5DA] transition-colors shadow-xs btn-squeeze cursor-pointer z-10"
        >
          <Heart
            size={16}
            strokeWidth={1.5}
            className={cn(
              'transition-all duration-200',
              heartAnimating && 'heart-pop',
              inWishlist ? 'fill-[#5C1D2E] text-[#5C1D2E]' : 'text-[#5C1D2E]'
            )}
          />
        </button>

        {/* Quick View & Add to Bag bar — always visible on mobile touch, hover-reveal on desktop */}
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-100 translate-y-0 md:opacity-0 md:translate-y-2 md:group-hover:opacity-100 md:group-hover:translate-y-0 md:focus-within:opacity-100 md:focus-within:translate-y-0 transition-all duration-250 z-10">
          <button
            type="button"
            disabled={outOfStock}
            onClick={(e) =>
              void addToCart(product, defaultVariant?.id, 1, true, e.currentTarget)
            }
            className="flex-1 h-10 px-3.5 rounded-full bg-[#5C1D2E] text-[#FBF5DA] text-xs font-medium tracking-wide hover:bg-[#3E121F] disabled:bg-[#A99080] btn-squeeze flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shadow-md"
          >
            <ShoppingBag size={13} strokeWidth={1.6} />
            <span>{outOfStock ? 'Sold Out' : 'Add to Bag'}</span>
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.name}`}
            className="h-10 w-10 rounded-full bg-[#FBF5DA] text-[#5C1D2E] hover:bg-[#FFFFFF] btn-squeeze flex items-center justify-center cursor-pointer shadow-md"
          >
            <Eye size={14} strokeWidth={1.6} />
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#7F6759] mb-1.5">
          <span>
            {product.fragrance_family}
            <span aria-hidden="true" className="mx-1.5 text-[#CBB5A4]">·</span>
            {product.burn_time}
          </span>
          {product.bestseller && (
            <span className="font-serif italic text-[13px] text-[#85701C]">Studio Favourite</span>
          )}
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="font-serif text-[1.4rem] leading-snug text-[#5C1D2E] hover:text-[#7B2D41] transition-colors"
        >
          {product.name}
        </Link>

        <p className="mt-1 text-xs text-[#7F6759] line-clamp-1">
          {product.short_description}
        </p>

        <div className="mt-auto pt-3.5 flex items-center justify-between gap-2 border-t border-[#E8DBD0] mt-3.5">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-[#5C1D2E]">
              {formatINR(defaultVariant?.price ?? product.price)}
            </span>
            {product.compare_at_price && product.compare_at_price > product.price && (
              <span className="text-xs text-[#A99080] line-through">
                {formatINR(product.compare_at_price)}
              </span>
            )}
          </div>
          {product.review_count && product.review_count > 0 ? (
            <RatingStars rating={product.average_rating || 0} count={product.review_count} size={12} />
          ) : (
            <span className="text-[11px] text-[#8B7263]">
              {defaultVariant?.size || '200 g'}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3E121F]/45 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div className="w-full max-w-md rounded-xl bg-[#FAF5F0] border border-[#DFCFC1] p-6 animate-fade-in shadow-xl">
        <h3 id="confirm-title" className="font-serif text-2xl text-[#5C1D2E]">
          {title}
        </h3>
        <p className="mt-2 text-sm text-[#7F6759] leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[#5C1D2E] border border-[#DFCFC1] hover:bg-[#EDE0E1] btn-squeeze cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-medium text-[#FBF5DA] btn-squeeze cursor-pointer',
              destructive
                ? 'bg-[#8F2A2A] hover:bg-[#6E1F1F]'
                : 'bg-[#5C1D2E] hover:bg-[#3E121F]'
            )}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)]"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm border shadow-lg animate-fade-up',
            toast.tone === 'error'
              ? 'bg-[#5C1D2E] text-[#FBF5DA] border-[#E8D47C]/50'
              : toast.tone === 'success'
              ? 'bg-[#3E121F] text-[#FBF5DA] border-[#E8D47C]/40'
              : 'bg-[#FAF5F0] text-[#5C1D2E] border-[#DFCFC1]'
          )}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="opacity-75 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
