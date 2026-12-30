import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { formatRs } from '../utils/format';
import ProductCard from '../components/ProductCard';
import SizeGuideModal from '../components/SizeGuideModal';

export default function ProductDetailPage() {
  const { sku } = useParams();
  const { addItem, notify } = useCart();
  const { settings } = useStore();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [size, setSize] = useState('US 11');
  const [qty, setQty] = useState(1);
  const [inStock, setInStock] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    api
      .get(`/products/${sku}`)
      .then((res) => {
        if (!active) return;
        const p = res.data.product;
        setProduct(p);
        setSize(p.sizes?.includes('US 11') ? 'US 11' : p.sizes?.[0] || 'US 11');
        setInStock(!!p.stock);
      })
      .catch((err) => {
        if (active) setError(apiErrorMessage(err, 'Product not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
  }, [sku]);

  useEffect(() => {
    if (product?.name) document.title = `${product.name} — Big Man Shoes`;
    return () => {
      document.title = 'Big Man Shoes — Stride With Pride';
    };
  }, [product]);

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-gutter-xl py-12 text-center">
        <div className="inline-block animate-pulse w-20 h-20 rounded bg-surface-container"/>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="max-w-7xl mx-auto px-gutter-xl py-12 text-center">
        <span className="material-symbols-outlined text-[56px] text-outline">inventory_2</span>
        <h1 className="font-headline text-headline-lg text-on-surface mt-3">Product Not Found</h1>
        <p className="font-body text-body-lg text-on-surface-variant mt-2">{error || 'This style may no longer be available.'}</p>
        <Link to="/shop" className="inline-block mt-4 bg-primary text-on-primary px-gutter-lg py-2.5 rounded font-body text-label-lg hover:bg-secondary">
          Browse All Footwear
        </Link>
      </main>
    );
  }

  const compare = Number(product.comparePrice || 0);
  const discountPercent = compare > product.price ? Math.round(((compare - product.price) / compare) * 100) : 0;

  const handleAdd = () => {
    if (!inStock) return;
    addItem(product, size, '', qty);
  };

  const handleBuyNow = () => {
    if (!inStock) return;
    addItem(product, size, '', qty, false);
    navigate('/checkout');
  };

  return (
    <main className="max-w-7xl mx-auto px-gutter-xl py-8">
      <nav className="font-label text-label-sm text-on-surface-variant flex flex-wrap items-center gap-2 mb-4">
        <Link to="/" className="hover:text-primary">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-primary">Shop</Link>
        <span>/</span>
        <Link to={`/shop?cat=${product.cat}`} className="hover:text-primary">
          {product.cat === 'dress' ? 'Formal & Dress' : 'Casual & Athletic'}
        </Link>
        <span>/</span>
        <span className="text-on-surface">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/3] bg-surface-container-low border border-outline-variant rounded overflow-hidden">
            <img src={product.images?.[0] || '/images/hero-studio-shoe.png'} alt={product.name} className="w-full h-full object-cover" />
            {product.badge && (
              <span className="absolute top-4 left-4 bg-primary-container text-on-primary-container px-3 py-1 rounded font-label text-label-sm shadow-sm">
                {product.badge}
              </span>
            )}
            <span className="absolute bottom-3 right-3 bg-surface-container-lowest/90 px-2.5 py-1 rounded font-label text-[11px] text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">zoom_in</span> Click to enlarge
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col gap-4">
          <span className="font-label text-label-md text-primary uppercase">{product.sub}</span>

          <h1 className="font-headline text-display-md-mobile md:text-display-md text-on-surface leading-tight">{product.name}</h1>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-label text-headline-lg md:text-display-md text-primary tabular-nums">{formatRs(product.price)}</span>
            {compare > product.price && (
              <span className="font-label text-headline-sm text-outline line-through tabular-nums">{formatRs(compare)}</span>
            )}
            {discountPercent > 0 && (
              <span className="bg-secondary-container text-on-secondary-container px-2.5 py-1 rounded font-label text-label-md">
                SAVE {discountPercent}%
              </span>
            )}
          </div>

          <p className="font-body text-body-lg text-on-surface-variant text-pretty mt-2">{product.description}</p>

          <div className="flex items-center gap-2 font-label text-label-sm mt-2">
            <span className={`w-2.5 h-2.5 rounded-full ${inStock ? 'bg-success' : 'bg-error'}`} />
            {inStock ? (
              <span className={product.stock <= 8 ? 'text-warning' : 'text-success'}>
                {product.stock <= 8 ? `Only ${product.stock} left` : `In stock`}
              </span>
            ) : (
              <span className="text-error">Out of stock</span>
            )}
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <p className="font-label text-label-md text-on-surface">SELECT SIZE</p>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
              >
                <span className="material-symbols-outlined text-[15px]">straighten</span>
                Size Guide
              </button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              {(product.sizes || ['US 11']).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSize(sz)}
                  className={`py-1.5 rounded border font-label text-label-sm transition-colors ${
                    size === sz ? 'bg-primary text-on-primary border-primary' : 'bg-surface-container-lowest border-outline-variant text-on-surface hover:border-primary'}
                  }`}
                >
                  {sz.replace('US ', '')}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <div className="inline-flex items-center border border-outline-variant rounded bg-surface-container-lowest">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-10 h-10 flex items-center justify-center hover:bg-surface-container-low"
                aria-label="Decrease quantity"
              >
                <span className="material-symbols-outlined text-[16px]">remove</span>
              </button>
              <span className="w-8 text-center font-label text-title-md tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(20, q + 1))}
                className="w-10 h-10 flex items-center justify-center hover:bg-surface-container-low"
                aria-label="Increase quantity"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={!inStock}
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-4 py-2.5 rounded font-body text-label-lg hover:bg-secondary transition-colors disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[18px]">shopping_bag</span>
              Add to Bag
            </button>

            <button
              type="button"
              onClick={handleBuyNow}
              disabled={!inStock}
              className="flex-1 min-w-[140px] bg-on-surface text-surface-container-lowest px-4 py-2.5 rounded font-body text-label-lg hover:bg-primary transition-colors disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[18px]">payments</span>
              Buy Now
            </button>
          </div>
        </div>
      </div>

      {sizeGuideOpen && (
        <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} audience={product?.audience} />
      )}
    </main>
  );
}