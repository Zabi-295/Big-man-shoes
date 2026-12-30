import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../Header';
import { useCart } from '../../context/CartContext';

export const FALLBACK_HERO = [
  {
    sku: 'aero-runner',
    eyebrow: 'LAUNCH EDITION · -30% OFF',
    titleLead: 'AERO FURY',
    titleAccent: '',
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
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl pt-gutter-md pb-gutter-lg relative z-10">
        <Header variant="hero" />

        <div className="relative py-gutter-lg sm:py-gutter-xl md:py-12">
          <div className="select-none pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <span className="hero-outline-text font-headline text-[120px] md:text-[185px] tracking-widest uppercase whitespace-nowrap leading-none">
              BIG MAN
            </span>
          </div>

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

            <div className="lg:col-span-7 flex items-center justify-center mt-0">
              <div className="relative w-full max-w-[280px] sm:max-w-md lg:max-w-xl aspect-[4/3] sm:aspect-[16/10] flex items-center justify-center">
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
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
