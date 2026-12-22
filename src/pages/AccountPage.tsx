import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { LogOut, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import {
  formatDate,
  formatINR,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../lib/format.ts';
import type { Address, Order } from '../types.ts';
import { SoleraImage } from '../components/SoleraUI.tsx';

export function AccountPage({ section = 'overview' }: { section?: string }) {
  const { user, loading, logout, updateUserProfile, wishlistItems, toggleWishlist, addToCart, notify } =
    useStore();
  const { id } = useParams();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [profileForm, setProfileForm] = useState({ full_name: '', phone: '' });
  const [newAddress, setNewAddress] = useState({
    recipient_name: '',
    phone: '',
    address_line: '',
    city: '',
    state: '',
    postal_code: '',
    is_default: false,
  });

  useEffect(() => {
    document.title = 'My Account — SOLÉRA';
    if (!user) return;
    setProfileForm({ full_name: user.full_name, phone: user.phone || '' });
    apiRequest<{ orders: Order[] }>('/api/orders').then((r) => setOrders(r.orders)).catch(() => {});
    apiRequest<{ addresses: Address[] }>('/api/account/addresses')
      .then((r) => setAddresses(r.addresses))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (section === 'order-detail' && id && user) {
      apiRequest<{ order: Order }>(`/api/orders/${id}`)
        .then((r) => setSelectedOrder(r.order))
        .catch(() => setSelectedOrder(null));
    }
  }, [section, id, user]);

  if (loading) {
    return <div className="max-w-5xl mx-auto px-5 py-20 text-sm text-[#7F6759]">Loading account...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<{ user: typeof user }>('/api/account/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm),
      });
      if (res.user) updateUserProfile(res.user);
      notify('Profile updated.', 'success');
    } catch (err: any) {
      notify(err?.message || 'Unable to update profile.', 'error');
    }
  }

  async function addAddress(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<{ address: Address }>('/api/account/addresses', {
        method: 'POST',
        body: JSON.stringify(newAddress),
      });
      setAddresses((prev) =>
        res.address.is_default
          ? [...prev.map((a) => ({ ...a, is_default: false })), res.address]
          : [...prev, res.address]
      );
      setNewAddress({
        recipient_name: '',
        phone: '',
        address_line: '',
        city: '',
        state: '',
        postal_code: '',
        is_default: false,
      });
      notify('Address saved.', 'success');
    } catch (err: any) {
      notify(err?.message || 'Unable to save address.', 'error');
    }
  }

  async function deleteAddress(addrId: string) {
    await apiRequest(`/api/account/addresses/${addrId}`, { method: 'DELETE' });
    setAddresses((prev) => prev.filter((a) => a.id !== addrId));
    notify('Address removed.');
  }

  const navItems = [
    { key: 'overview', label: 'Overview', to: '/account' },
    { key: 'orders', label: 'Orders', to: '/account/orders' },
    { key: 'profile', label: 'Profile', to: '/account/profile' },
    { key: 'addresses', label: 'Addresses', to: '/account/addresses' },
    { key: 'wishlist', label: 'Wishlist', to: '/account/wishlist' },
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DFCFC1] pb-6 mb-10">
        <div>
          <p className="text-xs tracking-[0.16em] uppercase text-[#85701C] mb-1">
            Account
          </p>
          <h1 className="font-serif text-4xl text-[#5C1D2E]">
            Welcome, {user.full_name}
          </h1>
        </div>
        <div className="flex items-center gap-4">
          {user.role === 'admin' && (
            <Link
              to="/admin"
              className="px-4 py-2 border border-[#5C1D2E] text-xs uppercase tracking-wider text-[#5C1D2E]"
            >
              Admin Studio
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 text-xs text-[#7F6759] hover:text-[#5C1D2E] cursor-pointer"
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
        <nav className="md:col-span-3 flex md:flex-col gap-2 overflow-x-auto pb-2 md:pb-0">
          {navItems.map((item) => {
            const active =
              section === item.key || (section === 'order-detail' && item.key === 'orders');
            return (
              <Link
                key={item.key}
                to={item.to}
                className={`px-3 py-2 text-sm whitespace-nowrap border-b md:border-b-0 md:border-l transition-colors ${
                  active
                    ? 'border-[#5C1D2E] text-[#5C1D2E] font-medium'
                    : 'border-transparent text-[#7F6759] hover:text-[#5C1D2E]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="md:col-span-9">
          {section === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="p-5 bg-[#FAF5F0] border border-[#DFCFC1]">
                  <p className="text-xs text-[#7F6759]">Orders Placed</p>
                  <p className="font-serif text-3xl mt-1 tabular-nums">{orders.length}</p>
                </div>
                <div className="p-5 bg-[#FAF5F0] border border-[#DFCFC1]">
                  <p className="text-xs text-[#7F6759]">Wishlist Items</p>
                  <p className="font-serif text-3xl mt-1 tabular-nums">{wishlistItems.length}</p>
                </div>
                <div className="p-5 bg-[#FAF5F0] border border-[#DFCFC1]">
                  <p className="text-xs text-[#7F6759]">Saved Addresses</p>
                  <p className="font-serif text-3xl mt-1 tabular-nums">{addresses.length}</p>
                </div>
              </div>

              <div>
                <h2 className="font-serif text-2xl text-[#5C1D2E] mb-4">Recent Orders</h2>
                {orders.length === 0 ? (
                  <p className="text-sm text-[#7F6759]">No orders yet.</p>
                ) : (
                  <div className="divide-y divide-[#DFCFC1] border-y border-[#DFCFC1]">
                    {orders.slice(0, 4).map((o) => (
                      <Link
                        key={o.id}
                        to={`/account/orders/${o.id}`}
                        className="py-4 flex items-center justify-between gap-4 hover:bg-[#FAF5F0] px-2 -mx-2"
                      >
                        <div>
                          <p className="font-mono text-xs text-[#5C1D2E]">{o.order_number}</p>
                          <p className="text-xs text-[#7F6759] mt-0.5">
                            {formatDate(o.created_at)} · {ORDER_STATUS_LABELS[o.order_status]}
                          </p>
                        </div>
                        <span className="text-sm font-medium tabular-nums">
                          {formatINR(o.total)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {section === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-serif text-3xl text-[#5C1D2E] mb-4">Order History</h2>
              {orders.length === 0 ? (
                <p className="text-sm text-[#7F6759]">You have not placed any orders yet.</p>
              ) : (
                orders.map((o) => (
                  <Link
                    key={o.id}
                    to={`/account/orders/${o.id}`}
                    className="block p-5 bg-[#FAF5F0] border border-[#DFCFC1] hover:border-[#5C1D2E] transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-sm text-[#5C1D2E]">{o.order_number}</p>
                        <p className="text-xs text-[#7F6759] mt-1">
                          {formatDate(o.created_at)} · {o.items.length} item(s) ·{' '}
                          {ORDER_STATUS_LABELS[o.order_status]}
                        </p>
                      </div>
                      <span className="text-base font-medium tabular-nums">
                        {formatINR(o.total)}
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          )}

          {section === 'order-detail' && selectedOrder && (
            <div className="bg-[#FAF5F0] border border-[#DFCFC1] p-6 md:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DFCFC1] pb-4">
                <div>
                  <p className="font-mono text-sm text-[#5C1D2E]">{selectedOrder.order_number}</p>
                  <p className="text-xs text-[#7F6759] mt-1">
                    Placed {formatDate(selectedOrder.created_at)}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-medium text-[#5C1D2E]">
                    {ORDER_STATUS_LABELS[selectedOrder.order_status]}
                  </p>
                  <p className="text-[#7F6759] mt-0.5">
                    {PAYMENT_STATUS_LABELS[selectedOrder.payment_status]}
                  </p>
                  {selectedOrder.tracking_number && (
                    <p className="font-mono text-[#7B2D41] mt-1">
                      Tracking: {selectedOrder.tracking_number}
                    </p>
                  )}
                </div>
              </div>

              <div className="divide-y divide-[#E8DBD0]">
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="py-3 flex justify-between gap-4 text-sm">
                    <div>
                      <p className="font-serif text-lg text-[#5C1D2E]">{item.product_name_snapshot}</p>
                      <p className="text-xs text-[#7F6759]">
                        {item.variant_snapshot} × {item.quantity}
                      </p>
                    </div>
                    <span className="tabular-nums">{formatINR(item.line_total)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#DFCFC1] pt-4 text-sm space-y-1 tabular-nums">
                <div className="flex justify-between text-[#7F6759]">
                  <span>Subtotal</span><span>{formatINR(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.discount > 0 && (
                  <div className="flex justify-between text-[#7B2D41]">
                    <span>Discount</span><span>−{formatINR(selectedOrder.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#7F6759]">
                  <span>Shipping</span><span>{formatINR(selectedOrder.shipping_fee)}</span>
                </div>
                <div className="flex justify-between text-[#7F6759]">
                  <span>Tax</span><span>{formatINR(selectedOrder.tax_amount)}</span>
                </div>
                <div className="flex justify-between font-medium text-base pt-2 border-t border-[#DFCFC1]">
                  <span>Total</span><span>{formatINR(selectedOrder.total)}</span>
                </div>
              </div>

              <div className="text-xs text-[#7F6759] pt-2">
                <p className="font-medium text-[#5C1D2E] mb-1">Delivery Address</p>
                <p>{selectedOrder.shipping_address_snapshot.recipient_name}</p>
                <p>{selectedOrder.shipping_address_snapshot.address_line}</p>
                <p>
                  {selectedOrder.shipping_address_snapshot.city},{' '}
                  {selectedOrder.shipping_address_snapshot.state}{' '}
                  {selectedOrder.shipping_address_snapshot.postal_code}
                </p>
                <p>{selectedOrder.shipping_address_snapshot.phone}</p>
              </div>
            </div>
          )}

          {section === 'profile' && (
            <form onSubmit={saveProfile} className="max-w-md space-y-4 bg-[#FAF5F0] border border-[#DFCFC1] p-6">
              <h2 className="font-serif text-3xl text-[#5C1D2E] mb-2">Profile Details</h2>
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Full Name</label>
                <input
                  required
                  value={profileForm.full_name}
                  onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                  className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Email</label>
                <input
                  disabled
                  value={user.email}
                  className="w-full bg-[#FBF5DA] border border-[#DFCFC1] px-3 py-2 text-sm text-[#7F6759]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Phone</label>
                <input
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#5C1D2E] text-[#F4ECE4] text-xs uppercase tracking-wider cursor-pointer"
              >
                Save Changes
              </button>
            </form>
          )}

          {section === 'addresses' && (
            <div className="space-y-8">
              <h2 className="font-serif text-3xl text-[#5C1D2E]">Saved Addresses</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                  <div key={addr.id} className="p-5 bg-[#FAF5F0] border border-[#DFCFC1] relative">
                    <button
                      type="button"
                      onClick={() => void deleteAddress(addr.id)}
                      aria-label="Delete address"
                      className="absolute top-4 right-4 text-[#A99080] hover:text-[#8F3A2F] cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                    <p className="font-medium text-sm text-[#5C1D2E]">
                      {addr.recipient_name} {addr.is_default ? '· Default' : ''}
                    </p>
                    <p className="text-xs text-[#7F6759] mt-1">{addr.address_line}</p>
                    <p className="text-xs text-[#7F6759]">
                      {addr.city}, {addr.state} {addr.postal_code}
                    </p>
                    <p className="text-xs text-[#7F6759] mt-1">{addr.phone}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={addAddress} className="bg-[#FAF5F0] border border-[#DFCFC1] p-6 space-y-4">
                <h3 className="font-serif text-2xl text-[#5C1D2E]">Add New Address</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required placeholder="Recipient Name" value={newAddress.recipient_name} onChange={(e) => setNewAddress({ ...newAddress, recipient_name: e.target.value })} className="bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
                  <input required placeholder="Phone" value={newAddress.phone} onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })} className="bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
                </div>
                <input required placeholder="Street Address" value={newAddress.address_line} onChange={(e) => setNewAddress({ ...newAddress, address_line: e.target.value })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input required placeholder="City" value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} className="bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
                  <input required placeholder="State" value={newAddress.state} onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })} className="bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
                  <input required placeholder="Postal Code" value={newAddress.postal_code} onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })} className="bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
                </div>
                <label className="flex items-center gap-2 text-xs text-[#3E121F]">
                  <input type="checkbox" checked={newAddress.is_default} onChange={(e) => setNewAddress({ ...newAddress, is_default: e.target.checked })} className="accent-[#5C1D2E]" />
                  <span>Set as default address</span>
                </label>
                <button type="submit" className="px-6 py-2.5 bg-[#5C1D2E] text-[#F4ECE4] text-xs uppercase tracking-wider cursor-pointer">
                  Save Address
                </button>
              </form>
            </div>
          )}

          {section === 'wishlist' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl text-[#5C1D2E]">Saved Wishlist</h2>
              {wishlistItems.length === 0 ? (
                <p className="text-sm text-[#7F6759]">No saved candles yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {wishlistItems.map((item) => {
                    const p = item.product;
                    if (!p) return null;
                    return (
                      <div key={item.id} className="bg-[#FAF5F0] border border-[#DFCFC1] flex gap-4 p-4">
                        <div className="w-24 shrink-0">
                          <SoleraImage src={p.images?.[0]?.image_url} alt={p.name} aspect="aspect-[4/3]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <Link to={`/product/${p.slug}`} className="font-serif text-xl text-[#5C1D2E]">{p.name}</Link>
                          <p className="text-xs text-[#7F6759] tabular-nums mt-0.5">{formatINR(p.price)}</p>
                          <div className="mt-3 flex gap-3 text-xs">
                            <button type="button" onClick={(e) => void addToCart(p, undefined, 1, true, e.currentTarget)} className="text-[#5C1D2E] underline cursor-pointer">Move to Bag</button>
                            <button type="button" onClick={() => void toggleWishlist(p)} className="text-[#7F6759] hover:text-[#8F3A2F] cursor-pointer">Remove</button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
