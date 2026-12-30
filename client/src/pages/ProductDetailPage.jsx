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
  const [selectedImg, setSelectedImg] = useState(0);
  const [size, setSize] = useState('US 11');
  const [qty, setQty] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [tab, setTab] = useState('features');
  const [reviewForm, setReviewForm] = useState({ name: '', rating: 5, comment: '' });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setSelectedImg(0);
    setQty(1);
    setTab('features');

    api
      .get(`/products/${sku}`)
      .then((res) => {
        if (!active) return;
        const p = res.data.product;
        setProduct(p);
        setRelated(res.data.related || []);
        setSize(p.sizes?.includes('US 11') ? 'US 11' : p.sizes?.[0] || 'US 11');
      })
      .catch((err) => {
        if (active) setError(apiErrorMessage(err, 'Product not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sku]);

  useEffect(() => {
    if (product?.name) document.title = `${product.name} — Big Man Shoes`;
    return () => {
      document.title = 'Big Man Shoes — Stride With Pride';
    };
  }, [product]);

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-gutter-xl py-section w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl animate-pulse">
          <div className="lg:col-span-6 aspect-[4/3] bg-surface-container rounded" />
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="h-10 bg-surface-container rounded w-4/5" />
            <div className="h-6 bg-surface-container rounded w-1/3" />
            <div className="h-24 bg-surface-container rounded" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="max-w-7xl mx-auto px-gutter-xl py-section text-center">
        <span className="material-symbols-outlined text-[56px] text-outline">inventory_2</span>
        <h1 className="font-headline text-headline-lg text-on-surface mt-3">Product Not Found</h1>
        <p className="font-body text-body-lg text-on-surface-variant mt-2">{error || 'This style may no longer be available.'}</p>
        <Link to="/shop" className="inline-block mt-gutter-lg bg-primary text-on-primary px-gutter-lg py-2.5 rounded font-body text-label-lg hover:bg-secondary">
          Browse All Footwear
        </Link>
      </main>
    );
  }

  const images = product.images?.length ? product.images : ['/images/hero-studio-shoe.png'];
  const mainImg = images[selectedImg] || images[0];
  const compare = Number(product.comparePrice || 0);
  const discountPercent = compare > product.price ? Math.round(((compare - product.price) / compare) * 100) : 0;
  const inStock = product.stock > 0;

  const handleAdd = () => {
    if (!inStock) return;
    addItem(product, size, '', qty);
  };

  const handleBuyNow = () => {
    if (!inStock) return;
    addItem(product, size, '', qty, false);
    navigate('/checkout');
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setReviewSubmitting(true);
    setReviewError('');
    try {
      const res = await api.post(`/products/${product.sku}/reviews`, reviewForm);
      setProduct(res.data.product);
      setReviewForm({ name: '', rating: 5, comment: '' });
      notify('Thank you for your review!');
    } catch (err) {
      setReviewError(apiErrorMessage(err));
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-gutter-xl py-gutter-xl w-full">
      <nav className="font-label text-label-sm text-on-surface-variant flex flex-wrap items-center gap-2 mb-gutter-lg">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-6 flex flex-col gap-gutter-sm">
          <div
            className="relative aspect-[4/3] bg-surface-container-low border border-outline-variant rounded overflow-hidden cursor-zoom-in"
            onClick={() => setLightbox(true)}
          >
            <img src={mainImg} alt={product.name} className="w-full h-full object-cover" />
            {product.badge && (
              <span className="absolute top-4 left-4 bg-primary-container text-on-primary-container px-3 py-1 rounded font-label text-label-sm shadow-sm">
                {product.badge}
              </span>
            )}
            <span className="absolute bottom-3 right-3 bg-surface-container-lowest/90 px-2.5 py-1 rounded font-label text-[11px] text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">zoom_in</span> Click to enlarge
            </span>
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-gutter-sm">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImg(idx)}
                  className={`aspect-[4/3] rounded-sm overflow-hidden border bg-surface-container-low ${
                    idx === selectedImg ? 'border-primary ring-1 ring-primary' : 'border-outline-variant hover:border-primary'
                  }`}
                >
                  <img src={img} alt={`${product.name} view ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-primary uppercase">{product.sub}</span>
            <a href="#reviews-section" onClick={() => setTab('reviews')} className="font-label text-label-sm text-secondary hover:underline">
              ★ {Number(product.rating || 0).toFixed(1)} ({product.reviewCount || 0} ratings)
            </a>
          </div>

          <h1 className="font-headline text-display-md-mobile md:text-display-md text-on-surface leading-tight">{product.name}</h1>

          <div className="flex flex-wrap items-center gap-gutter-sm">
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

          <p className="font-body text-body-lg text-on-surface-variant text-pretty">{product.description}</p>

          <div className="flex items-center gap-2 font-label text-label-sm">
            <span className={`w-2.5 h-2.5 rounded-full ${inStock ? 'bg-success' : 'bg-error'}`} />
            {inStock ? (
              <span className={product.stock <= 8 ? 'text-warning' : 'text-success'}>
                {product.stock <= 8 ? `Low stock — only ${product.stock} pairs left` : `In stock (${product.stock} pairs available)`}
              </span>
            ) : (
              <span className="text-error">Out of stock</span>
            )}
          </div>


          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="font-label text-label-md text-on-surface">SELECT SIZE</p>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
              >
                <span className="material-symbols-outlined text-[15px]">straighten</span>
                Size Guide (US / UK / EU)
              </button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {(product.sizes || ['US 11']).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSize(sz)}
                  className={`py-2.5 rounded border font-label text-label-sm transition-colors ${
                    size === sz
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container-lowest border-outline-variant text-on-surface hover:border-primary'
                  }`}
                >
                  {sz.replace('US ', '')}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm pt-2">
            <div className="inline-flex items-center border border-outline-variant rounded bg-surface-container-lowest">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-11 h-11 flex items-center justify-center hover:bg-surface-container-low"
                aria-label="Decrease quantity"
              >
                <span className="material-symbols-outlined text-[18px]">remove</span>
              </button>
              <span className="w-10 text-center font-label text-title-md tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(20, q + 1))}
                className="w-11 h-11 flex items-center justify-center hover:bg-surface-container-low"
                aria-label="Increase quantity"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={!inStock}
              className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-lg py-3 rounded font-body text-label-lg hover:bg-secondary transition-colors disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[20px]">shopping_bag</span>
              Add to Bag
            </button>

            <button
              type="button"
              onClick={handleBuyNow}
              disabled={!inStock}
              className="flex-1 min-w-[160px] bg-on-surface text-surface-container-lowest px-gutter-lg py-3 rounded font-body text-label-lg hover:bg-primary transition-colors disabled:opacity-40"
            >
              Buy Now
            </button>
          </div>

          <div className="bg-surface-container-low border border-outline-variant rounded p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm mt-1">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-primary">local_shipping</span>
              <span className="font-body text-body-md text-on-surface">Free delivery over {formatRs(settings.freeShippingThreshold)}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-primary">published_with_changes</span>
              <span className="font-body text-body-md text-on-surface">60-day size exchange</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-primary">payments</span>
              <span className="font-body text-body-md text-on-surface">COD / JazzCash / EasyPaisa</span>
            </div>
          </div>

          <div className="border border-outline-variant rounded overflow-hidden mt-2">
            <div className="flex border-b border-outline-variant bg-surface-container-low overflow-x-auto no-scrollbar">
              {[
                { key: 'features', label: 'Features' },
                { key: 'specs', label: 'Technical Specs' },
                { key: 'reviews', label: `Reviews` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`px-gutter-md py-3 font-label text-label-md whitespace-nowrap border-b-2 transition-colors ${
                    tab === t.key
                      ? 'border-primary text-primary bg-surface-container-lowest'
                      : 'border-transparent text-on-surface-variant hover:text-primary'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-gutter-lg bg-surface-container-lowest">
              {tab === 'features' && (
                <div className="flex flex-col gap-gutter-md">
                  <p className="font-body text-body-md text-on-surface-variant">{product.description}</p>
                  {product.features?.length > 0 && (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {product.features.map((f) => (
                        <li key={f} className="flex items-start gap-2 font-body text-body-md text-on-surface">
                          <span className="material-symbols-outlined text-[18px] text-primary mt-0.5">check_circle</span>
                          {f}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {tab === 'specs' && (
                <div className="divide-y divide-outline-variant">
                  {(product.specs || []).map((s) => (
                    <div key={s.label} className="py-2.5 flex items-start justify-between gap-gutter-md">
                      <span className="font-label text-label-md text-on-surface-variant">{s.label}</span>
                      <span className="font-body text-body-md text-on-surface text-right">{s.value}</span>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'reviews' && (
                <div id="reviews-section" className="flex flex-col gap-gutter-lg">
                  <div className="flex items-center gap-gutter-md">
                    <span className="font-headline text-display-md text-primary">{Number(product.rating || 0).toFixed(1)}</span>
                    <div>
                      <p className="font-label text-label-md text-secondary">★★★★★</p>
                      <p className="font-body text-body-md text-on-surface-variant">Based on {product.reviewCount || 0} customer ratings</p>
                    </div>
                  </div>

                  {product.reviews?.length > 0 && (
                    <div className="flex flex-col gap-gutter-sm">
                      {[...product.reviews].reverse().map((r) => (
                        <div key={r._id || r.createdAt} className="bg-surface-container-low p-gutter-md rounded border border-outline-variant">
                          <div className="flex items-center justify-between">
                            <p className="font-title text-title-md text-on-surface">{r.name}</p>
                            <span className="font-label text-label-sm text-secondary">{'★'.repeat(r.rating)}</span>
                          </div>
                          <p className="font-body text-body-md text-on-surface-variant mt-1">{r.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <form onSubmit={submitReview} className="bg-surface-container-low p-gutter-md rounded border border-outline-variant flex flex-col gap-gutter-sm">
                    <p className="font-title text-title-md text-on-surface">Write a Review</p>
                    {reviewError && <p className="font-body text-body-md text-error">{reviewError}</p>}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                      <input
                        type="text"
                        required
                        value={reviewForm.name}
                        onChange={(e) => setReviewForm({ ...reviewForm, name: e.target.value })}
                        placeholder="Your name"
                        className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md"
                      />
                      <select
                        value={reviewForm.rating}
                        onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                        className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md"
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>{`${n} Star${n > 1 ? 's' : ''}`}</option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      required
                      rows={3}
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                      placeholder="How does the fit and comfort feel?"
                      className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md"
                    />
                    <button
                      type="submit"
                      disabled={reviewSubmitting}
                      className="self-start bg-primary text-on-primary px-gutter-md py-2 rounded font-label text-label-md hover:bg-secondary disabled:opacity-60"
                    >
                      {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-section">
          <div className="flex items-end justify-between mb-gutter-lg">
            <div>
              <span className="font-label text-label-md text-primary uppercase">COMPLETE THE COLLECTION</span>
              <h2 className="font-headline text-headline-lg text-on-surface mt-1">You May Also Like</h2>
            </div>
            <Link to={`/shop?cat=${product.cat}`} className="font-label text-label-md text-primary hover:underline">
              View More →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {related.slice(0, 4).map((p) => (
              <ProductCard key={p.sku} product={p} />
            ))}
          </div>
        </section>
      )}

      <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} audience={product?.audience} />

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/80 flex items-center justify-center p-gutter-md"
          onClick={() => setLightbox(false)}
          role="dialog"
          aria-modal="true"
        >
          <img src={mainImg} alt={product.name} className="max-w-full max-h-full object-contain rounded" />
          <button
            type="button"
            onClick={() => setLightbox(false)}
            className="fixed top-4 right-4 w-10 h-10 rounded bg-surface-container-lowest flex items-center justify-center"
            aria-label="Close image preview"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
      )}
    </main>
  );
}
