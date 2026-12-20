import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiClock, FiSearch, FiShoppingBag, FiX } from 'react-icons/fi';
import ProductCard from '../components/ProductCard';
import { fetchCatalog, fetchReviewSummaries } from '../services/firestoreService';
import {
  normalizeCategory,
  PRODUCT_CATEGORIES,
  type Product,
  type ProductCategory,
} from '../types/domain';
import { getRecentlyViewedIds } from '../utils/recentlyViewed';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'in-stock';

interface ShopLocationState {
  autoFilterCategory?: string;
  occasionTitle?: string;
  highlightProductId?: string | number;
}

export default function Shop() {
  const routerLocation = useLocation();
  const locationState = (routerLocation.state as ShopLocationState | null) || null;

  const [catalog, setCatalog] = useState<Product[]>([]);
  const [reviewSummaries, setReviewSummaries] = useState<
    Record<string, { avg: number; count: number }>
  >({});
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>(() => {
    if (locationState?.autoFilterCategory) {
      return normalizeCategory(locationState.autoFilterCategory);
    }
    return 'All';
  });
  const [occasionLabel, setOccasionLabel] = useState<string | null>(
    locationState?.occasionTitle || null,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [highlightedId, setHighlightedId] = useState<string | null>(
    locationState?.highlightProductId ? String(locationState.highlightProductId) : null,
  );
  const [recentIds] = useState<string[]>(() => getRecentlyViewedIds());

  useEffect(() => {
    if (locationState?.autoFilterCategory) {
      setSelectedCategory(normalizeCategory(locationState.autoFilterCategory));
    }
    if (locationState?.occasionTitle) {
      setOccasionLabel(locationState.occasionTitle);
    }
    if (locationState?.highlightProductId) {
      setHighlightedId(String(locationState.highlightProductId));
    }
  }, [locationState]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const [{ products }, summaries] = await Promise.all([
        fetchCatalog(),
        fetchReviewSummaries(),
      ]);
      if (!active) return;
      setCatalog(products);
      setReviewSummaries(summaries);
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!highlightedId || catalog.length === 0) return;
    const timer = setTimeout(() => {
      const targetEl = document.getElementById(`product-node-${highlightedId}`);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'auto', block: 'center' });
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [highlightedId, catalog]);

  const filteredProducts = useMemo(() => {
    const queryLower = searchQuery.trim().toLowerCase();

    const base = catalog.filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !queryLower ||
        item.name.toLowerCase().includes(queryLower) ||
        item.description.toLowerCase().includes(queryLower) ||
        item.category.toLowerCase().includes(queryLower);
      const matchesStockFilter = sortBy === 'in-stock' ? item.inStock : true;
      return matchesCategory && matchesSearch && matchesStockFilter;
    });

    if (sortBy === 'price-asc') {
      return [...base].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...base].sort((a, b) => b.price - a.price);
    }
    return base;
  }, [catalog, selectedCategory, searchQuery, sortBy]);

  const recentlyViewedProducts = useMemo(() => {
    if (recentIds.length === 0 || catalog.length === 0) return [];
    const byId = new Map(catalog.map((item) => [item.id, item]));
    return recentIds
      .map((id) => byId.get(id))
      .filter((item): item is Product => Boolean(item))
      .slice(0, 6);
  }, [recentIds, catalog]);

  const clearFilters = () => {
    setSelectedCategory('All');
    setOccasionLabel(null);
    setSearchQuery('');
    setSortBy('featured');
    setHighlightedId(null);
  };

  return (
    <div className="pt-20 lg:pt-28 bg-tassar-cream min-h-screen pb-24 text-tassar-earth">
      <header className="max-w-7xl mx-auto px-4 sm:px-6 mb-6 lg:mb-8 text-left border-b border-tassar-earth/25 pb-5">
        <span className="text-xs uppercase tracking-[0.2em] text-tassar-madderRed font-bold block">
          Direct From The Loom
        </span>
        <h1 className="text-3xl md:text-5xl font-display font-bold mt-1 text-neutral-900">
          Artisan Marketplace
        </h1>
        <p className="text-sm md:text-base text-neutral-700 mt-2 max-w-2xl">
          Browse authentic handwoven wild Tassar silk pieces crafted by Telangana pit-loom weaving families.
        </p>

        {occasionLabel && (
          <div className="mt-4 inline-flex items-center gap-3 bg-white border border-tassar-raw/60 px-3.5 py-2 text-xs">
            <span className="font-semibold text-tassar-earth">
              Occasion Edit: <strong className="text-tassar-madderRed">{occasionLabel}</strong>
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="text-neutral-500 hover:text-tassar-earth font-bold uppercase tracking-wider text-[11px]"
            >
              Clear
            </button>
          </div>
        )}
      </header>

      {/* SEARCH, CATEGORY TABS, AND SORT CONTROLS */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-7 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 items-center">
          <div className="md:col-span-7 relative">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 text-sm" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sarees, shawls, raw silk, madder, zari..."
              className="w-full min-h-[44px] bg-white border border-tassar-raw/60 pl-10 pr-10 py-2.5 text-sm text-neutral-900 outline-none focus:border-tassar-earth"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-500 hover:text-neutral-900"
              >
                <FiX className="text-sm" />
              </button>
            )}
          </div>

          <div className="md:col-span-5 flex items-center justify-between md:justify-end gap-3">
            <label
              htmlFor="shop-sort"
              className="text-xs font-semibold uppercase tracking-wider text-neutral-600 whitespace-nowrap"
            >
              Sort By
            </label>
            <select
              id="shop-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="flex-1 md:flex-none min-h-[44px] bg-white border border-tassar-raw/60 px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-900 outline-none focus:border-tassar-earth cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="in-stock">In Stock Only</option>
            </select>
          </div>
        </div>

        <div className="flex flex-row overflow-x-auto no-scrollbar md:flex-wrap gap-2 border-b border-tassar-raw/40 pb-3">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setOccasionLabel(null);
              setHighlightedId(null);
            }}
            className={`min-h-[44px] px-4 py-2 text-xs font-bold tracking-widest uppercase transition-colors shrink-0 whitespace-nowrap ${
              selectedCategory === 'All'
                ? 'bg-tassar-earth text-tassar-cream'
                : 'bg-white text-neutral-800 border border-tassar-raw/40 hover:border-tassar-earth'
            }`}
          >
            All ({catalog.length})
          </button>

          {PRODUCT_CATEGORIES.map((category) => {
            const count = catalog.filter((p) => p.category === category).length;
            return (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setSelectedCategory(category);
                  setOccasionLabel(null);
                  setHighlightedId(null);
                }}
                className={`min-h-[44px] px-4 py-2 text-xs font-bold tracking-widest uppercase transition-colors shrink-0 whitespace-nowrap ${
                  selectedCategory === category
                    ? 'bg-tassar-earth text-tassar-cream'
                    : 'bg-white text-neutral-800 border border-tassar-raw/40 hover:border-tassar-earth'
                }`}
              >
                {category} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* PRODUCT GRID */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 space-y-16">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-tassar-raw/40 p-4 h-[360px]"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-tassar-raw/50 p-10 md:p-16 text-center max-w-xl mx-auto space-y-4">
            <FiShoppingBag className="text-3xl text-tassar-deepGold mx-auto" />
            <h2 className="font-display text-xl font-bold text-neutral-900">
              No Matching Pieces Found
            </h2>
            <p className="text-sm text-neutral-600">
              Try clearing your search filter or switching to another weave category.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[44px] px-6 py-2.5 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 md:gap-8">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                highlighted={highlightedId === product.id}
                ratingSummary={reviewSummaries[product.id]}
              />
            ))}
          </div>
        )}

        {/* RECENTLY VIEWED STRIP */}
        {!loading && recentlyViewedProducts.length > 0 && (
          <section className="pt-10 border-t border-tassar-raw/45 text-left">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div className="flex items-center gap-2">
                <FiClock className="text-tassar-madderRed text-base" />
                <h2 className="font-display text-2xl font-bold text-tassar-earth">
                  Recently Viewed Weaves
                </h2>
              </div>
              <span className="text-xs font-mono uppercase tracking-wider text-neutral-500">
                {recentlyViewedProducts.length} saved locally
              </span>
            </div>

            <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 no-scrollbar">
              {recentlyViewedProducts.map((item) => (
                <Link
                  key={item.id}
                  to={`/product/${item.id}`}
                  className="w-[68vw] sm:w-[250px] shrink-0 snap-start bg-white border border-tassar-raw/45 p-3 hover:border-tassar-earth transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/5] w-full bg-tassar-cream border border-tassar-raw/30 overflow-hidden mb-3">
                      {item.images?.[0] && (
                        <img
                          src={item.images[0]}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-tassar-earth/70">
                      {item.category}
                    </span>
                    <h3 className="font-display text-sm font-bold text-neutral-900 line-clamp-1 mt-0.5">
                      {item.name}
                    </h3>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-bold text-neutral-900 mt-2 block">
                    ₹{Number(item.price).toLocaleString('en-IN')}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
