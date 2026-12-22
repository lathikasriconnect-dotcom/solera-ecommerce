import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Image as ImageIcon,
  LogOut,
  Plus,
  Trash2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import {
  formatDate,
  formatINR,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../lib/format.ts';
import type {
  AdminOverview,
  Category,
  Collection,
  Coupon,
  Order,
  Product,
  Review,
  SiteSettings,
} from '../types.ts';
import { ConfirmModal, SoleraImage, SoleraLogo } from '../components/SoleraUI.tsx';

type AdminSection =
  | 'overview'
  | 'products'
  | 'product-new'
  | 'product-edit'
  | 'orders'
  | 'order-detail'
  | 'customers'
  | 'inventory'
  | 'coupons'
  | 'reviews'
  | 'content';

export function AdminPage({ section }: { section: AdminSection }) {
  const { user, loading, adminSetupRequired, setupAdmin, login, logout, notify, refreshBootstrap } =
    useStore();
  const navigate = useNavigate();
  const { id } = useParams();

  // First-run claim form state
  const [setupForm, setSetupForm] = useState({
    full_name: '',
    email: '',
    password: '',
    setup_code: '',
  });
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [authBusy, setAuthBusy] = useState(false);

  // Admin data states
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settingsForm, setSettingsForm] = useState<Partial<SiteSettings>>({});
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: string; label: string } | null>(null);

  // Product editor state
  const [prodForm, setProdForm] = useState({
    name: '',
    category_id: 'cat-floral',
    short_description: '',
    description: '',
    price: 1650,
    compare_at_price: '' as string | number,
    fragrance_family: 'Floral',
    top_notes: '',
    middle_notes: '',
    base_notes: '',
    burn_time: '45–50 hrs',
    intensity: 'Balanced',
    featured: false,
    bestseller: false,
    active: true,
    stock_quantity: 20,
    image_url: '/src/assets/images/solera_floral_candle_1797888536832.jpg',
    collection_ids: [] as string[],
  });

  // Coupon form
  const [couponForm, setCouponForm] = useState({
    code: '',
    discount_type: 'percentage' as 'percentage' | 'fixed',
    discount_value: 10,
    minimum_order_value: 1000,
  });

  const loadAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    try {
      const [ov, pr, or, cu, cp, rv, bt] = await Promise.all([
        apiRequest<{ overview: AdminOverview }>('/api/admin/overview'),
        apiRequest<{ products: Product[]; categories: Category[]; collections: Collection[] }>('/api/admin/products'),
        apiRequest<{ orders: Order[] }>('/api/admin/orders'),
        apiRequest<{ customers: any[]; subscribers: any[] }>('/api/admin/customers'),
        apiRequest<{ coupons: Coupon[] }>('/api/admin/coupons'),
        apiRequest<{ reviews: Review[] }>('/api/admin/reviews'),
        apiRequest<{ settings: SiteSettings }>('/api/bootstrap'),
      ]);
      setOverview(ov.overview);
      setProducts(pr.products);
      setCategories(pr.categories);
      setCollections(pr.collections);
      setOrders(or.orders);
      setCustomers(cu.customers);
      setSubscribers(cu.subscribers);
      setCoupons(cp.coupons);
      setReviews(rv.reviews);
      setSettingsForm(bt.settings);
    } catch (err: any) {
      notify(err?.message || 'Unable to load admin data.', 'error');
    }
  }, [user, notify]);

  useEffect(() => {
    document.title = 'Admin Studio — SOLÉRA';
    void loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    if (section === 'product-edit' && id && products.length > 0) {
      const target = products.find((p) => p.id === id);
      if (target) {
        setProdForm({
          name: target.name,
          category_id: target.category_id,
          short_description: target.short_description,
          description: target.description,
          price: target.price,
          compare_at_price: target.compare_at_price ?? '',
          fragrance_family: target.fragrance_family,
          top_notes: target.top_notes,
          middle_notes: target.middle_notes,
          base_notes: target.base_notes,
          burn_time: target.burn_time,
          intensity: target.intensity,
          featured: target.featured,
          bestseller: target.bestseller,
          active: target.active,
          stock_quantity: target.variants?.[0]?.stock_quantity ?? 0,
          image_url: target.images?.[0]?.image_url || '',
          collection_ids: target.collection_ids || [],
        });
      }
    }
  }, [section, id, products]);

  if (loading) {
    return <div className="p-12 text-sm text-[#7F6759]">Loading studio portal...</div>;
  }

  // First-run inline Admin Setup / Claim Form (no hardcoded passwords!)
  if (adminSetupRequired) {
    return (
      <div className="min-h-screen bg-[#F4ECE4] flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-[#FAF5F0] border border-[#DFCFC1] p-8">
          <SoleraLogo />
          <p className="mt-6 text-xs tracking-[0.16em] uppercase text-[#85701C]">
            First-Run Setup
          </p>
          <h1 className="font-serif text-3xl text-[#5C1D2E] mt-1">
            Claim Admin Studio
          </h1>
          <p className="mt-2 text-xs text-[#7F6759] leading-relaxed">
            No administrator password has been configured yet. Create the first administrator account below. This one-time setup locks automatically once claimed.
          </p>
          <form
            className="mt-6 space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setAuthBusy(true);
              try {
                await setupAdmin(setupForm);
                notify('Administrator account claimed.', 'success');
              } catch (err: any) {
                notify(err?.message || 'Setup failed.', 'error');
              } finally {
                setAuthBusy(false);
              }
            }}
          >
            <input
              required
              placeholder="Administrator Name"
              value={setupForm.full_name}
              onChange={(e) => setSetupForm({ ...setupForm, full_name: e.target.value })}
              className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm"
            />
            <input
              required
              type="email"
              placeholder="Admin Email"
              value={setupForm.email}
              onChange={(e) => setSetupForm({ ...setupForm, email: e.target.value })}
              className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm"
            />
            <input
              required
              minLength={8}
              type="password"
              placeholder="Choose Password (min. 8 chars)"
              value={setupForm.password}
              onChange={(e) => setSetupForm({ ...setupForm, password: e.target.value })}
              className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              placeholder="Optional Setup Code (if set in Secrets)"
              value={setupForm.setup_code}
              onChange={(e) => setSetupForm({ ...setupForm, setup_code: e.target.value })}
              className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 bg-[#5C1D2E] text-[#F4ECE4] text-xs font-medium uppercase tracking-[0.12em] cursor-pointer"
            >
              {authBusy ? 'Creating Admin...' : 'Claim Administrator Access'}
            </button>
          </form>
          <Link to="/" className="mt-5 inline-flex items-center gap-1.5 text-xs text-[#7F6759]">
            <ArrowLeft size={12} /> Return to storefront
          </Link>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#F4ECE4] flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-[#FAF5F0] border border-[#DFCFC1] p-8">
          <SoleraLogo />
          <h1 className="font-serif text-3xl text-[#5C1D2E] mt-6">Admin Sign In</h1>
          <p className="mt-1 text-xs text-[#7F6759]">
            Sign in with an authorized administrator account to manage SOLÉRA.
          </p>
          <form
            className="mt-6 space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setAuthBusy(true);
              try {
                const signed = await login(loginForm.email, loginForm.password);
                if (signed.role !== 'admin') {
                  notify('This account does not have administrator access.', 'error');
                }
              } catch (err: any) {
                notify(err?.message || 'Sign in failed.', 'error');
              } finally {
                setAuthBusy(false);
              }
            }}
          >
            <input
              required
              type="email"
              placeholder="Admin Email"
              value={loginForm.email}
              onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
              className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm"
            />
            <input
              required
              type="password"
              placeholder="Password"
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 bg-[#5C1D2E] text-[#F4ECE4] text-xs font-medium uppercase tracking-[0.12em] cursor-pointer"
            >
              {authBusy ? 'Signing In...' : 'Enter Admin Studio'}
            </button>
          </form>
          <Link to="/" className="mt-5 inline-flex items-center gap-1.5 text-xs text-[#7F6759]">
            <ArrowLeft size={12} /> Return to storefront
          </Link>
        </div>
      </div>
    );
  }

  async function handleImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      notify('Please choose an image under 4 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiRequest<{ url: string }>('/api/admin/upload', {
          method: 'POST',
          body: JSON.stringify({ dataUrl: String(reader.result) }),
        });
        setProdForm((prev) => ({ ...prev, image_url: res.url }));
        notify('Product image uploaded.', 'success');
      } catch (err: any) {
        notify(err?.message || 'Image upload failed.', 'error');
      }
    };
    reader.readAsDataURL(file);
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      ...prodForm,
      price: Number(prodForm.price),
      compare_at_price: prodForm.compare_at_price ? Number(prodForm.compare_at_price) : null,
      stock_quantity: Number(prodForm.stock_quantity),
    };
    try {
      if (section === 'product-edit' && id) {
        await apiRequest(`/api/admin/products/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Candle updated.', 'success');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Candle created.', 'success');
      }
      await loadAdminData();
      navigate('/admin/products');
    } catch (err: any) {
      notify(err?.message || 'Failed to save product.', 'error');
    }
  }

  async function updateOrder(orderId: string, patch: Record<string, any>) {
    try {
      await apiRequest(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      notify('Order updated.', 'success');
      await loadAdminData();
    } catch (err: any) {
      notify(err?.message || 'Could not update order.', 'error');
    }
  }

  async function updateVariantStock(product: Product, variantId: string, nextStock: number) {
    try {
      await apiRequest(`/api/admin/products/${product.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          variants: [{ id: variantId, stock_quantity: Math.max(0, nextStock) }],
        }),
      });
      notify('Stock quantity updated.', 'success');
      await loadAdminData();
    } catch (err: any) {
      notify(err?.message || 'Failed to update stock.', 'error');
    }
  }

  const adminNav = [
    { key: 'overview', label: 'Overview', to: '/admin' },
    { key: 'products', label: 'Products', to: '/admin/products' },
    { key: 'orders', label: 'Orders', to: '/admin/orders' },
    { key: 'inventory', label: 'Inventory', to: '/admin/inventory' },
    { key: 'customers', label: 'Customers', to: '/admin/customers' },
    { key: 'coupons', label: 'Coupons', to: '/admin/coupons' },
    { key: 'reviews', label: 'Reviews', to: '/admin/reviews' },
    { key: 'content', label: 'Storefront', to: '/admin/content' },
  ];

  const selectedOrder = section === 'order-detail' ? orders.find((o) => o.id === id) : null;

  return (
    <div className="min-h-screen bg-[#F4ECE4] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-60 bg-[#5C1D2E] text-[#F4ECE4] p-6 flex flex-col shrink-0">
        <div className="flex items-center justify-between lg:block">
          <Link to="/admin">
            <SoleraLogo light />
          </Link>
          <p className="text-[11px] tracking-[0.14em] uppercase text-[#A99080] lg:mt-2">
            Admin Studio
          </p>
        </div>

        <nav className="mt-6 flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 text-sm">
          {adminNav.map((item) => {
            const active =
              section === item.key ||
              (item.key === 'products' && (section === 'product-new' || section === 'product-edit')) ||
              (item.key === 'orders' && section === 'order-detail');
            return (
              <Link
                key={item.key}
                to={item.to}
                className={`px-3 py-2 whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#3E121F] text-[#F4ECE4] font-medium'
                    : 'text-[#DFCFC1] hover:text-[#FFFFFF] hover:bg-[#4A1625]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto pt-6 border-t border-[#3E121F] hidden lg:flex flex-col gap-2 text-xs">
          <Link to="/" className="text-[#DFCFC1] hover:text-[#FFFFFF]">
            ← View Live Storefront
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 text-[#A99080] hover:text-[#F4ECE4] cursor-pointer mt-1"
          >
            <LogOut size={13} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 p-5 md:p-10 overflow-x-auto">
        {section === 'overview' && overview && (
          <div className="space-y-8 max-w-6xl">
            <h1 className="font-serif text-4xl text-[#5C1D2E]">Dashboard Overview</h1>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 bg-[#FAF5F0] border border-[#DFCFC1]">
                <p className="text-xs text-[#7F6759]">Total Sales</p>
                <p className="font-serif text-3xl mt-1 tabular-nums">{formatINR(overview.total_sales)}</p>
              </div>
              <div className="p-5 bg-[#FAF5F0] border border-[#DFCFC1]">
                <p className="text-xs text-[#7F6759]">Total Orders</p>
                <p className="font-serif text-3xl mt-1 tabular-nums">{overview.total_orders}</p>
                <p className="text-[11px] text-[#85701C] mt-1 tabular-nums">
                  {overview.pending_orders} active · {overview.completed_orders} delivered
                </p>
              </div>
              <div className="p-5 bg-[#FAF5F0] border border-[#DFCFC1]">
                <p className="text-xs text-[#7F6759]">Customers</p>
                <p className="font-serif text-3xl mt-1 tabular-nums">{overview.total_customers}</p>
                <p className="text-[11px] text-[#7F6759] mt-1 tabular-nums">
                  {overview.newsletter_count} journal subscribers
                </p>
              </div>
              <div className="p-5 bg-[#FAF5F0] border border-[#DFCFC1]">
                <p className="text-xs text-[#7F6759]">Pending Reviews</p>
                <p className="font-serif text-3xl mt-1 tabular-nums">{overview.pending_reviews}</p>
                <p className="text-[11px] text-[#7F6759] mt-1 tabular-nums">
                  {overview.low_stock_products.length} low-stock variants
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-[#FAF5F0] border border-[#DFCFC1] p-6">
                <h2 className="font-serif text-2xl text-[#5C1D2E] mb-4">Recent Orders</h2>
                {overview.recent_orders.length === 0 ? (
                  <p className="text-sm text-[#7F6759]">No customer orders recorded yet.</p>
                ) : (
                  <div className="divide-y divide-[#DFCFC1]">
                    {overview.recent_orders.map((o) => (
                      <Link
                        key={o.id}
                        to={`/admin/orders/${o.id}`}
                        className="py-3 flex items-center justify-between gap-4 hover:bg-[#EDE0E1] px-2 -mx-2"
                      >
                        <div>
                          <p className="font-mono text-xs text-[#5C1D2E]">{o.order_number}</p>
                          <p className="text-xs text-[#7F6759]">
                            {o.shipping_address_snapshot.recipient_name} · {ORDER_STATUS_LABELS[o.order_status]}
                          </p>
                        </div>
                        <span className="text-sm font-medium tabular-nums">{formatINR(o.total)}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 bg-[#FAF5F0] border border-[#DFCFC1] p-6">
                <h2 className="font-serif text-2xl text-[#5C1D2E] mb-4">Low-Stock Alerts</h2>
                {overview.low_stock_products.length === 0 ? (
                  <p className="text-sm text-[#7F6759]">All variants are comfortably stocked.</p>
                ) : (
                  <div className="divide-y divide-[#DFCFC1] text-xs">
                    {overview.low_stock_products.map((item) => (
                      <div key={item.sku} className="py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-[#5C1D2E]">{item.product_name}</p>
                          <p className="text-[#7F6759]">{item.variant_name}</p>
                        </div>
                        <span className="font-mono text-[#8F3A2F] tabular-nums">
                          {item.stock_quantity} left
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {section === 'products' && (
          <div className="max-w-6xl space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h1 className="font-serif text-4xl text-[#5C1D2E]">Products ({products.length})</h1>
              <Link
                to="/admin/products/new"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#5C1D2E] text-[#F4ECE4] text-xs uppercase tracking-wider"
              >
                <Plus size={14} /> Add Candle
              </Link>
            </div>

            <div className="bg-[#FAF5F0] border border-[#DFCFC1] overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#DFCFC1] text-xs uppercase tracking-wider text-[#7F6759]">
                  <tr>
                    <th className="p-3.5">Candle</th>
                    <th className="p-3.5">Family</th>
                    <th className="p-3.5">Price</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFCFC1]">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3.5 flex items-center gap-3 min-w-[220px]">
                        <div className="w-12 shrink-0">
                          <SoleraImage src={p.images?.[0]?.image_url} alt={p.name} aspect="aspect-[4/3]" />
                        </div>
                        <div>
                          <p className="font-medium text-[#5C1D2E]">{p.name}</p>
                          <p className="text-xs text-[#7F6759]">
                            {p.featured ? 'Featured' : ''}
                            {p.featured && p.bestseller ? ' · ' : ''}
                            {p.bestseller ? 'Bestseller' : ''}
                          </p>
                        </div>
                      </td>
                      <td className="p-3.5 text-xs text-[#7F6759]">{p.fragrance_family}</td>
                      <td className="p-3.5 tabular-nums text-xs">{formatINR(p.price)}</td>
                      <td className="p-3.5 text-xs">
                        {p.active ? 'Active' : 'Archived'}
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap space-x-3 text-xs">
                        <Link to={`/admin/products/${p.id}`} className="text-[#5C1D2E] underline">
                          Edit
                        </Link>
                        {p.active && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({ type: 'product', id: p.id, label: p.name })
                            }
                            className="text-[#8F3A2F] hover:underline cursor-pointer"
                          >
                            Archive
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(section === 'product-new' || section === 'product-edit') && (
          <form onSubmit={saveProduct} className="max-w-3xl space-y-6 bg-[#FAF5F0] border border-[#DFCFC1] p-6 md:p-8">
            <div className="flex items-center justify-between">
              <h1 className="font-serif text-3xl text-[#5C1D2E]">
                {section === 'product-edit' ? 'Edit Candle' : 'New Candle'}
              </h1>
              <Link to="/admin/products" className="text-xs text-[#7F6759] underline">
                Back to list
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Product Name *</label>
                <input required value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Fragrance Family</label>
                <select value={prodForm.fragrance_family} onChange={(e) => setProdForm({ ...prodForm, fragrance_family: e.target.value })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm">
                  {['Floral', 'Woody', 'Fresh', 'Gourmand', 'Citrus', 'Gift Sets'].map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Price (INR) *</label>
                <input required type="number" min={1} value={prodForm.price} onChange={(e) => setProdForm({ ...prodForm, price: Number(e.target.value) })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Compare-at Price</label>
                <input type="number" min={0} value={prodForm.compare_at_price} onChange={(e) => setProdForm({ ...prodForm, compare_at_price: e.target.value })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Initial Stock</label>
                <input type="number" min={0} value={prodForm.stock_quantity} onChange={(e) => setProdForm({ ...prodForm, stock_quantity: Number(e.target.value) })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#7F6759] mb-1">Category</label>
              <select value={prodForm.category_id} onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#7F6759] mb-1">Short Description *</label>
              <input required value={prodForm.short_description} onChange={(e) => setProdForm({ ...prodForm, short_description: e.target.value })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
            </div>

            <div>
              <label className="block text-xs text-[#7F6759] mb-1">Full Description *</label>
              <textarea required rows={3} value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input required placeholder="Top notes" value={prodForm.top_notes} onChange={(e) => setProdForm({ ...prodForm, top_notes: e.target.value })} className="bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
              <input required placeholder="Middle notes" value={prodForm.middle_notes} onChange={(e) => setProdForm({ ...prodForm, middle_notes: e.target.value })} className="bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
              <input required placeholder="Base notes" value={prodForm.base_notes} onChange={(e) => setProdForm({ ...prodForm, base_notes: e.target.value })} className="bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
            </div>

            <div className="flex flex-wrap items-center gap-4 border-t border-[#DFCFC1] pt-4">
              <div className="w-28 shrink-0">
                <SoleraImage src={prodForm.image_url} alt="Preview" aspect="aspect-[4/3]" />
              </div>
              <div className="space-y-2 flex-1 min-w-[200px]">
                <label className="inline-flex items-center gap-2 px-4 py-2 border border-[#5C1D2E] text-xs cursor-pointer hover:bg-[#EDE0E1]">
                  <ImageIcon size={14} />
                  <span>Upload Product Image (JPEG/PNG/WebP)</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageFile} className="hidden" />
                </label>
                <p className="text-[11px] text-[#7F6759]">Or paste an image URL:</p>
                <input value={prodForm.image_url} onChange={(e) => setProdForm({ ...prodForm, image_url: e.target.value })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-1.5 text-xs" />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 text-xs text-[#5C1D2E]">
              <label className="flex items-center gap-2"><input type="checkbox" checked={prodForm.featured} onChange={(e) => setProdForm({ ...prodForm, featured: e.target.checked })} className="accent-[#5C1D2E]" /> Featured</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={prodForm.bestseller} onChange={(e) => setProdForm({ ...prodForm, bestseller: e.target.checked })} className="accent-[#5C1D2E]" /> Bestseller</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={prodForm.active} onChange={(e) => setProdForm({ ...prodForm, active: e.target.checked })} className="accent-[#5C1D2E]" /> Active on Storefront</label>
            </div>

            <button type="submit" className="px-7 py-3 bg-[#5C1D2E] text-[#F4ECE4] text-xs uppercase tracking-[0.12em] cursor-pointer">
              {section === 'product-edit' ? 'Save Changes' : 'Create Candle'}
            </button>
          </form>
        )}

        {section === 'orders' && (
          <div className="max-w-6xl space-y-6">
            <h1 className="font-serif text-4xl text-[#5C1D2E]">Orders ({orders.length})</h1>
            {orders.length === 0 ? (
              <p className="text-sm text-[#7F6759] bg-[#FAF5F0] border border-[#DFCFC1] p-8">
                No orders yet. Orders placed via checkout will appear here immediately.
              </p>
            ) : (
              <div className="bg-[#FAF5F0] border border-[#DFCFC1] overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-[#DFCFC1] text-xs uppercase tracking-wider text-[#7F6759]">
                    <tr>
                      <th className="p-3.5">Order</th>
                      <th className="p-3.5">Customer</th>
                      <th className="p-3.5">Total</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Payment</th>
                      <th className="p-3.5 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DFCFC1]">
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td className="p-3.5 font-mono text-xs">{o.order_number}</td>
                        <td className="p-3.5 text-xs">
                          <p className="text-[#5C1D2E]">{o.shipping_address_snapshot.recipient_name}</p>
                          <p className="text-[#7F6759]">{formatDate(o.created_at)}</p>
                        </td>
                        <td className="p-3.5 tabular-nums text-xs">{formatINR(o.total)}</td>
                        <td className="p-3.5 text-xs">{ORDER_STATUS_LABELS[o.order_status]}</td>
                        <td className="p-3.5 text-xs">{PAYMENT_STATUS_LABELS[o.payment_status]}</td>
                        <td className="p-3.5 text-right text-xs">
                          <Link to={`/admin/orders/${o.id}`} className="underline text-[#5C1D2E]">Manage</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {section === 'order-detail' && selectedOrder && (
          <div className="max-w-3xl bg-[#FAF5F0] border border-[#DFCFC1] p-6 md:p-8 space-y-6">
            <Link to="/admin/orders" className="text-xs text-[#7F6759] underline">← All Orders</Link>
            <div className="flex flex-wrap justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl text-[#5C1D2E]">{selectedOrder.order_number}</h1>
                <p className="text-xs text-[#7F6759] mt-1">{formatDate(selectedOrder.created_at)}</p>
              </div>
              <p className="font-serif text-3xl tabular-nums">{formatINR(selectedOrder.total)}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-[#7F6759] mb-1">Order Status</label>
                <select
                  value={selectedOrder.order_status}
                  onChange={(e) => void updateOrder(selectedOrder.id, { order_status: e.target.value })}
                  className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2"
                >
                  {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#7F6759] mb-1">Tracking Number</label>
                <input
                  defaultValue={selectedOrder.tracking_number || ''}
                  onBlur={(e) => void updateOrder(selectedOrder.id, { tracking_number: e.target.value.trim() || null })}
                  placeholder="Enter courier tracking ID"
                  className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2"
                />
              </div>
            </div>

            <div className="border-y border-[#DFCFC1] py-4 divide-y divide-[#FBF5DA] text-sm">
              {selectedOrder.items.map((oi) => (
                <div key={oi.id} className="py-2 flex justify-between">
                  <span>{oi.product_name_snapshot} ({oi.variant_snapshot}) × {oi.quantity}</span>
                  <span className="tabular-nums">{formatINR(oi.line_total)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'inventory' && (
          <div className="max-w-5xl space-y-6">
            <h1 className="font-serif text-4xl text-[#5C1D2E]">Inventory Management</h1>
            <div className="bg-[#FAF5F0] border border-[#DFCFC1] divide-y divide-[#DFCFC1]">
              {products.map((p) => (
                <div key={p.id} className="p-4 space-y-2">
                  <p className="font-serif text-xl text-[#5C1D2E]">{p.name}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    {p.variants.map((v) => (
                      <div key={v.id} className="p-3 bg-[#FFFFFF] border border-[#DFCFC1] flex items-center justify-between gap-2">
                        <div>
                          <p className="font-medium">{v.size}</p>
                          <p className="font-mono text-[10px] text-[#7F6759]">{v.sku}</p>
                        </div>
                        <input
                          type="number"
                          min={0}
                          defaultValue={v.stock_quantity}
                          onBlur={(e) => void updateVariantStock(p, v.id, Number(e.target.value))}
                          className="w-16 border border-[#DFCFC1] px-2 py-1 text-right tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'customers' && (
          <div className="max-w-5xl space-y-8">
            <h1 className="font-serif text-4xl text-[#5C1D2E]">Customers &amp; Subscribers</h1>
            <div className="bg-[#FAF5F0] border border-[#DFCFC1] p-6">
              <h2 className="font-serif text-2xl mb-4">Registered Customers ({customers.length})</h2>
              {customers.length === 0 ? (
                <p className="text-sm text-[#7F6759]">No registered customers yet.</p>
              ) : (
                <div className="divide-y divide-[#DFCFC1] text-sm">
                  {customers.map((c) => (
                    <div key={c.id} className="py-3 flex justify-between gap-4">
                      <div>
                        <p className="font-medium text-[#5C1D2E]">{c.full_name}</p>
                        <p className="text-xs text-[#7F6759]">{c.email}</p>
                      </div>
                      <p className="text-xs tabular-nums text-[#3E121F]">
                        {c.order_count} order(s) · {formatINR(c.total_spent)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#FAF5F0] border border-[#DFCFC1] p-6">
              <h2 className="font-serif text-2xl mb-4">Journal Subscribers ({subscribers.length})</h2>
              {subscribers.length === 0 ? (
                <p className="text-sm text-[#7F6759]">No newsletter subscribers yet.</p>
              ) : (
                <div className="divide-y divide-[#DFCFC1] text-xs">
                  {subscribers.map((s) => (
                    <div key={s.id} className="py-2 flex justify-between">
                      <span>{s.email}</span>
                      <span className="text-[#7F6759]">{formatDate(s.subscribed_at)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {section === 'coupons' && (
          <div className="max-w-4xl space-y-6">
            <h1 className="font-serif text-4xl text-[#5C1D2E]">Coupons &amp; Discounts</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await apiRequest('/api/admin/coupons', {
                    method: 'POST',
                    body: JSON.stringify({
                      ...couponForm,
                      discount_value: Number(couponForm.discount_value),
                      minimum_order_value: Number(couponForm.minimum_order_value),
                    }),
                  });
                  setCouponForm({ code: '', discount_type: 'percentage', discount_value: 10, minimum_order_value: 1000 });
                  notify('Coupon created.', 'success');
                  await loadAdminData();
                } catch (err: any) {
                  notify(err?.message || 'Unable to create coupon.', 'error');
                }
              }}
              className="bg-[#FAF5F0] border border-[#DFCFC1] p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end text-xs"
            >
              <input required placeholder="CODE" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} className="bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 uppercase" />
              <select value={couponForm.discount_type} onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value as 'percentage' | 'fixed' })} className="bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2">
                <option value="percentage">Percent (%)</option>
                <option value="fixed">Fixed (₹)</option>
              </select>
              <input required type="number" min={1} value={couponForm.discount_value} onChange={(e) => setCouponForm({ ...couponForm, discount_value: Number(e.target.value) })} className="bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2" placeholder="Value" />
              <input required type="number" min={0} value={couponForm.minimum_order_value} onChange={(e) => setCouponForm({ ...couponForm, minimum_order_value: Number(e.target.value) })} className="bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2" placeholder="Min order" />
              <button type="submit" className="py-2 bg-[#5C1D2E] text-[#F4ECE4] uppercase tracking-wider cursor-pointer">Add Coupon</button>
            </form>

            <div className="bg-[#FAF5F0] border border-[#DFCFC1] divide-y divide-[#DFCFC1]">
              {coupons.map((c) => (
                <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div>
                    <p className="font-mono text-sm font-medium text-[#5C1D2E]">{c.code}</p>
                    <p className="text-[#7F6759]">
                      {c.discount_type === 'percentage' ? `${c.discount_value}% off` : `${formatINR(c.discount_value)} off`} · Min {formatINR(c.minimum_order_value)} · Used {c.used_count} times
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/coupons/${c.id}`, {
                          method: 'PUT',
                          body: JSON.stringify({ active: !c.active }),
                        });
                        await loadAdminData();
                      }}
                      className="underline cursor-pointer"
                    >
                      {c.active ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'coupon', id: c.id, label: c.code })}
                      className="text-[#8F3A2F] cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'reviews' && (
          <div className="max-w-4xl space-y-6">
            <h1 className="font-serif text-4xl text-[#5C1D2E]">Review Moderation</h1>
            <div className="bg-[#FAF5F0] border border-[#DFCFC1] divide-y divide-[#DFCFC1]">
              {reviews.map((r) => (
                <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-[#7F6759]">
                      {r.product_name} · {r.rating}/5 · {r.author_name} · {r.approved ? 'Approved' : 'Pending'}
                    </p>
                    <p className="text-sm text-[#5C1D2E]">{r.review_text}</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/reviews/${r.id}`, {
                          method: 'PUT',
                          body: JSON.stringify({ approved: !r.approved }),
                        });
                        notify(r.approved ? 'Review hidden.' : 'Review approved.', 'success');
                        await loadAdminData();
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#5C1D2E] cursor-pointer"
                    >
                      <Check size={12} /> {r.approved ? 'Hide' : 'Approve'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'review', id: r.id, label: 'this review' })}
                      className="text-[#8F3A2F] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'content' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await apiRequest('/api/admin/settings', {
                  method: 'PUT',
                  body: JSON.stringify(settingsForm),
                });
                await refreshBootstrap();
                notify('Storefront settings saved.', 'success');
              } catch (err: any) {
                notify(err?.message || 'Failed to save settings.', 'error');
              }
            }}
            className="max-w-2xl bg-[#FAF5F0] border border-[#DFCFC1] p-6 md:p-8 space-y-5"
          >
            <h1 className="font-serif text-4xl text-[#5C1D2E]">Storefront Settings</h1>
            <div>
              <label className="block text-xs text-[#7F6759] mb-1">Announcement Bar Text</label>
              <input value={settingsForm.announcement_text || ''} onChange={(e) => setSettingsForm({ ...settingsForm, announcement_text: e.target.value })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#7F6759] mb-1">Hero Heading</label>
              <input value={settingsForm.hero_heading || ''} onChange={(e) => setSettingsForm({ ...settingsForm, hero_heading: e.target.value })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#7F6759] mb-1">Hero Subheading</label>
              <textarea rows={2} value={settingsForm.hero_subheading || ''} onChange={(e) => setSettingsForm({ ...settingsForm, hero_subheading: e.target.value })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Free Shipping Over (₹)</label>
                <input type="number" value={settingsForm.free_shipping_threshold ?? 1999} onChange={(e) => setSettingsForm({ ...settingsForm, free_shipping_threshold: Number(e.target.value) })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Shipping Fee (₹)</label>
                <input type="number" value={settingsForm.shipping_fee ?? 149} onChange={(e) => setSettingsForm({ ...settingsForm, shipping_fee: Number(e.target.value) })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">GST Rate (%)</label>
                <input type="number" value={settingsForm.tax_rate_percent ?? 12} onChange={(e) => setSettingsForm({ ...settingsForm, tax_rate_percent: Number(e.target.value) })} className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-sm" />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#5C1D2E]">
              <input type="checkbox" checked={Boolean(settingsForm.cod_enabled)} onChange={(e) => setSettingsForm({ ...settingsForm, cod_enabled: e.target.checked })} className="accent-[#5C1D2E]" />
              <span>Enable Cash on Delivery at checkout</span>
            </label>
            <button type="submit" className="px-7 py-3 bg-[#5C1D2E] text-[#F4ECE4] text-xs uppercase tracking-[0.12em] cursor-pointer">
              Save Storefront Settings
            </button>
          </form>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Confirm Action`}
        description={`Are you sure you want to remove ${deleteTarget?.label || 'this item'}?`}
        confirmLabel="Confirm"
        destructive
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const endpoint =
            deleteTarget.type === 'product'
              ? `/api/admin/products/${deleteTarget.id}`
              : deleteTarget.type === 'coupon'
              ? `/api/admin/coupons/${deleteTarget.id}`
              : `/api/admin/reviews/${deleteTarget.id}`;
          await apiRequest(endpoint, { method: 'DELETE' });
          notify('Item removed.', 'success');
          await loadAdminData();
        }}
      />
    </div>
  );
}
