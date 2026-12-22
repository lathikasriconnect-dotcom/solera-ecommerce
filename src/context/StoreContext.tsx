import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setAuthToken } from '../lib/api.ts';
import type {
  CartItem,
  Category,
  Collection,
  Product,
  SiteSettings,
  UserProfile,
  WishlistItem,
} from '../types.ts';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'default' | 'success' | 'error';
}

interface GuestCartEntry {
  product_id: string;
  variant_id: string;
  quantity: number;
}

export interface BagFlight {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  imageUrl?: string;
  label?: string;
}

interface StoreContextValue {
  loading: boolean;
  user: UserProfile | null;
  adminSetupRequired: boolean;
  settings: (SiteSettings & { razorpay_configured?: boolean; razorpay_key_id?: string | null }) | null;
  categories: Category[];
  collections: Collection[];
  cartItems: CartItem[];
  cartSubtotal: number;
  cartCount: number;
  wishlistItems: WishlistItem[];
  wishlistIds: Set<string>;
  recentlyViewed: string[];
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (text: string, tone?: 'default' | 'success' | 'error') => void;
  refreshBootstrap: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (product: Product, variantId?: string, quantity?: number, openDrawer?: boolean, fromEl?: HTMLElement | null) => Promise<void>;
  updateCartQty: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  clearLocalCartAfterOrder: () => void;
  toggleWishlist: (product: Product) => Promise<void>;
  recordRecentlyViewed: (slug: string) => void;
  login: (email: string, password: string) => Promise<UserProfile>;
  signup: (payload: { full_name: string; email: string; phone?: string; password: string }) => Promise<UserProfile>;
  setupAdmin: (payload: { full_name: string; email: string; password: string; setup_code?: string }) => Promise<UserProfile>;
  logout: () => Promise<void>;
  updateUserProfile: (user: UserProfile) => void;
  bagFlights: BagFlight[];
  bagPulseToken: number;
  triggerBagFlight: (fromEl?: HTMLElement | null, imageUrl?: string, label?: string) => boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const GUEST_CART_KEY = 'solera_guest_cart_v1';
const GUEST_WISH_KEY = 'solera_guest_wishlist_v1';
const RECENT_KEY = 'solera_recent_slugs_v1';

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);
  const [settings, setSettings] = useState<StoreContextValue['settings']>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartSubtotal, setCartSubtotal] = useState(0);
  const [cartCount, setCartCount] = useState(0);

  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [catalogCache, setCatalogCache] = useState<Product[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() =>
    readJsonStorage<string[]>(RECENT_KEY, [])
  );

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [bagFlights, setBagFlights] = useState<BagFlight[]>([]);
  const [bagPulseToken, setBagPulseToken] = useState(0);

  const triggerBagFlight = useCallback(
    (fromEl?: HTMLElement | null, imageUrl?: string, label?: string): boolean => {
      if (!fromEl || typeof window === 'undefined') return false;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
      const bagTarget = document.querySelector('[data-bag-target="true"]') as HTMLElement | null;
      if (!bagTarget) return false;
      const fromRect = fromEl.getBoundingClientRect();
      const toRect = bagTarget.getBoundingClientRect();
      if (fromRect.width === 0 && fromRect.height === 0) return false;

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setBagFlights((prev) => [
        ...prev,
        {
          id,
          startX: fromRect.left + fromRect.width / 2,
          startY: fromRect.top + fromRect.height / 2,
          endX: toRect.left + toRect.width / 2,
          endY: toRect.top + toRect.height / 2,
          imageUrl,
          label,
        },
      ]);

      // Trigger bag bounce right as the flying image lands
      window.setTimeout(() => {
        setBagPulseToken((n) => n + 1);
      }, 690);

      window.setTimeout(() => {
        setBagFlights((prev) => prev.filter((f) => f.id !== id));
      }, 780);
      return true;
    },
    []
  );

  const notify = useCallback((text: string, tone: 'default' | 'success' | 'error' = 'default') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const hydrateGuestCart = useCallback((products: Product[]) => {
    const entries = readJsonStorage<GuestCartEntry[]>(GUEST_CART_KEY, []);
    const hydrated: CartItem[] = [];
    for (const entry of entries) {
      const product = products.find((p) => p.id === entry.product_id);
      const variant = product?.variants.find((v) => v.id === entry.variant_id);
      if (!product || !variant) continue;
      hydrated.push({
        id: `guest:${entry.product_id}:${entry.variant_id}`,
        product_id: entry.product_id,
        variant_id: entry.variant_id,
        quantity: Math.min(entry.quantity, Math.max(1, variant.stock_quantity)),
        product,
        variant,
        line_total: variant.price * Math.min(entry.quantity, Math.max(1, variant.stock_quantity)),
      });
    }
    setCartItems(hydrated);
    setCartSubtotal(hydrated.reduce((s, i) => s + (i.line_total || 0), 0));
    setCartCount(hydrated.reduce((s, i) => s + i.quantity, 0));
  }, []);

  const hydrateGuestWishlist = useCallback((products: Product[]) => {
    const ids = readJsonStorage<string[]>(GUEST_WISH_KEY, []);
    const items: WishlistItem[] = ids
      .map((productId) => {
        const product = products.find((p) => p.id === productId);
        if (!product) return null;
        return {
          id: `guest-wish-${productId}`,
          user_id: 'guest',
          product_id: productId,
          created_at: new Date().toISOString(),
          product,
        };
      })
      .filter(Boolean) as WishlistItem[];
    setWishlistItems(items);
  }, []);

  const refreshCart = useCallback(async () => {
    if (!user) {
      hydrateGuestCart(catalogCache);
      return;
    }
    const data = await apiRequest<{ items: CartItem[]; subtotal: number; item_count: number }>('/api/cart');
    setCartItems(data.items);
    setCartSubtotal(data.subtotal);
    setCartCount(data.item_count);
  }, [user, catalogCache, hydrateGuestCart]);

  const refreshWishlist = useCallback(async () => {
    if (!user) {
      hydrateGuestWishlist(catalogCache);
      return;
    }
    const data = await apiRequest<{ items: WishlistItem[] }>('/api/wishlist');
    setWishlistItems(data.items);
  }, [user, catalogCache, hydrateGuestWishlist]);

  const refreshBootstrap = useCallback(async () => {
    try {
      const [boot, prodResp] = await Promise.all([
        apiRequest<{
          settings: StoreContextValue['settings'];
          categories: Category[];
          collections: Collection[];
          admin_setup_required: boolean;
          user: UserProfile | null;
        }>('/api/bootstrap'),
        apiRequest<{ products: Product[] }>('/api/products'),
      ]);
      setSettings(boot.settings);
      setCategories(boot.categories);
      setCollections(boot.collections);
      setAdminSetupRequired(boot.admin_setup_required);
      setCatalogCache(prodResp.products);
      setUser(boot.user);

      if (boot.user) {
        const [cartData, wishData] = await Promise.all([
          apiRequest<{ items: CartItem[]; subtotal: number; item_count: number }>('/api/cart'),
          apiRequest<{ items: WishlistItem[] }>('/api/wishlist'),
        ]);
        setCartItems(cartData.items);
        setCartSubtotal(cartData.subtotal);
        setCartCount(cartData.item_count);
        setWishlistItems(wishData.items);
      } else {
        hydrateGuestCart(prodResp.products);
        hydrateGuestWishlist(prodResp.products);
      }
    } catch {
      notify('Unable to load studio catalogue right now.', 'error');
    } finally {
      setLoading(false);
    }
  }, [hydrateGuestCart, hydrateGuestWishlist, notify]);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  const mergeGuestStateAfterAuth = useCallback(async () => {
    const guestEntries = readJsonStorage<GuestCartEntry[]>(GUEST_CART_KEY, []);
    if (guestEntries.length > 0) {
      const merged = await apiRequest<{ items: CartItem[]; subtotal: number; item_count: number }>(
        '/api/cart/merge',
        { method: 'POST', body: JSON.stringify({ items: guestEntries }) }
      );
      window.localStorage.removeItem(GUEST_CART_KEY);
      setCartItems(merged.items);
      setCartSubtotal(merged.subtotal);
      setCartCount(merged.item_count);
    } else {
      const cartData = await apiRequest<{ items: CartItem[]; subtotal: number; item_count: number }>('/api/cart');
      setCartItems(cartData.items);
      setCartSubtotal(cartData.subtotal);
      setCartCount(cartData.item_count);
    }

    const guestWish = readJsonStorage<string[]>(GUEST_WISH_KEY, []);
    if (guestWish.length > 0) {
      for (const productId of guestWish) {
        try {
          await apiRequest('/api/wishlist/toggle', {
            method: 'POST',
            body: JSON.stringify({ product_id: productId }),
          });
        } catch {
          // ignore duplicate/missing
        }
      }
      window.localStorage.removeItem(GUEST_WISH_KEY);
    }
    const wishData = await apiRequest<{ items: WishlistItem[] }>('/api/wishlist');
    setWishlistItems(wishData.items);
  }, []);

  const addToCart = useCallback(
    async (
      product: Product,
      variantId?: string,
      quantity = 1,
      openDrawer = true,
      fromEl?: HTMLElement | null
    ) => {
      const chosen =
        product.variants.find((v) => v.id === variantId && v.active) ||
        product.variants.find((v) => v.active && v.size === '200 g') ||
        product.variants.find((v) => v.active);

      if (!chosen || chosen.stock_quantity < 1) {
        notify('This candle size is currently out of stock.', 'error');
        return;
      }

      const imageUrl = product.images?.[0]?.image_url;

      if (user) {
        try {
          const data = await apiRequest<{ items: CartItem[]; subtotal: number; item_count: number }>(
            '/api/cart/items',
            {
              method: 'POST',
              body: JSON.stringify({
                product_id: product.id,
                variant_id: chosen.id,
                quantity,
              }),
            }
          );
          const launched = fromEl ? triggerBagFlight(fromEl, imageUrl, product.name) : false;
          setCartItems(data.items);
          setCartSubtotal(data.subtotal);
          setCartCount(data.item_count);
          if (!launched) {
            setBagPulseToken((n) => n + 1);
          }
          notify(`Added ${product.name} (${chosen.size}) to your bag.`, 'success');
          if (openDrawer) {
            if (launched) {
              window.setTimeout(() => setCartDrawerOpen(true), 760);
            } else {
              setCartDrawerOpen(true);
            }
          }
        } catch (err: any) {
          notify(err?.message || 'Unable to add item to bag.', 'error');
        }
        return;
      }

      const entries = readJsonStorage<GuestCartEntry[]>(GUEST_CART_KEY, []);
      const existing = entries.find(
        (e) => e.product_id === product.id && e.variant_id === chosen.id
      );
      if (existing) {
        existing.quantity = Math.min(chosen.stock_quantity, existing.quantity + quantity);
      } else {
        entries.push({
          product_id: product.id,
          variant_id: chosen.id,
          quantity: Math.min(chosen.stock_quantity, quantity),
        });
      }
      window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(entries));
      const nextCache = catalogCache.some((p) => p.id === product.id)
        ? catalogCache
        : [...catalogCache, product];
      setCatalogCache(nextCache);
      hydrateGuestCart(nextCache);

      const launched = fromEl ? triggerBagFlight(fromEl, imageUrl, product.name) : false;
      if (!launched) {
        setBagPulseToken((n) => n + 1);
      }
      notify(`Added ${product.name} (${chosen.size}) to your bag.`, 'success');
      if (openDrawer) {
        if (launched) {
          window.setTimeout(() => setCartDrawerOpen(true), 760);
        } else {
          setCartDrawerOpen(true);
        }
      }
    },
    [user, catalogCache, hydrateGuestCart, notify, triggerBagFlight]
  );

  const updateCartQty = useCallback(
    async (itemId: string, quantity: number) => {
      if (quantity < 1) return;
      if (user) {
        try {
          const data = await apiRequest<{ items: CartItem[]; subtotal: number; item_count: number }>(
            `/api/cart/items/${itemId}`,
            { method: 'PUT', body: JSON.stringify({ quantity }) }
          );
          setCartItems(data.items);
          setCartSubtotal(data.subtotal);
          setCartCount(data.item_count);
        } catch (err: any) {
          notify(err?.message || 'Could not update quantity.', 'error');
        }
        return;
      }

      const [, productId, variantId] = itemId.split(':');
      const entries = readJsonStorage<GuestCartEntry[]>(GUEST_CART_KEY, []);
      const target = entries.find(
        (e) => e.product_id === productId && e.variant_id === variantId
      );
      if (target) {
        target.quantity = quantity;
        window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(entries));
        hydrateGuestCart(catalogCache);
      }
    },
    [user, catalogCache, hydrateGuestCart, notify]
  );

  const removeCartItem = useCallback(
    async (itemId: string) => {
      if (user) {
        try {
          const data = await apiRequest<{ items: CartItem[]; subtotal: number; item_count: number }>(
            `/api/cart/items/${itemId}`,
            { method: 'DELETE' }
          );
          setCartItems(data.items);
          setCartSubtotal(data.subtotal);
          setCartCount(data.item_count);
          notify('Item removed from your bag.');
        } catch (err: any) {
          notify(err?.message || 'Could not remove item.', 'error');
        }
        return;
      }

      const [, productId, variantId] = itemId.split(':');
      const entries = readJsonStorage<GuestCartEntry[]>(GUEST_CART_KEY, []).filter(
        (e) => !(e.product_id === productId && e.variant_id === variantId)
      );
      window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(entries));
      hydrateGuestCart(catalogCache);
      notify('Item removed from your bag.');
    },
    [user, catalogCache, hydrateGuestCart, notify]
  );

  const clearLocalCartAfterOrder = useCallback(() => {
    window.localStorage.removeItem(GUEST_CART_KEY);
    setCartItems([]);
    setCartSubtotal(0);
    setCartCount(0);
  }, []);

  const toggleWishlist = useCallback(
    async (product: Product) => {
      if (user) {
        try {
          const data = await apiRequest<{ added: boolean; items: WishlistItem[] }>(
            '/api/wishlist/toggle',
            { method: 'POST', body: JSON.stringify({ product_id: product.id }) }
          );
          setWishlistItems(data.items);
          notify(
            data.added
              ? `Saved ${product.name} to your wishlist.`
              : `Removed ${product.name} from your wishlist.`,
            data.added ? 'success' : 'default'
          );
        } catch (err: any) {
          notify(err?.message || 'Unable to update wishlist.', 'error');
        }
        return;
      }

      const current = readJsonStorage<string[]>(GUEST_WISH_KEY, []);
      const exists = current.includes(product.id);
      const next = exists
        ? current.filter((id) => id !== product.id)
        : [...current, product.id];
      window.localStorage.setItem(GUEST_WISH_KEY, JSON.stringify(next));
      const nextCache = catalogCache.some((p) => p.id === product.id)
        ? catalogCache
        : [...catalogCache, product];
      setCatalogCache(nextCache);
      hydrateGuestWishlist(nextCache);
      notify(
        exists
          ? `Removed ${product.name} from your wishlist.`
          : `Saved ${product.name} to your wishlist.`,
        exists ? 'default' : 'success'
      );
    },
    [user, catalogCache, hydrateGuestWishlist, notify]
  );

  const recordRecentlyViewed = useCallback((slug: string) => {
    setRecentlyViewed((prev) => {
      const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 6);
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await apiRequest<{ user: UserProfile; token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(data.token);
      setUser(data.user);
      await mergeGuestStateAfterAuth();
      return data.user;
    },
    [mergeGuestStateAfterAuth]
  );

  const signup = useCallback(
    async (payload: { full_name: string; email: string; phone?: string; password: string }) => {
      const data = await apiRequest<{ user: UserProfile; token: string }>('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthToken(data.token);
      setUser(data.user);
      await mergeGuestStateAfterAuth();
      return data.user;
    },
    [mergeGuestStateAfterAuth]
  );

  const setupAdmin = useCallback(
    async (payload: { full_name: string; email: string; password: string; setup_code?: string }) => {
      const data = await apiRequest<{ user: UserProfile; token: string }>(
        '/api/auth/setup-admin',
        { method: 'POST', body: JSON.stringify(payload) }
      );
      setAuthToken(data.token);
      setUser(data.user);
      setAdminSetupRequired(false);
      await mergeGuestStateAfterAuth();
      return data.user;
    },
    [mergeGuestStateAfterAuth]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    hydrateGuestCart(catalogCache);
    hydrateGuestWishlist(catalogCache);
    notify('You have been signed out.');
  }, [catalogCache, hydrateGuestCart, hydrateGuestWishlist, notify]);

  const updateUserProfile = useCallback((updated: UserProfile) => {
    setUser(updated);
  }, []);

  const wishlistIds = new Set(wishlistItems.map((w) => w.product_id));

  return (
    <StoreContext.Provider
      value={{
        loading,
        user,
        adminSetupRequired,
        settings,
        categories,
        collections,
        cartItems,
        cartSubtotal,
        cartCount,
        wishlistItems,
        wishlistIds,
        recentlyViewed,
        cartDrawerOpen,
        setCartDrawerOpen,
        searchOpen,
        setSearchOpen,
        quickViewProduct,
        setQuickViewProduct,
        toasts,
        dismissToast,
        notify,
        refreshBootstrap,
        refreshCart,
        refreshWishlist,
        addToCart,
        updateCartQty,
        removeCartItem,
        clearLocalCartAfterOrder,
        toggleWishlist,
        recordRecentlyViewed,
        login,
        signup,
        setupAdmin,
        logout,
        updateUserProfile,
        bagFlights,
        bagPulseToken,
        triggerBagFlight,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
