import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../ProductCard';

export const FALLBACK_SALE_PRODUCTS = [
  {
    sku: 'mayfair-oxford',
    name: 'Mayfair Cap-Toe Oxford',
    cat: 'dress',
    sub: 'Formal Calfskin',
    price: 18000,
    compare: 24000,
    badge: '-25% SALE',
    ratingLabel: '4.9 (142)',
    img: '/images/mayfair-1.jpg',
    sizes: ['US 10', 'US 11', 'US 12', 'US 14'],
    stock: 42,
  },
  {
    sku: 'kensington-loafer',
    name: 'Kensington Penny Loafer',
    cat: 'dress',
    sub: 'Dress Suede • Espresso',
    price: 14000,
    compare: 17500,
    badge: '-20% SALE',
    ratingLabel: '4.9 (118)',
    img: '/images/loafer-1.jpg',
    sizes: ['US 10', 'US 11.5', 'US 12', 'US 13'],
    stock: 35,
  },
  {
    sku: 'aero-runner',
    name: 'Stride Aero Runner',
    cat: 'athletic',
    sub: 'Everyday Athletic • Knit',
    price: 10500,
    compare: 15000,
    badge: '-30% FLASH',
    ratingLabel: '4.9 (184)',
    img: '/images/aero-2.jpg',
    sizes: ['US 10', 'US 11', 'US 12', 'US 13'],
    stock: 60,
  },
  {
    sku: 'savile-derby',
    name: 'Savile Wingtip Derby',
    cat: 'dress',
    sub: 'Formal Brogue • Chestnut',
    price: 19500,
    compare: 24500,
    badge: 'GIFT ELIGIBLE',
    ratingLabel: '4.8 (89)',
    img: '/images/brogue-1.jpg',
    sizes: ['US 9', 'US 11', 'US 12', 'US 14'],
    stock: 28,
  },
];

const TABS = [
  { key: 'all', label: 'All Offers' },
  { key: 'dress', label: 'Formal Sale' },
  { key: 'athletic', label: 'Casual & Athletic' },
];

export default function FlashSaleGrid({ products }) {
  const list = products && products.length ? products : FALLBACK_SALE_PRODUCTS;
  const [saleCat, setSaleCat] = useState('all');
  const [secs, setSecs] = useState(4 * 3600 + 22 * 60 + 18);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecs((prev) => (prev > 0 ? prev - 1 : 15738));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const h = String(Math.floor(secs / 3600)).padStart(2, '0');
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  const filtered = list.filter((p) => saleCat === 'all' || p.cat === saleCat);

  return (
    <section id="flash-sale" className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-section">
      <div className="bg-surface-container-low border border-outline-variant rounded p-gutter-lg mb-gutter-xl flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-md">
          <div>
            <span className="font-label text-label-md text-primary uppercase">LIMITED-TIME OFFERS</span>
            <h2 className="font-headline text-headline-lg text-on-surface">Flash Sale &amp; Our Collection</h2>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded px-gutter-md py-2 flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[18px] text-primary">timer</span>
            <span className="font-label text-label-md text-on-surface tabular-nums">{`${h}h : ${m}m : ${s}s`}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSaleCat(tab.key)}
              className={
                saleCat === tab.key
                  ? 'px-gutter-md py-2 rounded bg-primary text-on-primary font-label text-label-md'
                  : 'px-gutter-md py-2 rounded bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-md hover:border-primary'
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
        {filtered.map((p) => (
          <ProductCard key={p.sku} product={p} />
        ))}
      </div>

      <div className="mt-gutter-xl flex justify-center">
        <Link
          to="/shop"
          className="inline-flex items-center gap-gutter-xs bg-surface-container-lowest px-gutter-lg py-2.5 rounded border border-outline-variant text-on-surface font-body text-label-lg hover:border-primary transition-colors"
        >
          <span>View Full Catalog (10+ Styles)</span>
          <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
        </Link>
      </div>
    </section>
  );
}
