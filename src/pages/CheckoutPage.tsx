import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Lock } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatINR, PAYMENT_STATUS_LABELS } from '../lib/format.ts';
import type { Address, Order, QuoteResult } from '../types.ts';
import { SoleraImage } from '../components/SoleraUI.tsx';

export function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const { user, settings, cartItems, clearLocalCartAfterOrder, notify } = useStore();

  const [couponInput, setCouponInput] = useState(searchParams.get('coupon') || '');
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('cod');
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);

  const [form, setForm] = useState({
    recipient_name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address_line: '',
    city: '',
    state: '',
    postal_code: '',
    notes: '',
  });

  const [placing, setPlacing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [paymentNotice, setPaymentNotice] = useState('');

  useEffect(() => {
    document.title = 'Checkout — SOLÉRA';
    if (settings && !settings.cod_enabled) {
      setPaymentMethod('razorpay');
    }
  }, [settings]);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        recipient_name: prev.recipient_name || user.full_name,
        email: prev.email || user.email,
        phone: prev.phone || user.phone,
      }));
      apiRequest<{ addresses: Address[] }>('/api/account/addresses')
        .then((res) => {
          setSavedAddresses(res.addresses);
          const def = res.addresses.find((a) => a.is_default) || res.addresses[0];
          if (def) {
            setForm((prev) => ({
              ...prev,
              recipient_name: def.recipient_name,
              phone: def.phone,
              address_line: def.address_line,
              city: def.city,
              state: def.state,
              postal_code: def.postal_code,
            }));
          }
        })
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (cartItems.length === 0) return;
    apiRequest<{ quote: QuoteResult }>('/api/checkout/quote', {
      method: 'POST',
      body: JSON.stringify({
        items: cartItems.map((i) => ({
          product_id: i.product_id,
          variant_id: i.variant_id,
          quantity: i.quantity,
        })),
        coupon_code: couponInput.trim() || null,
      }),
    })
      .then((res) => setQuote(res.quote))
      .catch(() => {});
  }, [cartItems]);

  async function refreshCoupon() {
    try {
      const res = await apiRequest<{ quote: QuoteResult }>('/api/checkout/quote', {
        method: 'POST',
        body: JSON.stringify({
          items: cartItems.map((i) => ({
            product_id: i.product_id,
            variant_id: i.variant_id,
            quantity: i.quantity,
          })),
          coupon_code: couponInput.trim() || null,
        }),
      });
      setQuote(res.quote);
      notify(res.quote.coupon_message || 'Quote updated.', res.quote.coupon_code ? 'success' : 'error');
    } catch (err: any) {
      notify(err?.message || 'Could not apply coupon.', 'error');
    }
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (cartItems.length === 0) return;
    setPlacing(true);
    try {
      const res = await apiRequest<{ order: Order; payment_notice: string }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: cartItems.map((i) => ({
            product_id: i.product_id,
            variant_id: i.variant_id,
            quantity: i.quantity,
          })),
          coupon_code: quote?.coupon_code || null,
          payment_method: paymentMethod,
          shipping_address: form,
        }),
      });
      setConfirmedOrder(res.order);
      setPaymentNotice(res.payment_notice);
      clearLocalCartAfterOrder();
      notify(`Order ${res.order.order_number} placed.`, 'success');
    } catch (err: any) {
      notify(err?.message || 'Unable to place order.', 'error');
    } finally {
      setPlacing(false);
    }
  }

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-16 md:py-24">
        <div className="bg-[#FAF5F0] border border-[#DFCFC1] p-8 md:p-12">
          <div className="flex items-center gap-3 text-[#7B2D41] mb-4">
            <CheckCircle2 size={24} strokeWidth={1.6} />
            <span className="text-xs tracking-[0.14em] uppercase font-medium">
              Order Received
            </span>
          </div>
          <h1 className="font-serif text-4xl text-[#5C1D2E]">
            Thank you, {confirmedOrder.shipping_address_snapshot.recipient_name.split(' ')[0]}.
          </h1>
          <p className="mt-2 text-sm text-[#7F6759]">
            Order <span className="font-mono text-[#5C1D2E]">{confirmedOrder.order_number}</span> has been recorded.
          </p>

          {paymentNotice && (
            <div className="mt-5 p-4 bg-[#FBF5DA] border border-[#DFCFC1] text-xs text-[#3E121F] leading-relaxed">
              {paymentNotice}
            </div>
          )}

          <div className="mt-6 border-y border-[#DFCFC1] py-4 divide-y divide-[#FBF5DA]">
            {confirmedOrder.items.map((item) => (
              <div key={item.id} className="py-2.5 flex justify-between text-sm">
                <span>
                  {item.product_name_snapshot}{' '}
                  <span className="text-[#7F6759]">({item.variant_snapshot}) × {item.quantity}</span>
                </span>
                <span className="tabular-nums">{formatINR(item.line_total)}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-1.5 text-sm tabular-nums">
            <div className="flex justify-between text-[#7F6759]">
              <span>Subtotal</span>
              <span>{formatINR(confirmedOrder.subtotal)}</span>
            </div>
            {confirmedOrder.discount > 0 && (
              <div className="flex justify-between text-[#7B2D41]">
                <span>Discount</span>
                <span>−{formatINR(confirmedOrder.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#7F6759]">
              <span>Shipping</span>
              <span>{confirmedOrder.shipping_fee === 0 ? 'Complimentary' : formatINR(confirmedOrder.shipping_fee)}</span>
            </div>
            <div className="flex justify-between text-[#7F6759]">
              <span>Tax</span>
              <span>{formatINR(confirmedOrder.tax_amount)}</span>
            </div>
            <div className="flex justify-between font-medium text-base text-[#5C1D2E] pt-2 border-t border-[#DFCFC1]">
              <span>Total</span>
              <span>{formatINR(confirmedOrder.total)}</span>
            </div>
            <p className="pt-2 text-xs text-[#7F6759]">
              Payment Status: {PAYMENT_STATUS_LABELS[confirmedOrder.payment_status] || confirmedOrder.payment_status}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            {user && (
              <Link
                to={`/account/orders/${confirmedOrder.id}`}
                className="px-6 py-3 bg-[#5C1D2E] text-[#F4ECE4] text-xs uppercase tracking-[0.12em]"
              >
                View Order Details
              </Link>
            )}
            <Link
              to="/shop"
              className="px-6 py-3 border border-[#DFCFC1] text-[#5C1D2E] text-xs uppercase tracking-[0.12em]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center">
        <h1 className="font-serif text-4xl text-[#5C1D2E]">Your bag is empty</h1>
        <p className="mt-2 text-sm text-[#7F6759]">
          Add a candle to your bag before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-block px-7 py-3 bg-[#5C1D2E] text-[#F4ECE4] text-xs uppercase tracking-wider"
        >
          Shop Candles
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <h1 className="font-serif text-4xl md:text-5xl text-[#5C1D2E] mb-10">Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-8">
          <section className="bg-[#FAF5F0] border border-[#DFCFC1] p-6 md:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#5C1D2E]">Delivery Details</h2>

            {savedAddresses.length > 0 && (
              <div className="pb-4 border-b border-[#DFCFC1]">
                <p className="text-xs text-[#7F6759] mb-2">Use a saved address</p>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          recipient_name: addr.recipient_name,
                          phone: addr.phone,
                          address_line: addr.address_line,
                          city: addr.city,
                          state: addr.state,
                          postal_code: addr.postal_code,
                        }))
                      }
                      className="px-3 py-1.5 border border-[#DFCFC1] bg-[#FFFFFF] text-xs hover:border-[#5C1D2E] cursor-pointer"
                    >
                      {addr.city} — {addr.postal_code}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Full Name *</label>
                <input
                  required
                  type="text"
                  value={form.recipient_name}
                  onChange={(e) => setForm({ ...form, recipient_name: e.target.value })}
                  className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Phone Number *</label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#7F6759] mb-1">Email Address *</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-[#7F6759] mb-1">Street Address *</label>
              <input
                required
                type="text"
                value={form.address_line}
                onChange={(e) => setForm({ ...form, address_line: e.target.value })}
                className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">City *</label>
                <input
                  required
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">State *</label>
                <input
                  required
                  type="text"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Postal Code *</label>
                <input
                  required
                  type="text"
                  value={form.postal_code}
                  onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
                  className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm focus:border-[#5C1D2E] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#7F6759] mb-1">Delivery / Gift Notes (Optional)</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2 text-sm focus:border-[#5C1D2E] focus:outline-none"
              />
            </div>
          </section>

          <section className="bg-[#FAF5F0] border border-[#DFCFC1] p-6 md:p-8 space-y-4">
            <h2 className="font-serif text-2xl text-[#5C1D2E]">Payment Method</h2>

            {settings?.cod_enabled && (
              <label
                className={`block p-4 border cursor-pointer ${
                  paymentMethod === 'cod' ? 'border-[#5C1D2E] bg-[#FFFFFF]' : 'border-[#DFCFC1]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="accent-[#5C1D2E]"
                  />
                  <div>
                    <p className="text-sm font-medium text-[#5C1D2E]">Cash on Delivery</p>
                    <p className="text-xs text-[#7F6759]">
                      Pay when your handcrafted candles arrive at your doorstep.
                    </p>
                  </div>
                </div>
              </label>
            )}

            <label
              className={`block p-4 border cursor-pointer ${
                paymentMethod === 'razorpay' ? 'border-[#5C1D2E] bg-[#FFFFFF]' : 'border-[#DFCFC1]'
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'razorpay'}
                  onChange={() => setPaymentMethod('razorpay')}
                  className="accent-[#5C1D2E]"
                />
                <div>
                  <p className="text-sm font-medium text-[#5C1D2E]">Online Payment (Razorpay)</p>
                  <p className="text-xs text-[#7F6759]">
                    {settings?.razorpay_configured
                      ? 'Verified server-side via Razorpay checkout.'
                      : 'Integration ready. Without live Razorpay keys, orders are saved safely as payment-pending.'}
                  </p>
                </div>
              </div>
            </label>
          </section>
        </div>

        <aside className="lg:col-span-5 bg-[#FAF5F0] border border-[#DFCFC1] p-6 md:p-7 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-serif text-2xl text-[#5C1D2E]">Order Summary</h2>
          <div className="divide-y divide-[#E8DBD0] max-h-72 overflow-y-auto">
            {cartItems.map((item) => (
              <div key={item.id} className="py-3 flex items-center gap-3">
                <div className="w-14 shrink-0">
                  <SoleraImage
                    src={item.product?.images?.[0]?.image_url}
                    alt={item.product?.name || 'Candle'}
                    aspect="aspect-[4/3]"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-serif text-base text-[#5C1D2E] truncate">
                    {item.product?.name}
                  </p>
                  <p className="text-xs text-[#7F6759]">
                    {item.variant?.size} × {item.quantity}
                  </p>
                </div>
                <span className="text-sm tabular-nums">{formatINR(item.line_total ?? 0)}</span>
              </div>
            ))}
          </div>

          <div className="flex border border-[#DFCFC1] bg-[#FFFFFF]">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Coupon code"
              className="flex-1 min-w-0 px-3 py-2 text-xs uppercase focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void refreshCoupon()}
              className="px-4 py-2 bg-[#5C1D2E] text-[#F4ECE4] text-xs cursor-pointer"
            >
              Apply
            </button>
          </div>
          {quote?.coupon_message && (
            <p className={`text-xs ${quote.coupon_code ? 'text-[#7B2D41]' : 'text-[#8F3A2F]'}`}>
              {quote.coupon_message}
            </p>
          )}

          {quote && (
            <div className="space-y-2 text-sm border-t border-[#DFCFC1] pt-4 tabular-nums">
              <div className="flex justify-between text-[#7F6759]">
                <span>Subtotal</span>
                <span>{formatINR(quote.subtotal)}</span>
              </div>
              {quote.discount > 0 && (
                <div className="flex justify-between text-[#7B2D41]">
                  <span>Discount ({quote.coupon_code})</span>
                  <span>−{formatINR(quote.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#7F6759]">
                <span>Shipping</span>
                <span>{quote.shipping_fee === 0 ? 'Complimentary' : formatINR(quote.shipping_fee)}</span>
              </div>
              <div className="flex justify-between text-[#7F6759]">
                <span>GST ({settings?.tax_rate_percent ?? 12}%)</span>
                <span>{formatINR(quote.tax_amount)}</span>
              </div>
              <div className="flex justify-between font-medium text-lg text-[#5C1D2E] border-t border-[#DFCFC1] pt-3">
                <span>Total</span>
                <span>{formatINR(quote.total)}</span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={placing}
            className="w-full py-3.5 bg-[#5C1D2E] text-[#F4ECE4] text-xs font-medium uppercase tracking-[0.12em] hover:bg-[#3E121F] disabled:bg-[#A99080] cursor-pointer"
          >
            {placing ? 'Placing Order...' : 'Place Order'}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#7F6759]">
            <Lock size={12} />
            <span>Totals &amp; inventory verified securely on the server.</span>
          </p>
        </aside>
      </form>
    </div>
  );
}
