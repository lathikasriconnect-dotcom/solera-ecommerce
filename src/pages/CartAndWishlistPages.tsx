import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatINR } from '../lib/format.ts';
import type { QuoteResult } from '../types.ts';
import { SoleraImage } from '../components/SoleraUI.tsx';

export function CartPage() {
  const {
    cartItems,
    cartSubtotal,
    updateCartQty,
    removeCartItem,
    settings,
    notify,
  } = useStore();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    document.title = 'Shopping Bag — SOLÉRA';
  }, []);

  useEffect(() => {
    if (cartItems.length === 0) {
      setQuote(null);
      return;
    }
    apiRequest<{ quote: QuoteResult }>('/api/checkout/quote', {
      method: 'POST',
      body: JSON.stringify({
        items: cartItems.map((i) => ({
          product_id: i.product_id,
          variant_id: i.variant_id,
          quantity: i.quantity,
        })),
        coupon_code: couponCode || null,
      }),
    })
      .then((res) => setQuote(res.quote))
      .catch(() => {});
  }, [cartItems]);

  async function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!couponCode.trim() || cartItems.length === 0) return;
    setApplying(true);
    try {
      const res = await apiRequest<{ quote: QuoteResult }>('/api/checkout/quote', {
        method: 'POST',
        body: JSON.stringify({
          items: cartItems.map((i) => ({
            product_id: i.product_id,
            variant_id: i.variant_id,
            quantity: i.quantity,
          })),
          coupon_code: couponCode.trim(),
        }),
      });
      setQuote(res.quote);
      if (res.quote.coupon_code) {
        notify(res.quote.coupon_message || 'Coupon applied.', 'success');
      } else {
        notify(res.quote.coupon_message || 'Coupon not eligible.', 'error');
      }
    } catch (err: any) {
      notify(err?.message || 'Unable to verify coupon.', 'error');
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <h1 className="font-serif text-4xl md:text-5xl text-[#5C1D2E] mb-10">
        Shopping Bag
      </h1>

      {cartItems.length === 0 ? (
        <div className="bg-[#FAF5F0] border border-[#DFCFC1] p-14 text-center">
          <ShoppingBag size={30} strokeWidth={1.2} className="mx-auto text-[#A99080] mb-3" />
          <p className="font-serif text-3xl text-[#5C1D2E]">Your bag is currently empty</p>
          <p className="mt-2 text-sm text-[#7F6759]">
            Discover our hand-poured scented candles and curated gifting sets.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-block px-7 py-3 bg-[#5C1D2E] text-[#F4ECE4] text-xs font-medium uppercase tracking-[0.12em]"
          >
            Explore Candles
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 divide-y divide-[#DFCFC1] border-y border-[#DFCFC1]">
            {cartItems.map((item) => (
              <div key={item.id} className="py-6 flex gap-5">
                <Link to={`/product/${item.product?.slug}`} className="w-28 shrink-0">
                  <SoleraImage
                    src={item.product?.images?.[0]?.image_url}
                    alt={item.product?.name || 'Candle'}
                    aspect="aspect-[4/3]"
                  />
                </Link>
                <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <Link
                      to={`/product/${item.product?.slug}`}
                      className="font-serif text-2xl text-[#5C1D2E] hover:text-[#7B2D41]"
                    >
                      {item.product?.name}
                    </Link>
                    <p className="text-xs text-[#7F6759] mt-1">
                      {item.variant?.variant_name} · {formatINR(item.variant?.price || 0)} each
                    </p>
                    <div className="mt-4 flex items-center gap-4">
                      <div className="inline-flex items-center border border-[#DFCFC1] bg-[#FAF5F0]">
                        <button
                          type="button"
                          onClick={() => void updateCartQty(item.id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          aria-label="Decrease quantity"
                          className="h-8 w-8 flex items-center justify-center disabled:opacity-35 cursor-pointer"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-8 text-center text-xs tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => void updateCartQty(item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="h-8 w-8 flex items-center justify-center cursor-pointer"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeCartItem(item.id)}
                        className="inline-flex items-center gap-1 text-xs text-[#7F6759] hover:text-[#8F3A2F] cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-base font-medium tabular-nums text-[#5C1D2E]">
                    {formatINR(item.line_total ?? 0)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 bg-[#FAF5F0] border border-[#DFCFC1] p-6 space-y-5">
            <h2 className="font-serif text-2xl text-[#5C1D2E]">Order Summary</h2>

            <form onSubmit={applyCoupon} className="flex border border-[#DFCFC1] bg-[#FFFFFF]">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Coupon code (e.g. SOLERA10)"
                aria-label="Coupon code"
                className="flex-1 min-w-0 px-3 py-2 text-xs uppercase focus:outline-none"
              />
              <button
                type="submit"
                disabled={applying}
                className="px-4 py-2 bg-[#5C1D2E] text-[#F4ECE4] text-xs font-medium cursor-pointer"
              >
                {applying ? '...' : 'Apply'}
              </button>
            </form>
            {quote?.coupon_message && (
              <p className={`text-xs ${quote.coupon_code ? 'text-[#7B2D41]' : 'text-[#8F3A2F]'}`}>
                {quote.coupon_message}
              </p>
            )}

            <div className="space-y-2.5 text-sm border-t border-[#DFCFC1] pt-4 tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#7F6759]">Subtotal</span>
                <span>{formatINR(quote?.subtotal ?? cartSubtotal)}</span>
              </div>
              {quote && quote.discount > 0 && (
                <div className="flex justify-between text-[#7B2D41]">
                  <span>Discount ({quote.coupon_code})</span>
                  <span>−{formatINR(quote.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#7F6759]">Shipping</span>
                <span>
                  {quote
                    ? quote.shipping_fee === 0
                      ? 'Complimentary'
                      : formatINR(quote.shipping_fee)
                    : cartSubtotal >= (settings?.free_shipping_threshold ?? 1999)
                    ? 'Complimentary'
                    : formatINR(settings?.shipping_fee ?? 149)}
                </span>
              </div>
              {quote && (
                <div className="flex justify-between">
                  <span className="text-[#7F6759]">Estimated GST ({settings?.tax_rate_percent ?? 12}%)</span>
                  <span>{formatINR(quote.tax_amount)}</span>
                </div>
              )}
              <div className="flex justify-between font-medium text-base text-[#5C1D2E] border-t border-[#DFCFC1] pt-3">
                <span>Total</span>
                <span>{formatINR(quote?.total ?? cartSubtotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate(
                  quote?.coupon_code
                    ? `/checkout?coupon=${encodeURIComponent(quote.coupon_code)}`
                    : '/checkout'
                )
              }
              className="w-full py-3.5 bg-[#5C1D2E] text-[#F4ECE4] text-xs font-medium uppercase tracking-[0.12em] hover:bg-[#3E121F] cursor-pointer"
            >
              Proceed to Checkout
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}

export function WishlistPage() {
  const { wishlistItems, toggleWishlist, addToCart } = useStore();

  useEffect(() => {
    document.title = 'Wishlist — SOLÉRA';
  }, []);

  return (
    <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <div className="border-b border-[#DFCFC1] pb-6 mb-10">
        <p className="text-xs tracking-[0.16em] uppercase text-[#85701C] mb-2">
          Saved Pieces
        </p>
        <h1 className="font-serif text-4xl md:text-5xl text-[#5C1D2E]">
          Your Wishlist
        </h1>
      </div>

      {wishlistItems.length === 0 ? (
        <div className="bg-[#FAF5F0] border border-[#DFCFC1] p-14 text-center">
          <Heart size={28} strokeWidth={1.2} className="mx-auto text-[#A99080] mb-3" />
          <p className="font-serif text-3xl text-[#5C1D2E]">No saved candles yet</p>
          <p className="mt-2 text-sm text-[#7F6759]">
            Tap the heart icon on any candle to keep your favourite scents close.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-block px-7 py-3 bg-[#5C1D2E] text-[#F4ECE4] text-xs uppercase tracking-[0.12em]"
          >
            Browse Candles
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {wishlistItems.map((item) => {
            const prod = item.product;
            if (!prod) return null;
            return (
              <article key={item.id} className="bg-[#FAF5F0] border border-[#DFCFC1] flex flex-col">
                <Link to={`/product/${prod.slug}`}>
                  <SoleraImage
                    src={prod.images?.[0]?.image_url}
                    alt={prod.name}
                    aspect="aspect-[4/3]"
                  />
                </Link>
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs text-[#7F6759]">{prod.fragrance_family}</p>
                  <Link
                    to={`/product/${prod.slug}`}
                    className="font-serif text-2xl text-[#5C1D2E] mt-1 hover:text-[#7B2D41]"
                  >
                    {prod.name}
                  </Link>
                  <p className="text-sm font-medium tabular-nums mt-2">
                    {formatINR(prod.price)}
                  </p>
                  <div className="mt-auto pt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={(e) => void addToCart(prod, undefined, 1, true, e.currentTarget)}
                      className="flex-1 py-2.5 rounded-full bg-[#5C1D2E] text-[#FBF5DA] text-xs uppercase tracking-wider btn-squeeze cursor-pointer"
                    >
                      Move to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleWishlist(prod)}
                      className="px-3.5 py-2.5 border border-[#DFCFC1] text-xs text-[#7F6759] hover:text-[#8F3A2F] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
