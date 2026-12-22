import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useStore, type BagFlight } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatINR } from '../lib/format.ts';
import type { Product } from '../types.ts';
import { SoleraImage, SoleraLogo, ToastContainer } from './SoleraUI.tsx';
import { FloatingCandleVideo, SuccessTick } from './Motion.tsx';

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    settings,
    user,
    cartCount,
    wishlistItems,
    setCartDrawerOpen,
    setSearchOpen,
    bagFlights,
    bagPulseToken,
  } = useStore();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bagBouncing, setBagBouncing] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  useEffect(() => {
    if (bagPulseToken <= 0) return;
    setBagBouncing(true);
    const t = window.setTimeout(() => setBagBouncing(false), 480);
    return () => window.clearTimeout(t);
  }, [bagPulseToken]);

  const isHomeRoute = location.pathname === '/';
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isCheckoutRoute = location.pathname.startsWith('/checkout');
  const isProductRoute = location.pathname.startsWith('/product/');

  function handleBack() {
    const historyIdx =
      typeof window !== 'undefined' && typeof window.history.state?.idx === 'number'
        ? window.history.state.idx
        : 0;
    if (historyIdx > 0) {
      navigate(-1);
    } else {
      navigate('/');
    }
  }

  const navLinks = [
    { label: 'Shop', to: '/shop' },
    { label: 'Collections', to: '/collections' },
    { label: 'Our Story', to: '/about' },
    { label: 'Scent Finder', to: '/scent-finder' },
    { label: 'Reviews', to: '/reviews' },
  ];

  const marqueeItems = [
    'A little warmth, delivered to your doorstep.',
    'Light the moment. Keep the memory.',
    'Hand-poured with love.',
    'Find your signature scent.',
    settings?.announcement_text || 'Complimentary shipping over ₹1,999',
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4ECE4] text-[#5C1D2E] overflow-x-clip">
      {/* Moving Horizontal Marquee Announcement Banner */}
      {!bannerDismissed && !isAdminRoute && (
        <div className="marquee-wrapper bg-[#3E121F] text-[#FBF5DA] h-9 overflow-hidden relative flex items-center border-b border-[#E8D47C]/20">
          <div className="marquee-track flex items-center text-[11px] tracking-[0.14em] uppercase">
            {[...marqueeItems, ...marqueeItems].map((text, idx) => (
              <span key={idx} className="inline-flex items-center shrink-0 px-8 whitespace-nowrap">
                <span>{text}</span>
                <span aria-hidden="true" className="ml-8 text-[#E8D47C]">
                  ✦
                </span>
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-0 top-0 bottom-0 px-3 bg-gradient-to-l from-[#3E121F] via-[#3E121F] to-transparent text-[#FBF5DA]/80 hover:text-[#E8D47C] cursor-pointer"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {!isAdminRoute && (
        <header className="sticky top-0 z-40 bg-[#F4ECE4]/95 backdrop-blur-md border-b border-[#DFCFC1]">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8 h-14 md:h-16 flex items-center justify-between gap-4">
            {/* Left: Mobile menu + Brand wordmark */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden h-9 w-9 flex items-center justify-center text-[#5C1D2E] cursor-pointer"
              >
                <Menu size={20} strokeWidth={1.6} />
              </button>
              <Link to="/" aria-label="SOLÉRA Home">
                <SoleraLogo />
              </Link>
            </div>

            {/* Center: Single-line navigation links */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-6 text-[13px] tracking-[0.04em] text-[#7F6759]"
            >
              {navLinks.map((link) => {
                const active =
                  link.to === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(link.to);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                      active
                        ? 'border-[#5C1D2E] text-[#5C1D2E] font-medium'
                        : 'border-transparent hover:border-[#E8D47C] hover:text-[#5C1D2E]'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {/* Right: Utility icons */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search candles"
                className="h-9 w-9 rounded-full flex items-center justify-center text-[#5C1D2E] hover:bg-[#EDE0E1] transition-colors btn-squeeze cursor-pointer"
              >
                <Search size={18} strokeWidth={1.5} />
              </button>
              <Link
                to={user ? (user.role === 'admin' ? '/admin' : '/account') : '/login'}
                aria-label="Account"
                className="h-9 w-9 rounded-full flex items-center justify-center text-[#5C1D2E] hover:bg-[#EDE0E1] transition-colors"
              >
                <User size={18} strokeWidth={1.5} />
              </Link>
              <Link
                to="/wishlist"
                aria-label="Wishlist"
                className="relative h-9 w-9 rounded-full flex items-center justify-center text-[#5C1D2E] hover:bg-[#EDE0E1] transition-colors"
              >
                <Heart size={18} strokeWidth={1.5} />
                {wishlistItems.length > 0 && (
                  <span className="absolute top-0.5 right-0 min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center bg-[#E8D47C] text-[#3E121F] text-[10px] font-semibold leading-none tabular-nums">
                    {wishlistItems.length}
                  </span>
                )}
              </Link>
              <button
                type="button"
                data-bag-target="true"
                onClick={() => setCartDrawerOpen(true)}
                aria-label="Shopping bag"
                className={`relative h-9 w-9 rounded-full flex items-center justify-center text-[#5C1D2E] hover:bg-[#EDE0E1] transition-colors btn-squeeze cursor-pointer ${
                  bagBouncing ? 'bag-bounce' : ''
                }`}
              >
                <ShoppingBag size={18} strokeWidth={1.5} />
                {cartCount > 0 && (
                  <span className="absolute top-0.5 right-0 min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center bg-[#5C1D2E] text-[#FBF5DA] text-[10px] font-semibold leading-none tabular-nums">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#3E121F]/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[82vw] bg-[#F4ECE4] h-full flex flex-col p-6 border-r border-[#DFCFC1] animate-fade-in">
            <div className="flex items-center justify-between mb-8">
              <SoleraLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="h-9 w-9 flex items-center justify-center text-[#5C1D2E] cursor-pointer"
              >
                <X size={20} strokeWidth={1.5} />
              </button>
            </div>
            <nav aria-label="Mobile navigation" className="flex flex-col gap-3 font-serif text-2xl">
              {[{ label: 'Home', to: '/' }, ...navLinks].map((link) => {
                const active =
                  link.to === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(link.to);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`py-1.5 border-b border-[#DFCFC1] flex items-center justify-between transition-colors ${
                      active
                        ? 'text-[#5C1D2E] font-medium'
                        : 'text-[#7F6759] hover:text-[#5C1D2E]'
                    }`}
                  >
                    <span>{link.label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[#5C1D2E]"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-auto pt-6 border-t border-[#DFCFC1] flex flex-col gap-3 text-sm">
              <Link
                to={user ? '/account' : '/login'}
                className="text-[#5C1D2E] hover:underline"
              >
                {user ? `Account (${user.full_name.split(' ')[0]})` : 'Sign In / Create Account'}
              </Link>
              <Link to="/contact" className="text-[#7F6759] hover:text-[#5C1D2E]">
                Contact Concierge
              </Link>
              <Link to="/admin" className="text-[#7F6759] hover:text-[#5C1D2E]">
                Admin Studio
              </Link>
            </div>
          </div>
        </div>
      )}

      <main key={location.pathname} className="flex-1 page-enter">
        {!isHomeRoute && !isAdminRoute && (
          <div className="max-w-[1320px] mx-auto px-5 md:px-8 pt-4">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              className="inline-flex items-center gap-1.5 h-9 px-3 -ml-1 rounded-full text-xs tracking-[0.12em] uppercase text-[#7F6759] hover:text-[#5C1D2E] hover:bg-[#EDE0E1]/70 transition-colors btn-squeeze cursor-pointer"
            >
              <ArrowLeft size={14} strokeWidth={1.7} />
              <span>Back</span>
            </button>
          </div>
        )}
        {children}
      </main>

      {!isAdminRoute && <Footer />}

      {/* Ambient Floating Candle Video Widget */}
      <FloatingCandleVideo
        hidden={isAdminRoute || isCheckoutRoute}
        liftOnMobile={isProductRoute}
      />

      {/* Curved Flying Product Image to Bag */}
      {bagFlights.map((flight) => (
        <FlyingProductImage key={flight.id} flight={flight} />
      ))}

      <SearchModal />
      <CartDrawer />
      <QuickViewModal />
      <ToastContainer />
    </div>
  );
}

/**
 * Curved-arc flying product thumbnail using the Web Animations API.
 * Computes a smooth quadratic Bézier curve from the clicked Add to Bag control
 * straight into the header shopping bag icon, scaling down gracefully on arrival.
 */
function FlyingProductImage({ flight }: { flight: BagFlight }) {
  const elRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = elRef.current;
    if (!node) return;

    const dx = flight.endX - flight.startX;
    const dy = flight.endY - flight.startY;
    // Control point arches gracefully upward above the straight line
    const arcLift = Math.max(90, Math.min(210, Math.abs(dx) * 0.32 + 75));
    const ctrlX = flight.startX + dx * 0.42;
    const ctrlY = Math.min(flight.startY, flight.endY) - arcLift;

    const steps = 14;
    const keyframes: Keyframe[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const omt = 1 - t;
      const x = omt * omt * flight.startX + 2 * omt * t * ctrlX + t * t * flight.endX;
      const y = omt * omt * flight.startY + 2 * omt * t * ctrlY + t * t * flight.endY;
      const scale = 1 - 0.72 * Math.pow(t, 1.35);
      const rotate = -8 + 18 * t;
      const opacity = t < 0.78 ? 1 : Math.max(0.15, 1 - (t - 0.78) * 3.8);
      keyframes.push({
        transform: `translate3d(${(x - 32).toFixed(1)}px, ${(y - 32).toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rotate.toFixed(1)}deg)`,
        opacity,
      });
    }

    const anim = node.animate(keyframes, {
      duration: 720,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards',
    });

    return () => anim.cancel();
  }, [flight]);

  return (
    <div
      ref={elRef}
      aria-hidden="true"
      className="fixed left-0 top-0 z-[80] pointer-events-none w-16 h-16 rounded-xl overflow-hidden bg-[#FFFDF9] p-1 border border-[#E8D47C] shadow-[0_14px_32px_rgba(62,18,31,0.34)] will-change-transform"
      style={{
        transform: `translate3d(${flight.startX - 32}px, ${flight.startY - 32}px, 0)`,
      }}
    >
      {flight.imageUrl ? (
        <img
          src={flight.imageUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover rounded-lg"
        />
      ) : (
        <div className="w-full h-full rounded-lg bg-[#5C1D2E] flex items-center justify-center text-[#E8D47C] font-serif italic text-sm">
          S
        </div>
      )}
    </div>
  );
}

function Footer() {
  const { notify } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      notify(res.message, 'success');
      setSubscribed(true);
      setEmail('');
    } catch (err: any) {
      notify(err?.message || 'Unable to subscribe right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="relative overflow-hidden bg-[#3E121F] text-[#F4ECE4] pt-16 pb-10 px-5 md:px-8 mt-20 paper-grain-dark">
      <div className="max-w-[1320px] mx-auto mb-12 pb-10 border-b border-[#5C1D2E] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="font-serif italic text-xl text-[#E8D47C] mb-2">
            Scent Your Moments.
          </p>
          <p className="font-serif text-[clamp(3.2rem,9vw,6.8rem)] leading-[0.88] tracking-[0.06em] text-[#FBF5DA]">
            SOLÉRA
          </p>
        </div>
        <Link
          to="/scent-finder"
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#E8D47C] text-[#3E121F] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#FBF5DA] btn-squeeze transition-colors self-start md:self-auto whitespace-nowrap"
        >
          <span>Discover Your Scent</span>
          <ArrowRight size={14} />
        </Link>
      </div>
      <div className="max-w-[1320px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-14 border-b border-[#5C1D2E]">
        <div className="lg:col-span-4">
          <SoleraLogo light />
          <p className="mt-4 text-sm text-[#DFCFC1] max-w-xs leading-relaxed">
            Scent Your Moments. Hand-poured soy and coconut wax candles dressed in deep burgundy glass and warm musk stoneware.
          </p>
        </div>

        <div className="lg:col-span-2">
          <h3 className="font-sans text-xs tracking-[0.14em] uppercase text-[#E8D47C] mb-4">
            Shop
          </h3>
          <ul className="space-y-2.5 text-sm text-[#EDE0E1]">
            <li><Link to="/shop" className="hover:text-[#FBF5DA] transition-colors">All Candles</Link></li>
            <li><Link to="/collections" className="hover:text-[#FBF5DA] transition-colors">Collections</Link></li>
            <li><Link to="/collections/gifting-moments" className="hover:text-[#FBF5DA] transition-colors">Gift Sets</Link></li>
            <li><Link to="/scent-finder" className="hover:text-[#FBF5DA] transition-colors">Scent Finder</Link></li>
            <li><Link to="/reviews" className="hover:text-[#FBF5DA] transition-colors">Reviews</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h3 className="font-sans text-xs tracking-[0.14em] uppercase text-[#E8D47C] mb-4">
            Studio
          </h3>
          <ul className="space-y-2.5 text-sm text-[#EDE0E1]">
            <li><Link to="/about" className="hover:text-[#FBF5DA] transition-colors">Our Story</Link></li>
            <li><Link to="/contact" className="hover:text-[#FBF5DA] transition-colors">Contact Us</Link></li>
            <li><Link to="/account" className="hover:text-[#FBF5DA] transition-colors">My Account</Link></li>
            <li><Link to="/admin" className="hover:text-[#FBF5DA] transition-colors">Admin Portal</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-4">
          <h3 className="font-sans text-xs tracking-[0.14em] uppercase text-[#E8D47C] mb-4">
            The Journal
          </h3>
          <p className="text-sm text-[#DFCFC1] mb-4">
            Quiet notes on seasonal pours, studio openings, and limited burgundy editions.
          </p>
          {subscribed ? (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-[#5C1D2E] border border-[#E8D47C]/40">
              <SuccessTick size={28} />
              <span className="text-xs text-[#FBF5DA]">
                Welcome to the SOLÉRA journal.
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex rounded-lg overflow-hidden border border-[#7B2D41]">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                aria-label="Email address for newsletter"
                className="flex-1 min-w-0 bg-transparent px-3.5 py-2.5 text-sm text-[#FBF5DA] placeholder:text-[#CBB5A4] focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2.5 bg-[#E8D47C] text-[#3E121F] text-xs font-semibold tracking-wide hover:bg-[#FBF5DA] btn-squeeze transition-colors whitespace-nowrap cursor-pointer"
              >
                {submitting ? 'Joining...' : 'Subscribe'}
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="max-w-[1320px] mx-auto pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#CBB5A4]">
        <p>© {new Date().getFullYear()} SOLÉRA Fragrance Studio. All rights reserved.</p>
        <div className="flex flex-wrap items-center gap-5">
          <span>Shipping &amp; Care</span>
          <span aria-hidden="true">·</span>
          <span>Privacy Policy</span>
          <span aria-hidden="true">·</span>
          <span>Terms of Sale</span>
        </div>
      </div>
    </footer>
  );
}

function SearchModal() {
  const { searchOpen, setSearchOpen } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!searchOpen) return;
    const timer = window.setTimeout(async () => {
      if (!query.trim()) {
        setResults([]);
        return;
      }
      setSearching(true);
      try {
        const res = await apiRequest<{ products: Product[] }>(
          `/api/products?q=${encodeURIComponent(query.trim())}`
        );
        setResults(res.products.slice(0, 6));
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, searchOpen]);

  if (!searchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#3E121F]/45 flex items-start justify-center pt-16 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search candles"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSearchOpen(false);
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#FAF5F0] border border-[#DFCFC1] p-6 animate-fade-in shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[#DFCFC1] pb-3">
          <Search size={18} strokeWidth={1.5} className="text-[#7F6759]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by scent, note (rose, cedar, lemon, vanilla)..."
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim()) {
                setSearchOpen(false);
                navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
              }
            }}
            className="flex-1 bg-transparent text-base text-[#5C1D2E] placeholder:text-[#A99080] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="h-8 w-8 flex items-center justify-center text-[#7F6759] hover:text-[#5C1D2E] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4">
          {!query.trim() ? (
            <div className="flex flex-wrap gap-2 text-xs text-[#7F6759]">
              <span>Popular searches:</span>
              {['Rose', 'Cedar', 'Lemon', 'Vanilla', 'Gift Set'].map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="text-[#5C1D2E] underline underline-offset-4 hover:text-[#85701C] cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>
          ) : searching ? (
            <div className="space-y-2 py-2">
              {[1, 2].map((n) => (
                <div key={n} className="h-14 rounded-lg shimmer-bg" />
              ))}
            </div>
          ) : results.length === 0 ? (
            <p className="text-sm text-[#7F6759] py-4">
              No candles matched “{query}”. Try searching for Floral, Woody, or Citrus.
            </p>
          ) : (
            <div className="divide-y divide-[#EAE0D6]">
              {results.map((prod) => (
                <Link
                  key={prod.id}
                  to={`/product/${prod.slug}`}
                  onClick={() => setSearchOpen(false)}
                  className="flex items-center gap-4 py-3 hover:bg-[#EDE0E1]/50 px-2 -mx-2 rounded-lg transition-colors"
                >
                  <div className="w-16 shrink-0 rounded-md overflow-hidden">
                    <SoleraImage
                      src={prod.images?.[0]?.image_url}
                      alt={prod.name}
                      aspect="aspect-[4/3]"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-lg text-[#5C1D2E] truncate">{prod.name}</p>
                    <p className="text-xs text-[#7F6759] truncate">
                      {prod.fragrance_family} · {prod.top_notes}
                    </p>
                  </div>
                  <span className="text-sm tabular-nums text-[#5C1D2E] shrink-0">
                    {formatINR(prod.price)}
                  </span>
                </Link>
              ))}
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
                }}
                className="w-full pt-3 flex items-center justify-center gap-1.5 text-xs font-medium text-[#5C1D2E] hover:text-[#7B2D41] cursor-pointer"
              >
                <span>View all results for “{query}”</span>
                <ArrowRight size={13} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CartDrawer() {
  const {
    cartDrawerOpen,
    setCartDrawerOpen,
    cartItems,
    cartSubtotal,
    updateCartQty,
    removeCartItem,
    settings,
  } = useStore();
  const navigate = useNavigate();

  if (!cartDrawerOpen) return null;

  const freeThreshold = settings?.free_shipping_threshold ?? 1999;
  const remaining = Math.max(0, freeThreshold - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <div
        className="fixed inset-0 bg-[#3E121F]/45"
        onClick={() => setCartDrawerOpen(false)}
      />
      <aside className="relative w-full max-w-md bg-[#FAF5F0] h-full flex flex-col border-l border-[#DFCFC1] animate-fade-in">
        <div className="px-6 h-16 flex items-center justify-between border-b border-[#DFCFC1]">
          <h2 className="font-serif text-2xl text-[#5C1D2E]">Your Bag</h2>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="h-9 w-9 flex items-center justify-center text-[#5C1D2E] cursor-pointer"
          >
            <X size={19} strokeWidth={1.5} />
          </button>
        </div>

        {cartItems.length > 0 && (
          <div className="px-6 py-3 bg-[#FBF5DA] border-b border-[#E8D47C]/50 text-xs text-[#5C1D2E]">
            {remaining === 0
              ? 'Complimentary shipping unlocked for your order.'
              : `Add ${formatINR(remaining)} more for complimentary shipping.`}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#EAE0D6]">
          {cartItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag size={28} strokeWidth={1.2} className="text-[#A99080] mb-3" />
              <p className="font-serif text-2xl text-[#5C1D2E]">Your bag is empty</p>
              <p className="text-sm text-[#7F6759] mt-1 max-w-xs">
                Explore handcrafted candles curated for quiet mornings and warm evenings.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/shop');
                }}
                className="mt-6 px-6 py-2.5 rounded-lg bg-[#5C1D2E] text-[#FBF5DA] text-xs font-medium tracking-wide hover:bg-[#3E121F] btn-squeeze cursor-pointer"
              >
                Explore Candles
              </button>
            </div>
          ) : (
            cartItems.map((item) => (
              <div key={item.id} className="py-4 flex gap-4">
                <div className="w-20 shrink-0 rounded-lg overflow-hidden">
                  <SoleraImage
                    src={item.product?.images?.[0]?.image_url}
                    alt={item.product?.name || 'Candle'}
                    aspect="aspect-[4/3]"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.product?.slug}`}
                      onClick={() => setCartDrawerOpen(false)}
                      className="font-serif text-lg leading-tight text-[#5C1D2E] hover:text-[#7B2D41]"
                    >
                      {item.product?.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => void removeCartItem(item.id)}
                      aria-label="Remove item"
                      className="text-[#A99080] hover:text-[#8F2A2A] cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p className="text-xs text-[#7F6759] mt-0.5">
                    {item.variant?.variant_name}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-md border border-[#DFCFC1]">
                      <button
                        type="button"
                        onClick={() => void updateCartQty(item.id, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        aria-label="Decrease quantity"
                        className="h-7 w-7 flex items-center justify-center text-[#5C1D2E] disabled:opacity-35 cursor-pointer"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="w-7 text-center text-xs tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => void updateCartQty(item.id, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="h-7 w-7 flex items-center justify-center text-[#5C1D2E] cursor-pointer"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <span className="text-sm font-medium tabular-nums">
                      {formatINR(item.line_total ?? 0)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="p-6 border-t border-[#DFCFC1] bg-[#F4ECE4]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-[#7F6759]">Subtotal</span>
              <span className="text-base font-semibold tabular-nums text-[#5C1D2E]">
                {formatINR(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-[#8B7263] mb-4">
              Taxes, shipping, and coupon codes are calculated at checkout.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="w-full py-3 rounded-lg bg-[#5C1D2E] text-[#FBF5DA] text-xs font-medium tracking-wider uppercase hover:bg-[#3E121F] btn-squeeze transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/cart');
                }}
                className="w-full py-2.5 rounded-lg border border-[#DFCFC1] text-[#5C1D2E] text-xs font-medium tracking-wide hover:bg-[#EDE0E1] btn-squeeze transition-colors cursor-pointer"
              >
                View Full Bag
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart, toggleWishlist, wishlistIds } =
    useStore();
  const [selectedVariantId, setSelectedVariantId] = useState('');

  useEffect(() => {
    if (quickViewProduct) {
      const def =
        quickViewProduct.variants.find((v) => v.active && v.size === '200 g') ||
        quickViewProduct.variants.find((v) => v.active);
      setSelectedVariantId(def?.id || '');
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const variant =
    quickViewProduct.variants.find((v) => v.id === selectedVariantId) ||
    quickViewProduct.variants[0];
  const inWishlist = wishlistIds.has(quickViewProduct.id);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#3E121F]/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${quickViewProduct.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) setQuickViewProduct(null);
      }}
    >
      <div className="relative w-full max-w-3xl rounded-2xl overflow-hidden bg-[#FAF5F0] border border-[#DFCFC1] grid grid-cols-1 md:grid-cols-2 animate-fade-in max-h-[90vh] overflow-y-auto shadow-2xl">
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 h-9 w-9 rounded-full flex items-center justify-center bg-[#FAF5F0]/90 text-[#5C1D2E] cursor-pointer"
        >
          <X size={18} />
        </button>

        <SoleraImage
          src={quickViewProduct.images?.[0]?.image_url}
          alt={quickViewProduct.name}
          focalPoint={quickViewProduct.images?.[0]?.focal_point}
          aspect="aspect-[4/3] md:aspect-auto md:h-full"
        />

        <div className="p-6 md:p-8 flex flex-col">
          <p className="text-xs text-[#85701C]">
            {quickViewProduct.fragrance_family}
            <span aria-hidden="true" className="mx-1.5">·</span>
            {quickViewProduct.burn_time}
          </p>
          <h3 className="mt-1 font-serif text-3xl text-[#5C1D2E]">
            {quickViewProduct.name}
          </h3>
          <p className="mt-2 text-lg tabular-nums text-[#5C1D2E] font-medium">
            {formatINR(variant?.price ?? quickViewProduct.price)}
          </p>
          <p className="mt-3 text-sm text-[#7F6759] leading-relaxed">
            {quickViewProduct.short_description}
          </p>

          <div className="mt-4 pt-4 border-t border-[#DFCFC1] text-xs space-y-1 text-[#5C1D2E]">
            <p><span className="text-[#8B7263]">Top:</span> {quickViewProduct.top_notes}</p>
            <p><span className="text-[#8B7263]">Heart:</span> {quickViewProduct.middle_notes}</p>
            <p><span className="text-[#8B7263]">Base:</span> {quickViewProduct.base_notes}</p>
          </div>

          <div className="mt-5">
            <p className="text-xs text-[#7F6759] mb-2">Select Size</p>
            <div className="flex flex-wrap gap-2">
              {quickViewProduct.variants
                .filter((v) => v.active)
                .map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors btn-squeeze cursor-pointer ${
                      v.id === selectedVariantId
                        ? 'bg-[#5C1D2E] text-[#FBF5DA] border-[#5C1D2E]'
                        : 'border-[#DFCFC1] text-[#5C1D2E] hover:border-[#5C1D2E]'
                    }`}
                  >
                    {v.size}
                  </button>
                ))}
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2">
            <button
              type="button"
              disabled={!variant || variant.stock_quantity < 1}
              onClick={async (e) => {
                await addToCart(quickViewProduct, variant?.id, 1, true, e.currentTarget);
                setQuickViewProduct(null);
              }}
              className="flex-1 py-3 rounded-lg bg-[#5C1D2E] text-[#FBF5DA] text-xs font-medium tracking-wider uppercase hover:bg-[#3E121F] disabled:bg-[#A99080] btn-squeeze cursor-pointer"
            >
              {!variant || variant.stock_quantity < 1 ? 'Out of Stock' : 'Add to Bag'}
            </button>
            <button
              type="button"
              onClick={() => void toggleWishlist(quickViewProduct)}
              aria-label="Toggle wishlist"
              className="h-10 w-10 rounded-lg border border-[#DFCFC1] flex items-center justify-center text-[#5C1D2E] hover:bg-[#EDE0E1] btn-squeeze cursor-pointer"
            >
              <Heart size={16} className={inWishlist ? 'fill-[#5C1D2E]' : ''} />
            </button>
          </div>

          <Link
            to={`/product/${quickViewProduct.slug}`}
            onClick={() => setQuickViewProduct(null)}
            className="mt-4 text-xs text-[#7F6759] underline underline-offset-4 hover:text-[#5C1D2E] self-start"
          >
            View full fragrance details
          </Link>
        </div>
      </div>
    </div>
  );
}
