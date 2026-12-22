import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import type { Product } from '../types.ts';
import { ProductCard } from '../components/SoleraUI.tsx';
import { BlurRevealText } from '../components/CreativeUI.tsx';

const FAMILIES = ['Floral', 'Woody', 'Fresh', 'Gourmand', 'Citrus', 'Gift Sets'];
const MOODS = ['Relax', 'Focus', 'Romance', 'Refresh', 'Unwind', 'Celebrate'];
const SIZES = ['100 g', '200 g', '300 g', 'Gift Box'];

export function ShopPage() {
  const { collections } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const q = searchParams.get('q') || '';
  const family = searchParams.get('family') || '';
  const mood = searchParams.get('mood') || '';
  const collection = searchParams.get('collection') || '';
  const size = searchParams.get('size') || '';
  const availability = searchParams.get('availability') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minRating = searchParams.get('minRating') || '';
  const sort = searchParams.get('sort') || 'featured';

  const [localSearch, setLocalSearch] = useState(q);

  useEffect(() => {
    setLocalSearch(q);
  }, [q]);

  useEffect(() => {
    document.title = 'Shop All Candles — SOLÉRA';
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (family) params.set('family', family);
    if (mood) params.set('mood', mood);
    if (collection) params.set('collection', collection);
    if (size) params.set('size', size);
    if (availability) params.set('availability', availability);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (minRating) params.set('minRating', minRating);
    if (sort) params.set('sort', sort);

    apiRequest<{ products: Product[] }>(`/api/products?${params.toString()}`)
      .then((res) => setProducts(res.products))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [q, family, mood, collection, size, availability, maxPrice, minRating, sort]);

  function updateFilter(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  }

  function clearAllFilters() {
    setSearchParams(new URLSearchParams());
    setLocalSearch('');
  }

  const hasFilters = Boolean(
    q || family || mood || collection || size || availability || maxPrice || minRating
  );

  const filterPanel = (
    <div className="space-y-7 text-sm">
      <div>
        <label htmlFor="shop-search" className="block text-xs tracking-[0.12em] uppercase text-[#7F6759] mb-2">
          Search
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateFilter('q', localSearch.trim());
          }}
          className="flex rounded-full border border-[#DFCFC1] bg-[#FFFDF9] overflow-hidden"
        >
          <input
            id="shop-search"
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Rose, cedar, vanilla..."
            className="flex-1 min-w-0 px-3 py-2 text-xs text-[#5C1D2E] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search"
            className="px-3 text-[#7F6759] hover:text-[#5C1D2E] cursor-pointer"
          >
            <Search size={14} />
          </button>
        </form>
      </div>

      <div>
        <p className="text-xs tracking-[0.12em] uppercase text-[#7F6759] mb-2.5">
          Fragrance Family
        </p>
        <div className="flex flex-col items-start gap-1.5">
          {FAMILIES.map((fam) => (
            <button
              key={fam}
              type="button"
              onClick={() => updateFilter('family', family === fam ? '' : fam)}
              className={`text-xs py-0.5 border-b transition-colors cursor-pointer ${
                family === fam
                  ? 'border-[#5C1D2E] text-[#5C1D2E] font-medium'
                  : 'border-transparent text-[#7F6759] hover:text-[#5C1D2E]'
              }`}
            >
              {fam}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs tracking-[0.12em] uppercase text-[#7F6759] mb-2.5">
          Mood
        </p>
        <div className="flex flex-wrap gap-1.5">
          {MOODS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => updateFilter('mood', mood === m ? '' : m)}
              className={`px-3 py-1.5 rounded-full text-xs border transition-colors btn-squeeze cursor-pointer ${
                mood === m
                  ? 'bg-[#5C1D2E] text-[#FBF5DA] border-[#5C1D2E]'
                  : 'bg-[#FFFDF9] border-[#DFCFC1] text-[#3E121F] hover:border-[#5C1D2E]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs tracking-[0.12em] uppercase text-[#7F6759] mb-2.5">
          Collection
        </p>
        <select
          aria-label="Filter by collection"
          value={collection}
          onChange={(e) => updateFilter('collection', e.target.value)}
          className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-xs text-[#5C1D2E]"
        >
          <option value="">All Collections</option>
          {collections.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <p className="text-xs tracking-[0.12em] uppercase text-[#7F6759] mb-2.5">
          Candle Size
        </p>
        <div className="flex flex-wrap gap-1.5">
          {SIZES.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => updateFilter('size', size === sz ? '' : sz)}
              className={`px-3 py-1.5 rounded-full text-xs border transition-colors btn-squeeze cursor-pointer ${
                size === sz
                  ? 'bg-[#5C1D2E] text-[#FBF5DA] border-[#5C1D2E]'
                  : 'bg-[#FFFDF9] border-[#DFCFC1] text-[#3E121F] hover:border-[#5C1D2E]'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs tracking-[0.12em] uppercase text-[#7F6759] mb-2.5">
          Maximum Price (INR)
        </p>
        <select
          aria-label="Maximum price"
          value={maxPrice}
          onChange={(e) => updateFilter('maxPrice', e.target.value)}
          className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-xs text-[#5C1D2E]"
        >
          <option value="">Any Price</option>
          <option value="1600">Up to ₹1,600</option>
          <option value="1900">Up to ₹1,900</option>
          <option value="2500">Up to ₹2,500</option>
          <option value="4000">Up to ₹4,000</option>
        </select>
      </div>

      <div>
        <p className="text-xs tracking-[0.12em] uppercase text-[#7F6759] mb-2.5">
          Minimum Rating
        </p>
        <select
          aria-label="Minimum rating"
          value={minRating}
          onChange={(e) => updateFilter('minRating', e.target.value)}
          className="w-full bg-[#FFFFFF] border border-[#DFCFC1] px-3 py-2 text-xs text-[#5C1D2E]"
        >
          <option value="">All Ratings</option>
          <option value="4">4 Stars &amp; Above</option>
          <option value="5">5 Stars</option>
        </select>
      </div>

      <label className="flex items-center gap-2 text-xs text-[#3E121F] cursor-pointer">
        <input
          type="checkbox"
          checked={availability === 'in-stock'}
          onChange={(e) => updateFilter('availability', e.target.checked ? 'in-stock' : '')}
          className="accent-[#5C1D2E]"
        />
        <span>In stock only</span>
      </label>

      {hasFilters && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="text-xs text-[#8F3A2F] underline underline-offset-4 cursor-pointer"
        >
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-[1360px] mx-auto px-5 md:px-10 py-14 md:py-18">
      <div className="border-b border-[#DFCFC1] pb-9 mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-serif italic text-xl text-[#85701C] mb-1">
            The Apothecary Catalogue
          </p>
          <h1 className="font-serif text-4xl md:text-6xl leading-[1.02] text-[#5C1D2E]">
            <BlurRevealText
              text={mood ? `${mood} Scents` : family ? `${family} Candles` : 'Shop All Candles'}
              immediate
              wordDelay={65}
            />
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#DFCFC1] bg-[#FAF5F0] text-xs font-medium text-[#5C1D2E] btn-squeeze cursor-pointer"
          >
            <SlidersHorizontal size={14} />
            <span>Filters</span>
          </button>
          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="rounded-full bg-[#FAF5F0] border border-[#DFCFC1] px-4 py-2.5 text-xs text-[#5C1D2E] focus:outline-none focus:border-[#5C1D2E]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="hidden lg:block lg:col-span-3">{filterPanel}</aside>

        <div className="lg:col-span-9">
          <div className="flex items-center justify-between mb-6 text-xs text-[#7F6759]">
            <span className="tabular-nums">
              {loading ? 'Loading catalogue...' : `${products.length} candle${products.length === 1 ? '' : 's'}`}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[#5C1D2E] underline underline-offset-4 cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="bg-[#FAF5F0] border border-[#DFCFC1] rounded-xl overflow-hidden">
                  <div className="aspect-[4/3] shimmer-bg" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-3 w-1/3 rounded shimmer-bg" />
                    <div className="h-5 w-2/3 rounded shimmer-bg" />
                    <div className="h-3 w-full rounded shimmer-bg" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-[#FAF5F0] border border-[#DFCFC1] p-12 text-center">
              <p className="font-serif text-3xl text-[#5C1D2E]">No matching candles found</p>
              <p className="text-sm text-[#7F6759] mt-2">
                Try broadening your scent family, mood, or price filter.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-6 px-6 py-2.5 bg-[#5C1D2E] text-[#F4ECE4] text-xs font-medium tracking-wider uppercase cursor-pointer"
              >
                Show All Candles
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#5C1D2E]/40" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative w-80 max-w-[85vw] bg-[#F4ECE4] h-full overflow-y-auto p-6 border-r border-[#DFCFC1]">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-[#DFCFC1]">
              <h2 className="font-serif text-2xl text-[#5C1D2E]">Filter Candles</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="h-8 w-8 flex items-center justify-center cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
