import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, Minus, Plus, ShoppingBag, Star, Truck, ZoomIn } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { cn, formatDate, formatINR } from '../lib/format.ts';
import type { Product, Review } from '../types.ts';
import { ProductCard, RatingStars, SoleraImage } from '../components/SoleraUI.tsx';
import { SlidingTabs, SuccessTick } from '../components/Motion.tsx';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const {
    user,
    addToCart,
    toggleWishlist,
    wishlistIds,
    recordRecentlyViewed,
    recentlyViewed,
    notify,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [heartAnimating, setHeartAnimating] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const primaryCtaRef = useRef<HTMLDivElement>(null);
  const [showStickyBuy, setShowStickyBuy] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError('');
    setActiveImageIdx(0);
    setQty(1);
    setReviewSubmitted(false);

    apiRequest<{ product: Product; reviews: Review[]; related: Product[] }>(
      `/api/products/${slug}`
    )
      .then((res) => {
        setProduct(res.product);
        setReviews(res.reviews);
        setRelated(res.related);
        const defVar =
          res.product.variants.find((v) => v.active && v.size === '200 g') ||
          res.product.variants.find((v) => v.active);
        setSelectedVariantId(defVar?.id || '');
        document.title = res.product.seo_title || `${res.product.name} — SOLÉRA`;
        recordRecentlyViewed(res.product.slug);
      })
      .catch((err: any) => setError(err?.message || 'Candle not found.'))
      .finally(() => setLoading(false));
  }, [slug, recordRecentlyViewed]);

  useEffect(() => {
    const el = primaryCtaRef.current;
    if (!el || loading || !product) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBuy(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loading, product]);

  useEffect(() => {
    const otherSlugs = recentlyViewed.filter((s) => s !== slug).slice(0, 4);
    if (otherSlugs.length === 0) {
      setRecentProducts([]);
      return;
    }
    apiRequest<{ products: Product[] }>('/api/products')
      .then((res) => {
        const matched = otherSlugs
          .map((s) => res.products.find((p) => p.slug === s))
          .filter(Boolean) as Product[];
        setRecentProducts(matched);
      })
      .catch(() => {});
  }, [recentlyViewed, slug]);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/products/${product.id}/reviews`,
        {
          method: 'POST',
          body: JSON.stringify({
            rating: reviewRating,
            review_text: reviewText,
          }),
        }
      );
      notify(res.message, 'success');
      setReviewSubmitted(true);
      setReviewText('');
      setReviewRating(5);
    } catch (err: any) {
      notify(err?.message || 'Unable to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 aspect-[4/3] rounded-2xl shimmer-bg" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-1/3 rounded shimmer-bg" />
            <div className="h-10 w-3/4 rounded shimmer-bg" />
            <div className="h-6 w-1/4 rounded shimmer-bg" />
            <div className="h-28 w-full rounded shimmer-bg" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center">
        <h1 className="font-serif text-4xl text-[#5C1D2E]">Candle not found</h1>
        <p className="mt-2 text-sm text-[#7F6759]">{error}</p>
        <Link
          to="/shop"
          className="mt-6 inline-block px-6 py-2.5 rounded-lg bg-[#5C1D2E] text-[#FBF5DA] text-xs uppercase tracking-wider"
        >
          Browse All Candles
        </Link>
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const inWishlist = wishlistIds.has(product.id);
  const currentImg = product.images[activeImageIdx] || product.images[0];
  const inStock = activeVariant && activeVariant.stock_quantity > 0;

  const infoTabs = [
    { key: 'description', label: 'Story' },
    { key: 'materials', label: 'Wax & Burn' },
    { key: 'care', label: 'Care' },
    { key: 'delivery', label: 'Delivery' },
  ];

  const tabContent: Record<string, string> = {
    description: product.description,
    materials: `${product.wax_type}. ${product.wick_type}. Estimated burn time: ${product.burn_time} (200 g jar). Hand-poured without paraffin, parabens, or synthetic dyes.`,
    care: 'Allow the first burn to melt evenly across the full surface (2–3 hours) to prevent tunneling. Trim the wick to 5 mm before every lighting. Never burn for more than 4 hours continuously or leave unattended.',
    delivery: 'Carefully cushioned in recyclable kraft and ivory linen boxes. Cash on delivery and online checkout options are available at the next step.',
  };

  return (
    <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-10 md:py-14 pb-28">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#7F6759] mb-8 flex items-center gap-2">
        <Link to="/" className="hover:text-[#5C1D2E]">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-[#5C1D2E]">Shop</Link>
        <span>/</span>
        <Link
          to={`/shop?family=${encodeURIComponent(product.fragrance_family)}`}
          className="hover:text-[#5C1D2E]"
        >
          {product.fragrance_family}
        </Link>
        <span>/</span>
        <span className="text-[#5C1D2E]">{product.name}</span>
      </nav>

      {/* Contiguous Product Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-3">
          <div className="relative rounded-2xl bg-[#EBE0D5] border border-[#DFCFC1] overflow-hidden">
            <div
              className="cursor-zoom-in"
              onClick={() => setZoomed((z) => !z)}
              title="Click to zoom"
            >
              <SoleraImage
                src={currentImg?.image_url}
                alt={currentImg?.alt_text || product.name}
                focalPoint={currentImg?.focal_point}
                aspect="aspect-[4/3]"
                className={zoomed ? 'scale-150 cursor-zoom-out' : ''}
              />
            </div>
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label="Toggle image zoom"
              className="absolute bottom-3 right-3 h-9 w-9 rounded-full bg-[#FAF5F0]/90 text-[#5C1D2E] flex items-center justify-center btn-squeeze cursor-pointer"
            >
              <ZoomIn size={16} strokeWidth={1.5} />
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    setActiveImageIdx(i);
                    setZoomed(false);
                  }}
                  className={`rounded-xl border overflow-hidden cursor-pointer transition-all ${
                    i === activeImageIdx
                      ? 'border-[#5C1D2E] ring-1 ring-[#5C1D2E]'
                      : 'border-[#DFCFC1] opacity-75 hover:opacity-100'
                  }`}
                >
                  <SoleraImage src={img.image_url} alt={img.alt_text} aspect="aspect-[4/3]" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Purchase Details */}
        <div className="lg:col-span-5">
          <p className="text-xs tracking-[0.16em] uppercase text-[#85701C]">
            {product.fragrance_family}
            <span aria-hidden="true" className="mx-2">·</span>
            {product.intensity} throw
          </p>
          <h1 className="mt-2 font-serif text-4xl md:text-[2.85rem] leading-[1.06] text-[#5C1D2E]">
            {product.name}
          </h1>

          <div className="mt-3 flex items-center gap-4">
            <div className="flex items-baseline gap-2.5 tabular-nums">
              <span className="text-xl font-semibold text-[#5C1D2E]">
                {formatINR(activeVariant?.price ?? product.price)}
              </span>
              {product.compare_at_price && product.compare_at_price > product.price && (
                <span className="text-sm text-[#A99080] line-through">
                  {formatINR(product.compare_at_price)}
                </span>
              )}
            </div>
            {product.review_count && product.review_count > 0 ? (
              <a href="#reviews" className="hover:opacity-80">
                <RatingStars rating={product.average_rating || 0} count={product.review_count} />
              </a>
            ) : null}
          </div>

          <p className="mt-4 text-sm text-[#7F6759] leading-relaxed">
            {product.short_description}
          </p>

          {/* Scent Notes Pyramid */}
          <div className="mt-6 py-4 px-4 rounded-xl bg-[#FAF5F0] border border-[#DFCFC1] grid grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-[#85701C] uppercase tracking-wider mb-1">Top</p>
              <p className="text-[#5C1D2E] leading-snug">{product.top_notes}</p>
            </div>
            <div>
              <p className="text-[#85701C] uppercase tracking-wider mb-1">Heart</p>
              <p className="text-[#5C1D2E] leading-snug">{product.middle_notes}</p>
            </div>
            <div>
              <p className="text-[#85701C] uppercase tracking-wider mb-1">Base</p>
              <p className="text-[#5C1D2E] leading-snug">{product.base_notes}</p>
            </div>
          </div>

          {/* Size Selector */}
          <div className="mt-6">
            <div className="flex items-center justify-between text-xs mb-2.5">
              <span className="text-[#5C1D2E] font-medium">Select Size</span>
              <span className="text-[#7F6759]">
                {inStock
                  ? activeVariant.stock_quantity <= 6
                    ? `Only ${activeVariant.stock_quantity} remaining`
                    : 'In stock · Ready to ship'
                  : 'Currently out of stock'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {product.variants
                .filter((v) => v.active)
                .map((v) => {
                  const selected = v.id === selectedVariantId;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(v.id);
                        setQty(1);
                      }}
                      className={`p-3 rounded-xl border text-left transition-all btn-squeeze cursor-pointer ${
                        selected
                          ? 'border-[#5C1D2E] bg-[#5C1D2E] text-[#FBF5DA]'
                          : 'border-[#DFCFC1] bg-[#FAF5F0] text-[#5C1D2E] hover:border-[#5C1D2E]'
                      }`}
                    >
                      <p className="text-xs font-medium">{v.size}</p>
                      <p className={`text-[11px] tabular-nums mt-0.5 ${selected ? 'text-[#E8D47C]' : 'text-[#7F6759]'}`}>
                        {formatINR(v.price)}
                      </p>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Qty & CTAs (tracked for Sticky Buy Bar) */}
          <div ref={primaryCtaRef} className="mt-6 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-lg border border-[#DFCFC1] bg-[#FAF5F0] h-12">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-full flex items-center justify-center text-[#5C1D2E] cursor-pointer"
                >
                  <Minus size={14} />
                </button>
                <span className="w-8 text-center text-sm tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQty((q) => Math.min(activeVariant?.stock_quantity || 1, q + 1))
                  }
                  aria-label="Increase quantity"
                  className="w-10 h-full flex items-center justify-center text-[#5C1D2E] cursor-pointer"
                >
                  <Plus size={14} />
                </button>
              </div>
              <button
                type="button"
                disabled={!inStock}
                onClick={(e) =>
                  void addToCart(product, activeVariant?.id, qty, true, e.currentTarget)
                }
                className="flex-1 h-12 rounded-lg bg-[#5C1D2E] text-[#FBF5DA] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#3E121F] disabled:bg-[#A99080] btn-squeeze cursor-pointer"
              >
                {inStock ? 'Add to Bag' : 'Sold Out'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setHeartAnimating(true);
                  window.setTimeout(() => setHeartAnimating(false), 400);
                  void toggleWishlist(product);
                }}
                aria-label="Save to wishlist"
                className="h-12 w-12 rounded-lg border border-[#DFCFC1] bg-[#FAF5F0] flex items-center justify-center text-[#5C1D2E] hover:border-[#5C1D2E] btn-squeeze cursor-pointer"
              >
                <Heart
                  size={18}
                  strokeWidth={1.5}
                  className={cn(heartAnimating && 'heart-pop', inWishlist && 'fill-[#5C1D2E]')}
                />
              </button>
            </div>

            <button
              type="button"
              disabled={!inStock}
              onClick={async () => {
                await addToCart(product, activeVariant?.id, qty, false);
                navigate('/checkout');
              }}
              className="w-full h-11 rounded-lg border border-[#5C1D2E] text-[#5C1D2E] text-xs font-medium tracking-[0.12em] uppercase hover:bg-[#EDE0E1] disabled:opacity-40 btn-squeeze transition-colors cursor-pointer"
            >
              Buy Now
            </button>
          </div>

          <div className="mt-5 flex items-center gap-2 text-xs text-[#7F6759]">
            <Truck size={15} strokeWidth={1.5} />
            <span>Complimentary shipping over ₹1,999 · Dispatches within 48 hours</span>
          </div>

          {/* Smooth Sliding Tabs for Product Details */}
          <div className="mt-8">
            <SlidingTabs
              tabs={infoTabs}
              activeKey={activeTab}
              onChange={setActiveTab}
            />
            <div key={activeTab} className="pt-4 text-sm text-[#7F6759] leading-relaxed animate-fade-in">
              {tabContent[activeTab]}
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section id="reviews" className="mt-20 pt-16 border-t border-[#DFCFC1]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <p className="text-xs tracking-[0.16em] uppercase text-[#85701C] mb-2">
              Guest Impressions
            </p>
            <h2 className="font-serif text-3xl text-[#5C1D2E]">Reviews &amp; Notes</h2>
            {product.review_count && product.review_count > 0 ? (
              <div className="mt-3">
                <RatingStars rating={product.average_rating || 0} count={product.review_count} size={15} />
              </div>
            ) : (
              <p className="mt-2 text-sm text-[#7F6759]">
                No approved reviews yet for this composition.
              </p>
            )}

            <div className="mt-8 p-6 rounded-2xl bg-[#FAF5F0] border border-[#DFCFC1]">
              <h3 className="font-serif text-2xl text-[#5C1D2E]">Share a review</h3>
              {reviewSubmitted ? (
                <div className="mt-4 flex items-center gap-3 p-4 rounded-xl bg-[#FBF5DA] border border-[#E8D47C]/60">
                  <SuccessTick size={34} />
                  <p className="text-xs text-[#5C1D2E] leading-relaxed">
                    Thank you! Your review has been submitted for studio moderation.
                  </p>
                </div>
              ) : !user ? (
                <p className="mt-2 text-sm text-[#7F6759]">
                  Please{' '}
                  <Link to="/login" className="text-[#5C1D2E] underline underline-offset-4">
                    sign in
                  </Link>{' '}
                  to submit a review for this candle.
                </p>
              ) : (
                <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
                  <div>
                    <p className="text-xs text-[#7F6759] mb-1.5">Your Rating</p>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setReviewRating(n)}
                          aria-label={`Rate ${n} stars`}
                          className="p-0.5 cursor-pointer"
                        >
                          <Star
                            size={18}
                            className={
                              n <= reviewRating
                                ? 'fill-[#D4B94F] text-[#85701C]'
                                : 'text-[#DFCFC1]'
                            }
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Share how this fragrance settles in your space..."
                    className="w-full rounded-lg bg-[#FFFFFF] border border-[#DFCFC1] p-3 text-sm text-[#5C1D2E] focus:border-[#5C1D2E] focus:outline-none"
                  />
                  <p className="text-[11px] text-[#7F6759]">
                    New reviews appear publicly after studio moderation.
                  </p>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="px-5 py-2.5 rounded-lg bg-[#5C1D2E] text-[#FBF5DA] text-xs font-medium uppercase tracking-wider btn-squeeze cursor-pointer"
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            {reviews.length === 0 ? (
              <p className="text-sm text-[#7F6759] py-6">
                Be the first customer to leave a reflection on {product.name}.
              </p>
            ) : (
              reviews.map((rev) => (
                <article key={rev.id} className="p-6 rounded-2xl bg-[#FAF5F0] border border-[#DFCFC1]">
                  <div className="flex items-center justify-between gap-3">
                    <RatingStars rating={rev.rating} />
                    <span className="text-xs text-[#8B7263]">{formatDate(rev.created_at)}</span>
                  </div>
                  <p className="mt-3 text-sm text-[#5C1D2E] leading-relaxed">{rev.review_text}</p>
                  <p className="mt-3 text-xs text-[#7F6759]">
                    {rev.author_name}
                    {rev.verified_purchase ? ' · Verified Purchase' : ''}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 pt-16 border-t border-[#DFCFC1]">
          <h2 className="font-serif text-3xl text-[#5C1D2E] mb-8">You May Also Love</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <section className="mt-20 pt-16 border-t border-[#DFCFC1]">
          <h2 className="font-serif text-3xl text-[#5C1D2E] mb-8">Recently Viewed</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Bottom Buy Bar */}
      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-30 bg-[#FAF5F0]/95 backdrop-blur-md border-t border-[#DFCFC1] shadow-[0_-8px_28px_rgba(92,29,46,0.08)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
          showStickyBuy ? 'translate-y-0' : 'translate-y-full pointer-events-none'
        )}
      >
        <div className="max-w-[1320px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 rounded-md overflow-hidden shrink-0 hidden sm:block">
              <SoleraImage src={currentImg?.image_url} alt={product.name} aspect="aspect-[4/3]" />
            </div>
            <div className="min-w-0">
              <p className="font-serif text-lg leading-tight text-[#5C1D2E] truncate">
                {product.name}
              </p>
              <p className="text-xs text-[#7F6759] tabular-nums">
                {activeVariant?.size} · {formatINR(activeVariant?.price ?? product.price)}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!inStock}
            onClick={(e) =>
              void addToCart(product, activeVariant?.id, qty, true, e.currentTarget)
            }
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#5C1D2E] text-[#FBF5DA] text-xs font-semibold tracking-[0.1em] uppercase hover:bg-[#3E121F] disabled:bg-[#A99080] btn-squeeze whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag size={14} />
            <span>{inStock ? 'Add to Bag' : 'Sold Out'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
