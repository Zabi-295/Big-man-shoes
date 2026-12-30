import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import SnowEffect from '../components/SnowEffect';
import ProductCard from '../components/ProductCard';

const DEADLINE_KEY = 'bms_winter_sale_deadline';

function getRemainingParts(deadlineMs) {
  const diff = Math.max(0, deadlineMs - Date.now());
  const totalSecs = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSecs / 86400),
    hours: Math.floor((totalSecs % 86400) / 3600),
    minutes: Math.floor((totalSecs % 3600) / 60),
    seconds: totalSecs % 60,
  };
}

const TABS = [
  { key: 'all', label: 'All Winter Deals' },
  { key: 'men', label: "Men's" },
  { key: 'women', label: "Ladies'" },
  { key: 'kids', label: 'Kids' },
];

export default function SalePage() {
  const { settings } = useStore();
  const { applyPromo, promo, promoBlocked } = useCart();
  const durationHours = Number(settings.saleDurationHours) > 0 ? Number(settings.saleDurationHours) : 72;
  const durationMs = durationHours * 60 * 60 * 1000;

  const [tick, setTick] = useState(() => Date.now());
  const [products, setProducts] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [sortBy, setSortBy] = useState('discount');
  const [activePromos, setActivePromos] = useState([]);

  useEffect(() => {
    const timer = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/products', { params: { salePage: '1', limit: 60 } })
      .then((res) => {
        if (active) setProducts(res.data?.products || []);
      })
      .catch(() => {
        if (active) setProducts([]);
      });
    api
      .get('/promos/active')
      .then((res) => {
        if (active) setActivePromos(res.data?.promos || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const deadlineMs = useMemo(() => {
    void tick;
    const now = Date.now();
    if (settings.saleEndAt) {
      const end = new Date(settings.saleEndAt).getTime();
      if (Number.isFinite(end)) {
        if (end > now) return end;
        if (settings.saleAutoExtend !== false) {
          const cycles = Math.floor((now - end) / durationMs) + 1;
          return end + cycles * durationMs;
        }
        return end;
      }
    }
    try {
      const stored = Number(localStorage.getItem(DEADLINE_KEY));
      if (Number.isFinite(stored) && stored > now + 1000) return stored;
    } catch {}
    const next = now + durationMs;
    try {
      localStorage.setItem(DEADLINE_KEY, String(next));
    } catch {}
    return next;
  }, [settings.saleEndAt, settings.saleAutoExtend, durationMs, tick]);

  const remaining = getRemainingParts(deadlineMs);
  const saleEnded = remaining.days === 0 && remaining.hours === 0 && remaining.minutes === 0 && remaining.seconds === 0;
  const snowEnabled = settings.winterSnowEnabled !== false;
  const texts = settings.texts || {};

  const saleProducts = useMemo(() => {
    const source = products || [];
    return source
      .filter((p) => p.onSalePage === true)
      .map((p) => {
        const compare = Number(p.comparePrice || 0);
        const price = Number(p.price) || 0;
        const pct = compare > price ? Math.round(((compare - price) / compare) * 100) : 0;
        return { ...p, comparePrice: compare, discountPct: pct, badge: pct > 0 ? `-${pct}% WINTER SALE` : p.badge || 'SALE' };
      });
  }, [products]);

  const visibleProducts = useMemo(() => {
    const filtered = saleProducts.filter((p) => activeTab === 'all' || (p.audience || 'men') === activeTab);
    const sorted = [...filtered];
    if (sortBy === 'discount') sorted.sort((a, b) => b.discountPct - a.discountPct || Number(a.saleOrder || 99) - Number(b.saleOrder || 99));
    else if (sortBy === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    else sorted.sort((a, b) => Number(a.saleOrder || 99) - Number(b.saleOrder || 99));
    return sorted;
  }, [saleProducts, activeTab, sortBy]);

  const promoChips = useMemo(() => {
    const list = [...activePromos];
    if (settings.promoCode && !list.some((p) => p.code === settings.promoCode)) {
      list.unshift({ code: settings.promoCode, percent: settings.promoPercent, label: '' });
    }
    return list.slice(0, 5);
  }, [activePromos, settings.promoCode, settings.promoPercent]);

  const timeUnits = [
    { label: 'Days', value: String(remaining.days).padStart(2, '0'), testId: 'timer-days' },
    { label: 'Hours', value: String(remaining.hours).padStart(2, '0'), testId: 'timer-hours' },
    { label: 'Minutes', value: String(remaining.minutes).padStart(2, '0'), testId: 'timer-minutes' },
    { label: 'Seconds', value: String(remaining.seconds).padStart(2, '0'), testId: 'timer-seconds' },
  ];

  return (
    <main className="flex-1 bg-surface overflow-x-hidden relative">
      {snowEnabled && <SnowEffect count={22} fallDistance={1150} fixed opacityScale={0.5} seed={88} />}

      <section className="relative overflow-hidden bg-gradient-to-br from-[#05261E] via-primary to-[#136B53] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-primary-container/15 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-20 w-96 h-96 rounded-full bg-sky-200/15 blur-3xl" />
        {snowEnabled && <SnowEffect count={56} fallDistance={820} seed={404} />}

        <div className="relative z-10 max-w-6xl mx-auto px-gutter-md sm:px-gutter-xl py-12 sm:py-16 md:py-20 text-center">
          <span className="inline-flex items-center gap-2 bg-white/15 border border-white/25 backdrop-blur-sm text-white px-4 py-1.5 rounded-full font-label text-label-sm uppercase tracking-wider">
            <span className="material-symbols-outlined text-[18px]">ac_unit</span>
            {texts.saleBadge || 'Winter Sale Is Live Now'}
          </span>

          <h1 className="mt-gutter-md font-headline text-display-md-mobile sm:text-display-md md:text-display-lg uppercase leading-none text-white text-balance">
            {texts.saleTitle || 'Winter Mega Sale'}
          </h1>
          <p className="mt-gutter-sm font-body text-body-lg text-primary-container max-w-2xl mx-auto text-pretty">
            {texts.saleSubtitle || 'Up to 30% OFF formal leather & athletic sneakers with winter deals on selected pairs.'}
          </p>

          <div className="mt-8 sm:mt-10" data-testid="big-sale-timer" data-deadline={String(deadlineMs)}>
            <div className="flex items-center justify-center gap-2 mb-4">
              {!saleEnded && <span className="w-2.5 h-2.5 rounded-full bg-secondary-container animate-ping" />}
              <span className="font-label text-label-md text-white uppercase tracking-[0.2em]">
                {saleEnded ? 'Winter Sale Has Ended' : 'Hurry! Winter Sale Ends In'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:gap-4 md:gap-6 max-w-3xl mx-auto">
              {timeUnits.map((unit) => (
                <div
                  key={unit.label}
                  data-testid={unit.testId}
                  className="bg-white/10 backdrop-blur-md border border-white/25 rounded-xl py-4 px-1 sm:py-7 sm:px-4 shadow-xl flex flex-col items-center justify-center"
                >
                  <span className="font-headline text-3xl sm:text-6xl md:text-7xl text-white tabular-nums leading-none font-bold">
                    {unit.value}
                  </span>
                  <span className="font-label text-[10px] sm:text-label-sm text-primary-container mt-2 sm:mt-3 uppercase tracking-widest">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 sm:mt-10 flex flex-col items-center gap-4">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {promoChips.map((chip) => {
                const isActiveChip = promo?.code === chip.code && !promoBlocked;
                return (
                  <button
                    key={chip.code}
                    type="button"
                    data-testid={`sale-promo-btn-${chip.code}`}
                    onClick={() => applyPromo(chip.code)}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded font-body text-label-md transition-colors ${
                      isActiveChip
                        ? 'bg-primary-container text-on-primary-container border border-white/40'
                        : 'bg-secondary-container text-on-secondary-container hover:bg-white'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">{isActiveChip ? 'verified' : 'local_offer'}</span>
                    {isActiveChip ? `Active: ${chip.code} (${chip.percent}% OFF)` : `${chip.code} (${chip.percent}% OFF)`}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full sm:w-auto">
              <a
                href="#sale-products"
                className="inline-flex items-center justify-center gap-2 bg-white text-primary px-6 py-3.5 rounded font-body text-label-lg hover:bg-primary-container transition-colors w-full sm:w-auto"
              >
                Shop Sale Styles
                <span className="material-symbols-outlined text-[20px]">arrow_downward</span>
              </a>
            </div>
            {settings.promoGiftMode !== 'both' && settings.giftEnabled !== false && (
              <p className="font-label text-label-sm text-primary-container/90">
                Note: You can use either Promo Code discount OR Free Gifts on one order — choose your benefit in the bag.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="bg-secondary-container/40 border-y border-secondary/20 px-gutter-md sm:px-gutter-xl py-gutter-md relative z-10">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-gutter-sm text-center sm:text-left">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[24px] text-primary shrink-0">featured_seasonal_and_gifts</span>
            <p className="font-body text-body-md text-on-secondary-container">{texts.saleBonusText}</p>
          </div>
          <Link to="/gifts" className="font-label text-label-md text-primary hover:underline inline-flex items-center gap-1 shrink-0">
            View Gift Offer
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </div>
      </section>

      <section id="sale-products" className="relative z-10 max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-section scroll-mt-24">
        <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-md sm:p-gutter-lg mb-gutter-xl flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-md text-primary uppercase flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]">ac_unit</span>
              SELECTED SALE STYLES · WINTER CLEARANCE
            </span>
            <h2 className="font-headline text-headline-lg text-on-surface mt-1">Sale Footwear Collection</h2>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-1.5">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={
                    activeTab === tab.key
                      ? 'px-gutter-md py-2 rounded bg-primary text-on-primary font-label text-label-md transition-colors'
                      : 'px-gutter-md py-2 rounded bg-surface text-on-surface border border-outline-variant font-label text-label-md hover:border-primary transition-colors'
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort sale items"
              className="rounded border border-outline-variant bg-surface text-on-surface font-label text-label-sm py-2 px-3 focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="discount">Biggest Discount</option>
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {products === null ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-gutter-lg">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-96 rounded border border-outline-variant bg-surface-container-low animate-pulse" />
            ))}
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="text-center py-16 bg-surface-container-lowest border border-outline-variant rounded">
            <p className="font-title text-title-lg text-on-surface">No sale items in this selection right now.</p>
            <p className="font-body text-body-md text-on-surface-variant mt-1">Admin chooses which products appear here from the Admin Panel.</p>
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className="mt-3 font-label text-label-md text-primary hover:underline"
            >
              Show All Winter Deals
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-gutter-lg items-stretch">
            {visibleProducts.map((p) => (
              <ProductCard key={p.sku} product={p} />
            ))}
          </div>
        )}

        <div className="mt-gutter-xl flex flex-wrap justify-center gap-4">
          <Link
            to="/shop"
            className="inline-flex items-center gap-gutter-xs bg-surface-container-lowest px-gutter-lg py-3 rounded border border-outline-variant text-on-surface font-body text-label-lg hover:border-primary transition-colors"
          >
            <span>Browse Full Catalog</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
          <Link
            to="/gifts"
            className="inline-flex items-center gap-gutter-xs bg-secondary-container/50 px-gutter-lg py-3 rounded border border-secondary/30 text-on-secondary-container font-body text-label-lg hover:bg-secondary-container transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">featured_seasonal_and_gifts</span>
            <span>Explore Gifts &amp; E-Gift Cards</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
