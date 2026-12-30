import React from 'react';
import { useStore } from '../../context/StoreContext';
import { formatRs } from '../../utils/format';

export default function PromisesStrip() {
  const { settings } = useStore();
  const cards = [
    { icon: 'local_shipping', title: 'Free Express Delivery', sub: `On all orders over ${formatRs(settings.freeShippingThreshold)}` },
    { icon: 'published_with_changes', title: '60-Day Size Exchange', sub: 'Instant doorstep pickup' },
    settings.giftEnabled !== false
      ? { icon: 'featured_seasonal_and_gifts', title: `Free Gifts on ${settings.freeGiftPairsRequired || 2} Pairs`, sub: 'Socks + Insole + Shiner FREE' }
      : { icon: 'featured_seasonal_and_gifts', title: 'E-Gift Cards Available', sub: 'Instant digital delivery' },
    { icon: 'straighten', title: "Men's • Ladies • Kids", sub: 'US 4-12 & Kids sizes' },
  ];

  return (
    <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-gutter-lg sm:py-gutter-xl">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
        {cards.map((c) => (
          <div key={c.title} className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-md flex items-center gap-gutter-md">
            <span className="material-symbols-outlined text-[28px] text-primary shrink-0">{c.icon}</span>
            <div>
              <p className="font-title text-title-md text-on-surface leading-tight">{c.title}</p>
              <p className="font-body text-body-md text-on-surface-variant">{c.sub}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
