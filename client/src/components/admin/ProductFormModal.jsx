import React, { useEffect, useRef, useState } from 'react';
import { adminApi, apiErrorMessage } from '../../api/client';
import { formatRs } from '../../utils/format';
import { AUDIENCE_OPTIONS, AUDIENCE_SIZES } from '../../utils/sizes';

const SUBCATEGORIES = [
  { value: 'oxford', label: 'Oxford' },
  { value: 'loafer', label: 'Loafer & Mocc' },
  { value: 'brogue', label: 'Brogue & Derby' },
  { value: 'runner', label: 'Runner' },
  { value: 'court', label: 'Court Sneaker' },
  { value: 'trail', label: 'Trail Shoe' },
];

function listToText(value) {
  return Array.isArray(value) ? value.join(', ') : '';
}

function specsToText(specs) {
  if (!Array.isArray(specs)) return '';
  return specs.map((s) => `${s.label}: ${s.value}`).join('\n');
}

function parseCommaList(text) {
  return String(text || '')
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseLines(text) {
  return String(text || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function ProductFormModal({ product, onClose, onSaved }) {
  const isEdit = Boolean(product?._id);
  const [form, setForm] = useState(() => {
    const aud = product?.audience || 'men';
    const preset = AUDIENCE_SIZES[aud] || AUDIENCE_SIZES.men;
    return {
    name: product?.name || '',
    sku: product?.sku || '',
    cat: product?.cat || 'dress',
    audience: aud,
    subcategory: product?.subcategory || 'oxford',
    sub: product?.sub || '',
    spotlightSub: product?.spotlightSub || '',
    badge: product?.badge || '',
    description: product?.description || '',
    price: product?.price !== undefined ? String(product.price) : '',
    comparePrice: product?.comparePrice !== undefined ? String(product.comparePrice) : '0',
    stock: product?.stock !== undefined ? String(product.stock) : '40',
    saleOrder: product?.saleOrder !== undefined ? String(product.saleOrder) : '99',
    spotlightOrder: product?.spotlightOrder !== undefined ? String(product.spotlightOrder) : '99',
    heroOrder: product?.heroOrder !== undefined ? String(product.heroOrder) : '99',
    rating: product?.rating !== undefined ? String(product.rating) : '5',
    reviewCount: product?.reviewCount !== undefined ? String(product.reviewCount) : '0',
    sizesText: product ? listToText(product.sizes) : preset.join(', '),
    cardSizesText: product ? listToText(product.cardSizes) : preset.slice(0, 4).join(', '),
    featuresText: Array.isArray(product?.features) ? product.features.join('\n') : '',
    specsText: product ? specsToText(product.specs) : '',
    isFeaturedSale: Boolean(product?.isFeaturedSale),
    isBestSeller: Boolean(product?.isBestSeller),
    isHero: Boolean(product?.isHero),
    onSalePage: Boolean(product?.onSalePage),
    giftEligible: product?.giftEligible !== undefined ? Boolean(product.giftEligible) : true,
    isActive: product?.isActive !== undefined ? Boolean(product.isActive) : true,
    heroTitleLead: product?.heroTitleLead || '',
    heroTitleAccent: product?.heroTitleAccent || '',
    heroEyebrow: product?.heroEyebrow || '',
    heroThumbLabel: product?.heroThumbLabel || '',
    heroDesc: product?.heroDesc || '',
    };
  });
  const [images, setImages] = useState(() => (Array.isArray(product?.images) ? [...product.images] : []));
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  function handleAudienceChange(nextAud) {
    const preset = AUDIENCE_SIZES[nextAud] || AUDIENCE_SIZES.men;
    setForm((prev) => ({
      ...prev,
      audience: nextAud,
      sizesText: preset.join(', '),
      cardSizesText: preset.slice(0, 4).join(', '),
    }));
  }

  function toggleSizeChip(sz) {
    const current = parseCommaList(form.sizesText);
    const exists = current.some((s) => s.toUpperCase() === sz.toUpperCase());
    const next = exists ? current.filter((s) => s.toUpperCase() !== sz.toUpperCase()) : [...current, sz];
    setField('sizesText', next.join(', '));
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving && !uploading) onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [saving, uploading, onClose]);

  function addImageUrl() {
    const url = imageUrlInput.trim();
    if (!url) return;
    setImages((prev) => (prev.includes(url) ? prev : [...prev, url]));
    setImageUrlInput('');
  }

  function removeImage(index) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  function makeMainImage(index) {
    setImages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      return [item, ...copy];
    });
  }

  async function handleUploadFiles(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;

    setUploading(true);
    setError('');
    const uploadedUrls = [];
    try {
      for (let i = 0; i < files.length; i += 1) {
        setUploadStatus(`Uploading ${i + 1} of ${files.length}...`);
        const fd = new FormData();
        fd.append('image', files[i]);
        const res = await adminApi.post('/upload', fd);
        if (res.data?.url) uploadedUrls.push(res.data.url);
      }
      setImages((prev) => [...prev, ...uploadedUrls.filter((u) => !prev.includes(u))]);
      setUploadStatus(`Uploaded ${uploadedUrls.length} image(s) successfully.`);
      setTimeout(() => setUploadStatus(''), 3000);
    } catch (err) {
      setError(apiErrorMessage(err, 'Image upload failed. Please check file size (max 5MB) and format.'));
      setUploadStatus('');
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) {
      setError('Product name is required.');
      return;
    }
    if (form.price === '' || Number(form.price) < 0 || !Number.isFinite(Number(form.price))) {
      setError('Please enter a valid price in PKR (Rs).');
      return;
    }
    if (images.length === 0) {
      setError('Please upload or add at least one product image.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      cat: form.cat,
      audience: form.audience,
      onSalePage: form.onSalePage,
      cardOrder: product?.cardOrder !== undefined ? product.cardOrder : 999,
      subcategory: form.subcategory,
      sub: form.sub.trim(),
      spotlightSub: form.spotlightSub.trim(),
      badge: form.badge.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      comparePrice: Number(form.comparePrice || 0),
      stock: Math.max(0, Math.floor(Number(form.stock || 0))),
      saleOrder: Number(form.saleOrder || 99),
      spotlightOrder: Number(form.spotlightOrder || 99),
      heroOrder: Number(form.heroOrder || 99),
      rating: Number(form.rating || 5),
      reviewCount: Number(form.reviewCount || 0),
      images,
      heroImage: images[0],
      sizes: parseCommaList(form.sizesText),
      cardSizes: parseCommaList(form.cardSizesText),
      features: parseLines(form.featuresText),
      specs: form.specsText,
      isFeaturedSale: form.isFeaturedSale,
      isBestSeller: form.isBestSeller,
      isHero: form.isHero,
      giftEligible: form.giftEligible,
      isActive: form.isActive,
      heroTitleLead: form.heroTitleLead.trim(),
      heroTitleAccent: form.heroTitleAccent.trim(),
      heroEyebrow: form.heroEyebrow.trim(),
      heroThumbLabel: form.heroThumbLabel.trim(),
      heroDesc: form.heroDesc.trim(),
    };

    setSaving(true);
    try {
      const res = isEdit
        ? await adminApi.put(`/products/${product._id}`, payload)
        : await adminApi.post('/products', payload);
      onSaved(res.data.product, isEdit);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save product. Please review all fields.'));
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    'w-full rounded border border-outline-variant bg-surface px-3 py-2.5 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary';
  const labelClass = 'block font-label text-label-sm text-on-surface mb-1.5';

  return (
    <div className="fixed inset-0 z-[80] bg-black/50 overflow-y-auto p-gutter-sm sm:p-gutter-lg" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <div className="max-w-4xl mx-auto bg-surface-container-lowest rounded-lg border border-outline-variant shadow-2xl overflow-hidden my-gutter-md">
        <div className="sticky top-0 z-20 bg-surface-container-lowest border-b border-outline-variant px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-sm text-primary">{isEdit ? 'EDIT PRODUCT' : 'NEW PRODUCT'}</span>
            <h2 className="font-headline text-headline-sm text-on-surface">{isEdit ? product.name : 'Add Product to Catalog'}</h2>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              disabled={saving || uploading}
              onClick={onClose}
              className="px-gutter-md py-2 rounded border border-outline-variant font-body text-label-lg text-on-surface hover:bg-surface-container-low disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving || uploading}
              onClick={handleSubmit}
              className="px-gutter-lg py-2 rounded bg-primary text-on-primary font-body text-label-lg hover:bg-secondary transition-colors disabled:opacity-60 inline-flex items-center gap-2"
            >
              {saving && <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>}
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-gutter-lg flex flex-col gap-gutter-xl">
          {error && (
            <div className="bg-red-50 border border-red-200 text-error rounded p-gutter-sm font-body text-body-md">{error}</div>
          )}

          <section className="flex flex-col gap-gutter-md">
            <h3 className="font-headline text-title-lg text-on-surface border-b border-outline-variant pb-2">Basic Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <div className="sm:col-span-2">
                <label className={labelClass}>Product Name *</label>
                <input type="text" value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Kensington Penny Loafer" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>SKU (slug)</label>
                <input type="text" value={form.sku} onChange={(e) => setField('sku', e.target.value)} placeholder="auto from name if blank" className={`${inputClass} font-label text-label-sm`} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-gutter-md">
              <div>
                <label className={labelClass}>Department *</label>
                <select
                  value={form.audience}
                  onChange={(e) => handleAudienceChange(e.target.value)}
                  data-testid="product-audience-select"
                  className={inputClass}
                >
                  {AUDIENCE_OPTIONS.filter((o) => o.value !== 'all').map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Main Category *</label>
                <select value={form.cat} onChange={(e) => setField('cat', e.target.value)} className={inputClass}>
                  <option value="dress">Formal &amp; Dress (dress)</option>
                  <option value="athletic">Casual &amp; Athletic (athletic)</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Subcategory *</label>
                <select value={form.subcategory} onChange={(e) => setField('subcategory', e.target.value)} className={inputClass}>
                  {SUBCATEGORIES.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Badge Text</label>
                <input type="text" value={form.badge} onChange={(e) => setField('badge', e.target.value)} placeholder="-25% SALE" className={inputClass} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div>
                <label className={labelClass}>Card Subtitle (sub)</label>
                <input type="text" value={form.sub} onChange={(e) => setField('sub', e.target.value)} placeholder="Formal Calfskin · Comfort Fit" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Best Sellers Subtitle</label>
                <input type="text" value={form.spotlightSub} onChange={(e) => setField('spotlightSub', e.target.value)} placeholder="Dress Leather · Cognac Calfskin" className={inputClass} />
              </div>
            </div>

            <div>
              <label className={labelClass}>Description</label>
              <textarea rows={3} value={form.description} onChange={(e) => setField('description', e.target.value)} placeholder="Full product description shown on the product detail page..." className={inputClass} />
            </div>
          </section>

          <section className="flex flex-col gap-gutter-md">
            <h3 className="font-headline text-title-lg text-on-surface border-b border-outline-variant pb-2">Pricing, Stock &amp; Placement</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
              <div>
                <label className={labelClass}>Price (Rs) *</label>
                <input type="number" min="0" step="1" required value={form.price} onChange={(e) => setField('price', e.target.value)} placeholder="18000" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Compare Price (Rs)</label>
                <input type="number" min="0" step="1" value={form.comparePrice} onChange={(e) => setField('comparePrice', e.target.value)} placeholder="24000" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Stock (pairs)</label>
                <input type="number" min="0" step="1" value={form.stock} onChange={(e) => setField('stock', e.target.value)} className={inputClass} />
              </div>
              <div className="flex items-end pb-2">
                <span className="font-label text-label-md text-primary">{form.price ? formatRs(form.price) : 'Rs 0'}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-gutter-sm">
              {[
                { key: 'isActive', label: 'Active (visible in store)' },
                { key: 'onSalePage', label: 'Show on Sale Page (/sale)' },
                { key: 'isFeaturedSale', label: 'Home Flash Sale Grid' },
                { key: 'isBestSeller', label: 'Best Sellers Spotlight' },
                { key: 'isHero', label: 'Hero Carousel Slide' },
                { key: 'giftEligible', label: 'Gift Eligible' },
              ].map((flag) => (
                <label key={flag.key} className="flex items-center gap-2.5 p-2.5 rounded border border-outline-variant bg-surface cursor-pointer hover:border-primary">
                  <input type="checkbox" checked={form[flag.key]} onChange={(e) => setField(flag.key, e.target.checked)} className="rounded border-outline text-primary focus:ring-primary" />
                  <span className="font-body text-body-md text-on-surface">{flag.label}</span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <div>
                <label className={labelClass}>Sale Order (1 = first)</label>
                <input type="number" min="1" value={form.saleOrder} onChange={(e) => setField('saleOrder', e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Spotlight Order</label>
                <input type="number" min="1" value={form.spotlightOrder} onChange={(e) => setField('spotlightOrder', e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Hero Order</label>
                <input type="number" min="1" value={form.heroOrder} onChange={(e) => setField('heroOrder', e.target.value)} className={inputClass} />
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-gutter-md">
            <h3 className="font-headline text-title-lg text-on-surface border-b border-outline-variant pb-2">Product Photos</h3>
            <p className="font-body text-body-md text-on-surface-variant -mt-2">The first photo is the main image. Upload JPG, PNG or WEBP up to 5MB each, or paste an image URL.</p>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={handleUploadFiles} className="hidden" />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-gutter-md py-2.5 rounded bg-primary text-on-primary font-body text-label-lg hover:bg-secondary transition-colors disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]">upload</span>
                {uploading ? 'Uploading...' : 'Upload Photos from Device'}
              </button>
              {uploadStatus && <span className="font-label text-label-sm text-primary">{uploadStatus}</span>}
            </div>

            <div className="flex flex-col sm:flex-row gap-gutter-sm">
              <input
                type="text"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addImageUrl();
                  }
                }}
                placeholder="/images/mayfair-1.jpg or https://..."
                className={inputClass}
              />
              <button type="button" onClick={addImageUrl} className="shrink-0 px-gutter-md py-2.5 rounded border border-primary text-primary font-body text-label-lg hover:bg-primary hover:text-on-primary transition-colors">
                Add URL
              </button>
            </div>

            {images.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
                {images.map((url, idx) => (
                  <div key={`${url}-${idx}`} className={`relative rounded border bg-surface overflow-hidden ${idx === 0 ? 'border-primary ring-2 ring-primary/30' : 'border-outline-variant'}`}>
                    <div className="aspect-square bg-surface-container-low flex items-center justify-center">
                      <img src={url} alt={`Product view ${idx + 1}`} className="w-full h-full object-cover" />
                    </div>
                    {idx === 0 && (
                      <span className="absolute top-1.5 left-1.5 bg-primary text-on-primary font-label text-[10px] px-1.5 py-0.5 rounded">MAIN</span>
                    )}
                    <div className="flex items-center justify-between px-2 py-1.5 bg-surface-container-lowest border-t border-outline-variant">
                      {idx !== 0 ? (
                        <button type="button" onClick={() => makeMainImage(idx)} className="font-label text-[11px] text-primary hover:underline">
                          Set Main
                        </button>
                      ) : (
                        <span className="font-label text-[11px] text-on-surface-variant">Cover</span>
                      )}
                      <button type="button" onClick={() => removeImage(idx)} aria-label="Remove image" className="text-error hover:bg-red-50 rounded p-0.5">
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="font-body text-body-md text-warning bg-amber-50 border border-amber-200 rounded p-3">No photos added yet.</p>
            )}
          </section>

          <section className="flex flex-col gap-gutter-md">
            <h3 className="font-headline text-title-lg text-on-surface border-b border-outline-variant pb-2">Sizes &amp; Details</h3>
            <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
              <p className="font-label text-label-sm text-on-surface mb-2">Click sizes to add/remove for this department:</p>
              <div className="flex flex-wrap gap-1.5">
                {(AUDIENCE_SIZES[form.audience] || AUDIENCE_SIZES.men).map((sz) => {
                  const selected = parseCommaList(form.sizesText).some((s) => s.toUpperCase() === sz.toUpperCase());
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => toggleSizeChip(sz)}
                      className={`px-2.5 py-1 rounded border font-label text-label-sm transition-colors ${
                        selected ? 'bg-primary text-on-primary border-primary' : 'bg-surface-container-lowest border-outline-variant text-on-surface'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div>
                <label className={labelClass}>All Sizes (comma separated)</label>
                <input type="text" value={form.sizesText} onChange={(e) => setField('sizesText', e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Quick-Add Card Sizes (4 shown on cards)</label>
                <input type="text" value={form.cardSizesText} onChange={(e) => setField('cardSizesText', e.target.value)} className={inputClass} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div>
                <label className={labelClass}>Features (one bullet per line)</label>
                <textarea rows={5} value={form.featuresText} onChange={(e) => setField('featuresText', e.target.value)} placeholder={'Full-grain calfskin upper\nGoodyear welt construction'} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Specifications (Label: Value per line)</label>
                <textarea rows={5} value={form.specsText} onChange={(e) => setField('specsText', e.target.value)} placeholder={'Leather: Italian full-grain calfskin\nConstruction: Goodyear welted'} className={inputClass} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div>
                <label className={labelClass}>Rating (0–5)</label>
                <input type="number" min="0" max="5" step="0.1" value={form.rating} onChange={(e) => setField('rating', e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Review Count (display)</label>
                <input type="number" min="0" step="1" value={form.reviewCount} onChange={(e) => setField('reviewCount', e.target.value)} className={inputClass} />
              </div>
            </div>
          </section>

          {form.isHero && (
            <section className="flex flex-col gap-gutter-md bg-primary-container/15 border border-primary/20 rounded p-gutter-md">
              <h3 className="font-headline text-title-lg text-primary">Hero Slide Text (visible because Hero Carousel is checked)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div>
                  <label className={labelClass}>Title Lead (first line)</label>
                  <input type="text" value={form.heroTitleLead} onChange={(e) => setField('heroTitleLead', e.target.value)} placeholder="MAYFAIR" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Title Accent (second line)</label>
                  <input type="text" value={form.heroTitleAccent} onChange={(e) => setField('heroTitleAccent', e.target.value)} placeholder="CAP-TOE OXFORD" className={inputClass} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div>
                  <label className={labelClass}>Eyebrow Tagline</label>
                  <input type="text" value={form.heroEyebrow} onChange={(e) => setField('heroEyebrow', e.target.value)} placeholder="EXECUTIVE FORMAL · -25% OFF" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Thumbnail Label</label>
                  <input type="text" value={form.heroThumbLabel} onChange={(e) => setField('heroThumbLabel', e.target.value)} placeholder="MAYFAIR OXFORD" className={inputClass} />
                </div>
              </div>
              <div>
                <label className={labelClass}>Hero Short Description</label>
                <textarea rows={2} value={form.heroDesc} onChange={(e) => setField('heroDesc', e.target.value)} className={inputClass} />
              </div>
            </section>
          )}
        </form>
      </div>
    </div>
  );
}
