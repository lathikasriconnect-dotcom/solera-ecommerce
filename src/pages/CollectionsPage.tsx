import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import type { Collection, Product } from '../types.ts';
import { ProductCard, SoleraImage } from '../components/SoleraUI.tsx';
import { ScrollReveal } from '../components/Motion.tsx';
import { AmbientAura, BlurRevealText } from '../components/CreativeUI.tsx';
import { cn } from '../lib/format.ts';

export function CollectionsIndexPage() {
  const [collections, setCollections] = useState<(Collection & { product_count?: number })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Collections — SOLÉRA';
    apiRequest<{ collections: (Collection & { product_count?: number })[] }>('/api/collections')
      .then((res) => setCollections(res.collections))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="relative overflow-hidden paper-grain">
      <AmbientAura tone="light" />
      <div className="relative z-10 max-w-[1360px] mx-auto px-5 md:px-10 py-14 md:py-20">
        <div className="border-b border-[#DFCFC1] pb-10 mb-14 max-w-2xl">
          <p className="font-serif italic text-2xl text-[#85701C] mb-1">
            Curated fragrance worlds
          </p>
          <h1 className="font-serif text-5xl md:text-6xl leading-[1.02] text-[#5C1D2E]">
            <BlurRevealText text="Collections" immediate wordDelay={70} />
          </h1>
          <p className="mt-4 text-sm md:text-base text-[#7F6759] leading-relaxed">
            Explore our small-batch botanical pours arranged by mood, time of day, and unhurried gifting rituals.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-7">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className={cn(
                  'aspect-[4/3] rounded-3xl shimmer-bg',
                  n === 1 || n === 4 ? 'lg:col-span-7' : 'lg:col-span-5'
                )}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-7">
            {collections.map((col, idx) => {
              const isWide = idx % 4 === 0 || idx % 4 === 3;
              return (
                <ScrollReveal
                  key={col.id}
                  delay={idx * 60}
                  className={cn(isWide ? 'lg:col-span-7' : 'lg:col-span-5')}
                >
                  <Link
                    to={`/collections/${col.slug}`}
                    className="group block h-full rounded-3xl bg-[#FAF5F0] border border-[#DFCFC1] overflow-hidden shadow-[0_12px_32px_rgba(92,29,46,0.06)] hover:shadow-[0_22px_46px_rgba(92,29,46,0.14)] hover:-translate-y-1 transition-all duration-400 flex flex-col"
                  >
                    <div className="relative overflow-hidden">
                      <SoleraImage
                        src={col.image_url}
                        alt={col.name}
                        aspect={isWide ? 'aspect-[16/10]' : 'aspect-[4/3]'}
                        className="group-hover:scale-[1.06]"
                      />
                      <span
                        aria-hidden="true"
                        className="font-serif italic text-3xl text-[#FBF5DA] drop-shadow-md absolute top-4 right-5"
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <div className="p-7 flex-1 flex flex-col">
                      <p className="font-serif italic text-base text-[#85701C] tabular-nums mb-1">
                        {col.product_count ?? 0} handcrafted candle{col.product_count === 1 ? '' : 's'}
                      </p>
                      <h2 className="font-serif text-3xl md:text-4xl text-[#5C1D2E] group-hover:text-[#7B2D41] transition-colors">
                        {col.name}
                      </h2>
                      <p className="mt-2.5 text-sm text-[#7F6759] leading-relaxed max-w-lg">
                        {col.description}
                      </p>
                      <span className="mt-auto pt-5 inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#5C1D2E] group-hover:translate-x-1 transition-transform">
                        <span>Explore edit</span>
                        <ArrowRight size={13} />
                      </span>
                    </div>
                  </Link>
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function CollectionDetailPage() {
  const { slug } = useParams();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError('');
    apiRequest<{ collection: Collection; products: Product[] }>(`/api/collections/${slug}`)
      .then((res) => {
        setCollection(res.collection);
        setProducts(res.products);
        document.title = `${res.collection.name} — SOLÉRA`;
      })
      .catch((err: any) => setError(err?.message || 'Collection not found.'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-20 text-sm text-[#7F6759]">
        Loading collection...
      </div>
    );
  }

  if (error || !collection) {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center">
        <h1 className="font-serif text-4xl text-[#5C1D2E]">Collection not found</h1>
        <p className="mt-2 text-sm text-[#7F6759]">{error}</p>
        <Link
          to="/collections"
          className="mt-6 inline-block px-6 py-2.5 bg-[#5C1D2E] text-[#F4ECE4] text-xs uppercase tracking-wider"
        >
          Back to Collections
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <Link
        to="/collections"
        className="inline-flex items-center gap-1.5 text-xs text-[#7F6759] hover:text-[#5C1D2E] mb-8"
      >
        <ArrowLeft size={13} />
        <span>All Collections</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b border-[#DFCFC1] pb-12 mb-12">
        <div className="lg:col-span-6">
          <p className="text-xs tracking-[0.16em] uppercase text-[#85701C] mb-2">
            SOLÉRA Collection
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-[#5C1D2E]">
            {collection.name}
          </h1>
          <p className="mt-4 text-base text-[#3E121F] leading-relaxed max-w-lg">
            {collection.description}
          </p>
          <p className="mt-3 text-xs text-[#7F6759] tabular-nums">
            {products.length} handcrafted candle{products.length === 1 ? '' : 's'}
          </p>
        </div>
        <div className="lg:col-span-6">
          <SoleraImage
            src={collection.image_url}
            alt={collection.name}
            aspect="aspect-[16/9]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
        {products.map((prod) => (
          <ProductCard key={prod.id} product={prod} />
        ))}
      </div>
    </div>
  );
}
