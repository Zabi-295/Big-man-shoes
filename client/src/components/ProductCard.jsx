import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatRs } from '../utils/format';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  if (!product) return null;

  const img = product.img || product.images?.[0] || '';
  const compare = Number(product.compare ?? product.comparePrice ?? 0);
  const inStock = product.stock === undefined || product.stock > 0;
  const detailUrl = `/product/${product.sku}`;
  const sizes = product.sizes?.length ? product.sizes : ['US 10', 'US 11', 'US 12', 'US 13'];

  const [qty, setQty] = useState(1);

  return (
    <article className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-md flex flex-col gap-2 hover:border-primary transition-colors cursor-pointer">
      <div className="aspect-[4/3] bg-surface-container-low rounded-sm overflow-hidden">
        <img
          src={img}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
        />
      </div>
      <div className="flex flex-col items-center gap-1">
        <Link to={detailUrl} className="font-title text-title-md text-on-surface hover:text-primary line-clamp-1">
          {product.name}
        </Link>
        {compare > 0 && (
          <span className="font-label text-label-sm text-outline line-through tabular-nums">{formatRs(compare)}</span>
        )}
        <span className="font-label text-title-md text-primary tabular-nums">{formatRs(product.price)}</span>
      </div>
      {inStock ? (
        <div className="flex flex-wrap items-center gap-2 mt-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="w-8 h-6 flex items-center justify-center rounded border border-outline-variant text-label-sm hover:border-primary"
            >
              -
            </button>
            <span className="w-6 text-center font-label text-title-md tabular-nums">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(99, q + 1))}
              className="w-8 h-6 flex items-center justify-center rounded border border-outline-variant text-label-sm hover:border-primary"
            >
              +
            </button>
          </div>
          <select
            onChange={(e) => addItem(product, sizes[Number(e.target.value)].replace('US ', '') || 'US 11')}
            className="bg-surface-container-lowest border border-outline-variant rounded text-label-sm px-2 py-1"
          >
            {sizes.map((sz, idx) => (
              <option key={idx} value={idx}>
                {sz.replace('US ', '')}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <Link to={detailUrl} className="font-label text-label-sm text-on-surface-variant">
          Out of stock
        </Link>
      )}
    </article>
  );
}
