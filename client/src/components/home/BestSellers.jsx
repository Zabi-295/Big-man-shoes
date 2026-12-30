import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { formatRs } from '../../utils/format';

export default function BestSellers({ items, title, subtitle }) {
  const list = items || [];
  const [activeIdx, setActiveIdx] = useState(0);
  const { addItem } = useCart();

  useEffect(() => {
    if (activeIdx >= list.length) setActiveIdx(0);
  }, [list.length, activeIdx]);

  const s = list[activeIdx];

  const handleAdd = () => {
    if (!s) return;
    addItem(
      { sku: s.sku, name: s.name, price: s.price, image: s.img, sizes: s.sizes },
      s.sizes?.[0] || '',
      '',
      1
    );
  };

  return (
    <section id="best-sellers" className="bg-surface-container-lowest border-y border-outline-variant py-section px-gutter-md sm:px-gutter-xl">
      <div className="max-w-7xl mx-auto">
        <div className="relative flex flex-col items-center text-center py-gutter-md">
          <div className="flex flex-col items-center leading-none mb-4">
            <h2 className="font-headline text-display-md-mobile sm:text-display-md text-on-surface tracking-wide uppercase">{title || 'Best Sellers'}</h2>
            {subtitle && <p className="font-body text-body-md text-on-surface-variant mt-2">{subtitle}</p>}
          </div>

          <div className="relative z-10 w-full max-w-lg flex flex-col items-center">
            <div className="relative w-full aspect-[4/3] bg-surface-container-low rounded overflow-hidden flex items-center justify-center">
              {s ? (
                <Link to={`/product/${s.sku}`} className="w-full h-full block">
                  <img
                    key={s.sku}
                    src={s.img}
                    alt={s.name}
                    className="w-full h-full object-cover rounded animate-fade-up hover:scale-[1.05] hover:-rotate-1 transition-transform duration-500"
                  />
                </Link>
              ) : (
                <div className="w-full h-full animate-pulse bg-surface-container" />
              )}
              <button
                type="button"
                onClick={handleAdd}
                disabled={!s}
                className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-md py-2 rounded font-label text-label-md hover:bg-secondary transition-colors disabled:opacity-50 whitespace-nowrap shadow-sm"
              >
                <span className="material-symbols-outlined text-[16px]">add_shopping_cart</span>
                <span>Add to Bag</span>
              </button>
            </div>
          </div>

          {s && (
            <div className="mt-gutter-md flex flex-col sm:flex-row items-center justify-between gap-gutter-lg w-full max-w-xl border-t border-outline-variant pt-gutter-md">
              <div className="text-left">
                <Link to={`/product/${s.sku}`} className="font-title text-title-lg text-on-surface hover:text-primary">
                  {s.name}
                </Link>
                <p className="font-body text-body-md text-on-surface-variant">{s.sub}</p>
              </div>
              <div className="text-right">
                <span className="block font-label text-label-sm text-on-surface-variant">LAUNCH PRICE</span>
                <span className="font-label text-headline-md text-primary tabular-nums">{formatRs(s.price)}</span>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-md mt-gutter-lg">
          {list.map((item, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={item.sku}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`group text-left bg-surface-container-lowest border ${
                  isActive ? 'border-primary ring-1 ring-primary' : 'border-outline-variant hover:border-primary'
                } rounded p-gutter-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md`}
              >
                <div className="aspect-[4/3] bg-surface-container-low rounded-sm overflow-hidden mb-2">
                  <img
                    src={item.img}
                    alt={item.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <p className="font-title text-body-md text-on-surface truncate">{item.name}</p>
                <span className="font-label text-label-sm text-primary tabular-nums">{formatRs(item.price)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
