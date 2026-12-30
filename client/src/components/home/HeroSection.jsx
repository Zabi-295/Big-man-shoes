import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../Header';
import { useCart } from '../../context/CartContext';

export const FALLBACK_HERO = [
  {
    sku: 'aero-runner',
    eyebrow: 'LAUNCH EDITION · -30% OFF',
    titleLead: 'STRIDE',
    titleAccent: 'AERO FURY',
    desc: 'Dual-density cushioning in the heel and supportive comfort under the forefoot-built for all-day pride.',
    price: 10500,
    compare: 15000,
    img: '/images/hero-studio-shoe.png',
    thumbLabel: 'AERO FURY',
  },
  {
    sku: 'mayfair-oxford',
    eyebrow: 'EXECUTIVE FORMAL · -25% OFF',
    titleLead: 'MAYFAIR',
    titleAccent: 'CAP-TOE OXFORD',
    desc: 'Full-grain Italian calfskin with Goodyear welt durability and complimentary cedar care gift box.',
    price: 18000,
    compare: 24000,
    img: '/images/mayfair-1.jpg',
    thumbLabel: 'MAYFAIR OXFORD',
  },
  {
    sku: 'metro-court',
    eyebrow: 'BESTSELLER • WIuE FIT',
    titleLead: 'METRO',
    titleAccent: 'COURT LOW',
    desc: 'Crisp everyday court leather with zero-break-in memory foam collar and extended US sizing.',
    price: 13500,
    compare: 0,
    img: '/images/court-1.jpg',
    thumbLabel: 'METRO COURT',
  },
  {
    sku: 'trail-stride',
    eyebrow: 'ALL-TERRAIN GRIP · -15% OFF',
    titleLead: 'RIDGE',
    titleAccent: 'TRAIL TRAINER',
    desc: 'High-traction Vibram-style lugs and reinforced heel counter engineered for wet city streets and trails.',
    price: 12750,
    compare: 15000,
    img: '/images/trail-hero.jpg',
    thumbLabel: 'RIDGE TRAIL',
  },
];

