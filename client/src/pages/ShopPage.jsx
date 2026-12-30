import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';
import ProductCard from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { AUDIENCE_OPTIONS, AUDIENCE_SIZES } from '../utils/sizes';

const SUBCATEGORIES = [
  { key: 'oxford', label: 'Oxfords' },
  { key: 'loafer', label: 'Loafers & Moccs' },
  { key: 'brogue', label: 'Brogues & Derbies' },
  { key: 'runner', label: 'Athletic Runners' },
  { key: 'court', label: 'Court Sneakers' },
  { key: 'trail', label: 'Trail Shoes' },
];

const PRICE_OPTIONS = [
  { label: 'All Prices', value: '' },
  { label: 'Under Rs 8,000', value: '8000' },
  { label: 'Under Rs 13,000', value: '13000' },
  { label: 'Rs 18,000 & Under', value: '18000' },
];

export default function ShopPage({ fixedAudience = '' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings } = useStore();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const audienceParam = useMemo(() => {
    if (fixedAudience) return fixedAudience;
    const a = searchParams.get('audience');
    return ['men', 'women', 'kids'].includes(a) ? a : 'all';
  }, [fixedAudience, searchParams]);

  const cat = searchParams.get('cat') || 'all';
  const subParam = searchParams.get('sub') || '';
  const activeSubs = useMemo(() => subParam.split(',').map((s) => s.trim()).filter(Boolean), [subParam]);
  const q = searchParams.get('q') || '';
  const sale = searchParams.get('sale') === '1';
  const size = searchParams.get('size') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'featured';
  const page = Math.max(1, Number(searchParams.get('page') || 1));

  const sizeOptions = AUDIENCE_SIZES[audienceParam] || AUDIENCE_SIZES.all;

  const [searchInput, setSearchInput] = useState(q);
  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  function updateParams(patch) {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '' || (k === 'cat' && v === 'all') || (k === 'audience' && v === 'all')) next.delete(k);
      else next.set(k, String(v));
    });
    if (!('page' in patch)) next.delete('page');
    setSearchParams(next);
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== q) {
        updateParams({ q: searchInput.trim() });
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = { page, limit: 24, sort };
    if (audienceParam !== 'all') params.audience = audienceParam;
    if (cat !== 'all') params.cat = cat;
    if (subParam) params.sub = subParam;
    if (q) params.q = q;
    if (sale) params.sale = '1';
    if (size) params.size = size;
    if (maxPrice) params.maxPrice = maxPrice;

    api
      .get('/products', { params })
      .then((res) => {
        if (!active) return;
        setProducts(res.data.products || []);
        setTotal(res.data.total || 0);
        setPages(res.data.pages || 1);
      })
      .catch((err) => {
        if (active) setError(apiErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [audienceParam, cat, subParam, q, sale, size, maxPrice, sort, page]);

  function toggleSub(key) {
    const set = new Set(activeSubs);
    if (set.has(key)) set.delete(key);
    else set.add(key);
    updateParams({ sub: Array.from(set).join(',') });
  }

  function clearAll() {
    setSearchInput('');
    setSearchParams({});
  }

  const activeFilterCount =
    (!fixedAudience && audienceParam !== 'all' ? 1 : 0) +
    (cat !== 'all' ? 1 : 0) +
    activeSubs.length +
    (q ? 1 : 0) +
    (sale ? 1 : 0) +
    (size ? 1 : 0) +
    (maxPrice ? 1 : 0);

  const deptCopy = {
    men: { title: settings.texts?.mensTitle || "Men's Shoes Collection", sub: settings.texts?.mensSubtitle || '', range: 'Sizes US 6 to 12' },
    women: { title: settings.texts?.ladiesTitle || "Ladies' Shoes Collection", sub: settings.texts?.ladiesSubtitle || '', range: 'Sizes US 4 to 10' },
    kids: { title: settings.texts?.kidsTitle || "Kids' Shoes Collection", sub: settings.texts?.kidsSubtitle || '', range: 'Sizes US 10K to US 5' },
  }[audienceParam];

  const heading = q
    ? `Results for "${q}"`
    : deptCopy
      ? deptCopy.title
      : sale
        ? 'Flash Sale & Seasonal Offers'
        : cat === 'dress'
          ? 'Formal & Dress Shoes'
          : cat === 'athletic'
            ? 'Casual & Athletic'
            : 'All Footwear Collection';

  const eyebrow = deptCopy ? deptCopy.range : 'MEN · LADIES · KIDS · ALL SIZES';

  const filterPanel = (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between">
        <h2 className="font-label text-label-md text-on-surface uppercase">Filters</h2>
        {activeFilterCount > 0 && (
          <button type="button" onClick={clearAll} className="font-label text-label-sm text-primary hover:underline">
            Clear all ({activeFilterCount})
          </button>
        )}
      </div>

      {!fixedAudience && (
        <div>
          <p className="font-label text-label-md text-on-surface mb-2.5">DEPARTMENT</p>
          <div className="flex flex-col gap-1.5">
            {AUDIENCE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                data-testid={`filter-audience-${opt.value}`}
                onClick={() => updateParams({ audience: opt.value, size: '' })}
                className={`text-left px-gutter-sm py-2 rounded font-body text-body-md transition-colors ${
                  audienceParam === opt.value
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'text-on-surface hover:bg-surface-container-low'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="font-label text-label-md text-on-surface mb-2.5">STYLE TYPE</p>
        <div className="flex flex-col gap-1.5">
          {[
            { key: 'all', label: 'All Styles' },
            { key: 'dress', label: 'Formal & Dress' },
            { key: 'athletic', label: 'Casual & Athletic' },
          ].map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => updateParams({ cat: c.key })}
              className={`text-left px-gutter-sm py-2 rounded font-body text-body-md transition-colors ${
                cat === c.key ? 'bg-primary text-on-primary font-semibold' : 'text-on-surface hover:bg-surface-container-low'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="font-label text-label-md text-on-surface mb-2.5">STYLE</p>
        <div className="flex flex-col gap-1.5">
          {SUBCATEGORIES.map((s) => {
            const checked = activeSubs.includes(s.key);
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => toggleSub(s.key)}
                className="flex items-center gap-2.5 py-1.5 text-left font-body text-body-md text-on-surface hover:text-primary"
              >
                <span
                  className={`w-4 h-4 rounded-sm border flex items-center justify-center ${
                    checked ? 'bg-primary border-primary text-on-primary' : 'border-outline bg-surface-container-lowest'
                  }`}
                >
                  {checked && <span className="material-symbols-outlined text-[13px]">check</span>}
                </span>
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="font-label text-label-md text-on-surface mb-2.5" data-testid="size-filter-label">
          US SIZE {audienceParam === 'men' ? '(6-12)' : audienceParam === 'women' ? '(4-10)' : audienceParam === 'kids' ? '(KIDS)' : ''}
        </p>
        <div className="grid grid-cols-4 gap-1.5" data-testid="size-filter-grid">
          {sizeOptions.map((sz) => (
            <button
              key={sz}
              type="button"
              data-testid={`size-filter-${sz.replace(/\s+/g, '')}`}
              onClick={() => updateParams({ size: size === sz ? '' : sz })}
              className={`py-1.5 rounded border font-label text-label-sm transition-colors ${
                size === sz
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-lowest border-outline-variant text-on-surface hover:border-primary'
              }`}
            >
              {sz.replace('US ', '')}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="font-label text-label-md text-on-surface mb-2.5">PRICE</p>
        <div className="flex flex-col gap-1">
          {PRICE_OPTIONS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => updateParams({ maxPrice: p.value })}
              className={`text-left px-gutter-sm py-1.5 rounded font-body text-body-md ${
                maxPrice === p.value ? 'bg-surface-container text-primary font-semibold' : 'text-on-surface hover:bg-surface-container-low'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={sale}
          onChange={(e) => updateParams({ sale: e.target.checked ? '1' : '' })}
          className="rounded border-outline text-primary focus:ring-primary"
        />
        <span className="font-body text-body-md text-on-surface">Discounted items only</span>
      </label>
    </div>
  );

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-xl py-gutter-lg sm:py-gutter-xl overflow-x-hidden">
      <nav className="font-label text-label-sm text-on-surface-variant flex flex-wrap items-center gap-2 mb-gutter-md">
        <Link to="/" className="hover:text-primary">Home</Link>
        <span>/</span>
        {fixedAudience ? (
          <span className="text-on-surface">{audienceParam === 'men' ? "Men's" : audienceParam === 'women' ? "Ladies'" : 'Kids'}</span>
        ) : (
          <>
            <Link to="/shop" className="hover:text-primary">Shop</Link>
            {cat !== 'all' && (
              <>
                <span>/</span>
                <span className="text-on-surface">{cat === 'dress' ? 'Formal & Dress' : 'Casual & Athletic'}</span>
              </>
            )}
          </>
        )}
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl">
        <div className="min-w-0 max-w-full">
          <span className="font-label text-label-md text-primary uppercase block">{eyebrow}</span>
          <h1 className="font-headline text-display-md-mobile md:text-display-md text-on-surface mt-1 break-words">{heading}</h1>
          {deptCopy?.sub && <p className="font-body text-body-md text-on-surface-variant mt-2 max-w-2xl">{deptCopy.sub}</p>}
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            {loading ? 'Loading styles...' : `${total} ${total === 1 ? 'style' : 'styles'} available · COD, JazzCash & EasyPaisa accepted`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm w-full xl:w-auto xl:max-w-2xl">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-gutter-md py-2.5 rounded border border-outline-variant bg-surface-container-lowest font-label text-label-md"
          >
            <span className="material-symbols-outlined text-[18px]">tune</span>
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>

          <div className="relative flex-1 min-w-[160px] sm:w-64 sm:flex-none">
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">search</span>
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search styles..."
              className="w-full min-w-0 rounded border border-outline-variant bg-surface-container-lowest pl-9 pr-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            aria-label="Sort products"
            className="max-w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2.5 font-label text-label-md focus:border-primary focus:ring-1 focus:ring-primary"
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg xl:gap-gutter-xl items-start">
        <aside className="hidden lg:block lg:col-span-3 bg-surface-container-lowest border border-outline-variant rounded p-gutter-md lg:sticky lg:top-24">
          {filterPanel}
        </aside>

        <div className="lg:col-span-9 min-w-0">
          {error && (
            <div className="mb-gutter-md p-gutter-md rounded bg-red-50 border border-red-200 text-error font-body text-body-md">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter-lg">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="border border-outline-variant rounded p-gutter-md animate-pulse">
                  <div className="aspect-[4/3] bg-surface-container rounded-sm mb-3" />
                  <div className="h-4 bg-surface-container rounded w-3/4 mb-2" />
                  <div className="h-3 bg-surface-container rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-xl text-center">
              <span className="material-symbols-outlined text-[48px] text-outline">search_off</span>
              <h3 className="font-headline text-headline-sm text-on-surface mt-2">No shoes match these filters</h3>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                Try removing a filter or browsing the full collection.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-gutter-md bg-primary text-on-primary px-gutter-lg py-2.5 rounded font-body text-label-lg hover:bg-secondary"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter-lg items-stretch">
                {products.map((p) => (
                  <ProductCard key={p.sku} product={p} />
                ))}
              </div>

              {pages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-gutter-xl">
                  {Array.from({ length: pages }).map((_, idx) => (
                    <button
                      key={idx + 1}
                      type="button"
                      onClick={() => updateParams({ page: idx + 1 })}
                      className={`w-10 h-10 rounded font-label text-label-md ${
                        page === idx + 1
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-primary'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/30 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileFiltersOpen(false);
          }}
        >
          <div className="ml-auto h-full w-full max-w-xs bg-surface-container-lowest p-gutter-lg overflow-y-auto">
            <div className="flex items-center justify-between mb-gutter-md">
              <span className="font-headline text-headline-sm">Filter Shoes</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-8 h-8 rounded border border-outline-variant flex items-center justify-center"
                aria-label="Close filters"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            {filterPanel}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-gutter-lg w-full bg-primary text-on-primary py-2.5 rounded font-body text-label-lg"
            >
              Show {total} Styles
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
