import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatRs } from '../utils/format';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  if (!product) return null;

  const sizes = product.sizes?.length
    ? (product.cardSizes?.length ? product.cardSizes : product.sizes).slice(0, 4)
    : product.cardSizes?.length
      ? product.cardSizes.slice(0, 4)
      : ['US 10', 'US 11', 'US 12', 'US 13'];
  const img = product.img || product.images?.[0] || '';
  const compare = Number(product.compare ?? product.comparePrice ?? 0);
  const ratingLabel = product.ratingLabel || `${Number(product.rating || 5).toFixed(1)}${product.reviewCount ? ` (${product.reviewCount})` : ''}`;
  const inStock = product.stock === undefined || product.stock > 0;
  const detailUrl = `/product/${product.sku}`;

  return (
    <article className="shoe-card-hover bg-surface-container-lowest border border-outline-variant rounded p-gutter-md flex flex-col justify-between gap-gutter-sm hover:border-primary">
      <div>
        <div className="flex items-center justify-between gap-gutter-xs mb-2">
          <span className="bg-primary-container text-on-primary-container px-2 py-0.5 rounded font-label text-label-sm">
            {inStock ? product.badge || 'IN STOCK' : 'OUT OF STOCK'}
          </span>
          <span className="font-label text-label-sm text-secondary tabular-nums">★ {ratingLabel}</span>
        </div>
        <Link to={detailUrl} className="group block aspect-[4/3] bg-surface-container-low rounded-sm overflow-hidden mb-3">
          <img
            src={img}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        <div className="flex items-baseline justify-between gap-gutter-xs">
          <Link to={detailUrl} className="font-title text-title-md text-on-surface hover:text-primary">
            {product.name}
          </Link>
        </div>
        <p className="font-body text-body-md text-on-surface-variant">{product.sub}</p>
        <div className="flex items-center gap-gutter-xs mt-1">
          <span className="font-label text-title-md text-primary tabular-nums">{formatRs(product.price)}</span>
          {compare > Number(product.price) && (
            <span className="font-label text-label-sm text-outline line-through tabular-nums">{formatRs(compare)}</span>
          )}
        </div>
      </div>
      <div className="pt-gutter-sm border-t border-outline-variant flex flex-wrap gap-1.5">
        {inStock ? (
          sizes.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => addItem(product, sz, '')}
              className="px-2 py-1 rounded bg-surface-container-low border border-outline-variant font-label text-label-sm text-on-surface hover:bg-primary hover:text-on-primary hover:border-primary transition-colors"
            >
              + {sz}
            </button>
          ))
        ) : (
          <Link to={detailUrl} className="font-label text-label-sm text-on-surface-variant hover:text-primary">
            View product details →
          </Link>
        )}
      </div>
    </article>
  );
}
