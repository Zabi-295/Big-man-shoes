import React from 'react';
import SectionLink from '../SectionLink';

export const FALLBACK_CATEGORIES = [
  { label: 'Formal Oxfords', href: '/shop?cat=dress&sub=oxford', img: '/images/mayfair-1.jpg', variant: 'default' },
  { label: 'Loafers & Moccs', href: '/shop?cat=dress&sub=loafer', img: '/images/loafer-1.jpg', variant: 'default' },
  { label: 'Athletic Runners', href: '/shop?cat=athletic&sub=runner', img: '/images/category-runner.jpg', variant: 'default' },
  { label: 'Court Sneakers', href: '/shop?cat=athletic&sub=court', img: '/images/court-4.jpg', variant: 'default' },
  { label: 'Winter Sale -30%', href: '/sale', img: '/images/aero-2.jpg', variant: 'sale' },
  { label: 'Gift Bundles', href: '/gifts', img: '/images/gift-box.jpg', variant: 'gift' },
];

export default function CategoryStrip({ categories }) {
  const tiles = categories && categories.length ? categories : FALLBACK_CATEGORIES;

  const cardClasses = (variant) => {
    if (variant === 'sale') {
      return 'group bg-primary-container/50 border border-primary/30 rounded p-gutter-md flex flex-col items-center text-center gap-gutter-sm hover:border-primary transition-colors';
    }
    if (variant === 'gift') {
      return 'group bg-secondary-container/50 border border-outline-variant rounded p-gutter-md flex flex-col items-center text-center gap-gutter-sm hover:border-primary transition-colors';
    }
    return 'group bg-surface-container-lowest border border-outline-variant rounded p-gutter-md flex flex-col items-center text-center gap-gutter-sm hover:border-primary transition-colors';
  };

  return (
    <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-gutter-lg sm:py-gutter-xl">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-md">
        {tiles.map((c) => (
          <SectionLink key={c.label} href={c.href} className={cardClasses(c.variant)}>
            <img src={c.img} alt={c.label} className="w-full aspect-[4/3] object-cover rounded-sm bg-surface-container-low" />
            <span className={`font-body text-label-lg ${c.variant === 'sale' ? 'text-primary' : 'text-on-surface group-hover:text-primary'}`}>
              {c.label}
            </span>
          </SectionLink>
        ))}
      </div>
    </section>
  );
}