export default function HeroSection({ slides }) {
  const items = slides && slides.length ? slides : FALLBACK_HERO;
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);
  const { addItem } = useCart();

  useEffect(() => {
    if (activeIdx >= items.length) setActiveIdx(0);
  }, [items.length, activeIdx]);

  const prev = useCallback(() => {
    setActiveIdx((i) => (i - 1 + items.length) % items.length);
  }, [items.length]);

  const next = useCallback(() => {
    setActiveIdx((i) => (i + 1) % items.length);
  }, [items.length]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [prev, next]);

  useEffect(() => {
    if (paused || items.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIdx((i) => (i + 1) % items.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [paused, items.length, activeIdx]);

  const s = items[activeIdx] || items[0];

  const handleShopNow = () => {
    addItem(
      {
        sku: s.sku,
        name: s.name || `${s.titleLead} ${s.titleAccent}`.trim(),
        price: s.price,
        image: s.img,
        sizes: s.sizes || [],
      },
      s.sizes?.[0] || 'US 11',
      ''
    );
  };

  return (
    <section
      className="relative bg-surface-container-lowest border-b border-outline-variant overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; setPaused(true); }}
      onTouchEnd={(e) => {
        const start = touchStartX.current;
        if (start != null) {
          const dx = e.changedTouches[0].clientX - start;
          if (dx > 40) prev();
          if (dx < -40) next();
        }
        touchStartX.current = null;
        setPaused(false);
      }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute right-[10%] top-[44%] -translate-y-1/2 w-[540px] h-[440px] rounded-full bg-primary-container/70 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute right-[20%] top-[52%] -translate-y-1/2 w-[320px] h-[320px] rounded-full bg-secondary-container/60 blur-3xl" />

      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl pt-gutter-md pb-gutter-lg relative z-10">
        <Header variant="hero" />

        <div className="relative py-gutter-lg sm:py-gutter-xl md:py-12">
          <div aria-hidden="true" className="select-none pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <span className="hero-outline-text font-headline text-[120px] md:text-[185px] tracking-widest uppercase whitespace-nowrap leading-none">
              BIG MAN
            </span>
          </div>

          <button
            type="button"
            onClick={prev}
            aria-label="Previous featured shoe"
            className="hidden lg:flex absolute left-0 top-1/2 -translate-y-1/2 z-20 p-2 text-on-surface-variant hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[36px]">chevron_left</span>
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next featured shoe"
            className="hidden lg:flex absolute right-0 top-1/2 -translate-y-1/2 z-20 p-2 text-on-surface-variant hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[36px]">chevron_right</span>
          </button>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-gutter-md sm:gap-gutter-lg items-center lg:px-12">
            <div key={`text-${s.sku}`} className="lg:col-span-5 flex flex-col gap-gutter-md animate-fade-up">
              <span className="font-label text-label-md text-primary uppercase flex items-center gap-2 flex-wrap">
                <span>{s.eyebrow}</span>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-secondary" />
              </span>
              <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-on-surface uppercase leading-none text-balance">
                {s.titleLead} <span className="text-secondary">{s.titleAccent}</span>
              </h1>
              <p className="font-body text-body-lg text-on-surface-variant text-pretty max-w-sm">{s.desc}</p>
              <div className="flex flex-wrap items-center gap-gutter-md pt-2">
                <button
                  type="button"
                  onClick={handleShopNow}
                  className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-lg py-2.5 rounded font-body text-label-lg hover:bg-secondary transition-colors"
                >
                  <span>Shop Now</span>
                </button>
                <Link
                  to="/shop"
                  className="inline-flex items-center justify-center gap-gutter-xs bg-surface-container-lowest px-gutter-lg py-2.5 rounded border border-outline-variant text-on-surface font-body text-label-lg hover:border-primary transition-colors"
                >
                  <span>Full Catalog</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 flex items-center justify-center mt-gutter-sm lg:mt-0" data-testid="hero-shoe-showcase">
              <div className="relative w-full max-w-[280px] sm:max-w-md lg:max-w-xl aspect-[4/3] sm:aspect-[16/10] flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-[10%] bottom-3 sm:bottom-6 h-10 sm:h-14 rounded-full bg-on-surface/10 blur-xl animate-shadow-pulse"
                />

                <Link
                  key={`shoe-${s.sku}`}
                  to={`/product/${s.sku}`}
                  data-testid="hero-shoe-animated"
                  className="relative z-10 w-full h-full flex items-center justify-center"
                  aria-label={`View ${s.titleLead} ${s.titleAccent}`}
                >
                  <div className="w-full h-full flex items-center justify-center animate-shoe-enter">
                    <div className="w-full h-full flex items-center justify-center animate-shoe-float">
                      <img
                        src={s.img}
                        alt={`${s.titleLead} ${s.titleAccent}`}
                        className="w-full h-full object-contain drop-shadow-2xl transition-transform duration-surface-enter hover:scale-[1.04]"
                      />
                    </div>
                  </div>
                </Link>

                <Link
                  to="/sale"
                  className="absolute -top-2 right-0 sm:top-2 sm:right-2 z-20 bg-surface-container-lowest/95 backdrop-blur border border-outline-variant shadow-md rounded-full px-3 py-1.5 flex items-center gap-1.5 font-label text-[11px] sm:text-label-sm text-primary hover:border-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-[14px] text-secondary">ac_unit</span>
                  Winter Sale
                </Link>

                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous hero shoe mobile"
                  className="lg:hidden absolute left-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-surface-container-lowest/90 border border-outline-variant flex items-center justify-center text-primary shadow"
                >
                  <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next hero shoe mobile"
                  className="lg:hidden absolute right-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-surface-container-lowest/90 border border-outline-variant flex items-center justify-center text-primary shadow"
                >
                  <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg pt-gutter-sm max-w-5xl mx-auto">
          {items.map((item, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={item.sku}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`group flex flex-col items-center gap-1.5 p-gutter-xs transition-all duration-200 hover:-translate-y-1 ${
                  isActive ? 'opacity-100' : 'opacity-75 hover:opacity-100'
                }`}
              >
                <img
                  src={item.img}
                  alt={item.thumbLabel}
                  className={`h-16 w-full object-contain transition-transform duration-300 ${
                    isActive ? 'scale-110' : 'group-hover:scale-105'
                  }`}
                />
                <span className={`font-label text-label-sm ${isActive ? 'text-primary' : 'text-on-surface-variant'}`}>
                  {item.thumbLabel}
                </span>
                <span className={`h-0.5 w-14 rounded-full ${isActive ? 'bg-primary' : 'bg-transparent'}`} />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
