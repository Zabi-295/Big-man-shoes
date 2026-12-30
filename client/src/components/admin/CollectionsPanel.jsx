import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { adminApi, apiErrorMessage } from '../../api/client';
import { formatRs } from '../../utils/format';

const EMPTY_FORM = {
  name: '',
  slug: '',
  badge: '',
  subtitle: '',
  description: '',
  image: '',
  audience: 'all',
  order: '99',
  isActive: true,
  isFeatured: true,
};

export default function CollectionsPanel({ products, notify }) {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedSkus, setSelectedSkus] = useState([]);
  const [pickerSearch, setPickerSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [error, setError] = useState('');
  const dragChipIdx = useRef(null);
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.get('/collections');
      setCollections(res.data.collections || []);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load collections.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function startNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSelectedSkus([]);
    setError('');
  }

  function startEdit(c) {
    setEditingId(c._id);
    setForm({
      name: c.name || '',
      slug: c.slug || '',
      badge: c.badge || '',
      subtitle: c.subtitle || '',
      description: c.description || '',
      image: c.image || '',
      audience: c.audience || 'all',
      order: String(c.order ?? 99),
      isActive: c.isActive !== false,
      isFeatured: Boolean(c.isFeatured),
    });
    setSelectedSkus(Array.isArray(c.productSkus) ? [...c.productSkus] : []);
    setError('');
  }

  const pickerProducts = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return products.filter(
      (p) => !q || p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q)
    );
  }, [products, pickerSearch]);

  function toggleSku(sku) {
    setSelectedSkus((prev) => (prev.includes(sku) ? prev.filter((s) => s !== sku) : [...prev, sku]));
  }

  function moveSku(idx, delta) {
    const to = idx + delta;
    if (to < 0 || to >= selectedSkus.length) return;
    setSelectedSkus((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(to, 0, item);
      return copy;
    });
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await adminApi.post('/upload', fd);
      setForm((prev) => ({ ...prev, image: res.data.url }));
      notify('Collection image uploaded.');
    } catch (err) {
      notify(apiErrorMessage(err, 'Image upload failed.'), 'error');
    } finally {
      setUploadingImg(false);
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError('Collection name is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        badge: form.badge.trim(),
        subtitle: form.subtitle.trim(),
        description: form.description.trim(),
        image: form.image.trim(),
        audience: form.audience,
        order: Number(form.order || 99),
        isActive: form.isActive,
        isFeatured: form.isFeatured,
        productSkus: selectedSkus,
      };
      const res = editingId
        ? await adminApi.put(`/collections/${editingId}`, payload)
        : await adminApi.post('/collections', payload);
      await load();
      startEdit({ ...res.data.collection, productSkus: payload.productSkus });
      notify(`Collection "${res.data.collection.name}" saved.`);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save collection.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c) {
    if (!window.confirm(`Delete collection "${c.name}"? Products inside it are NOT deleted.`)) return;
    try {
      await adminApi.delete(`/collections/${c._id}`);
      await load();
      if (editingId === c._id) startNew();
      notify('Collection deleted.');
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not delete collection.'), 'error');
    }
  }

  const skuToProduct = useMemo(() => new Map(products.map((p) => [p.sku, p])), [products]);

  const inputClass = 'w-full rounded border border-outline-variant bg-surface px-3 py-2 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary';
  const labelClass = 'block font-label text-label-sm text-on-surface mb-1';

  return (
    <div className="space-y-gutter-lg" data-testid="collections-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-semibold tracking-tight text-on-surface leading-tight">Collections</h2>
          <p className="font-body text-body-md text-on-surface-variant mt-0.5">Collections appear on the Home page and have their own page at /collection/slug.</p>
        </div>
        <button type="button" onClick={startNew} className="px-4 py-2.5 rounded-lg bg-primary text-on-primary text-[13px] font-semibold hover:bg-secondary inline-flex items-center gap-1.5 shadow-sm" data-testid="new-collection-btn">
          <span className="material-symbols-outlined text-[18px]">add</span>
          Create collection
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-sm space-y-2">
          <h3 className="font-headline text-title-lg px-1 pt-1">All Collections ({collections.length})</h3>
          {loading ? (
            <p className="p-4 text-on-surface-variant font-body text-body-md">Loading...</p>
          ) : collections.length === 0 ? (
            <p className="p-4 text-on-surface-variant font-body text-body-md">No collections yet. Create your first one!</p>
          ) : (
            collections.map((c) => (
              <div
                key={c._id}
                className={`rounded border p-3 cursor-pointer transition-colors ${editingId === c._id ? 'border-primary bg-primary-container/15' : 'border-outline-variant hover:border-primary'}`}
                onClick={() => startEdit(c)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-title text-body-md font-semibold text-on-surface">{c.name}</p>
                    <p className="font-label text-label-sm text-on-surface-variant">/collection/{c.slug}</p>
                    <p className="font-label text-label-sm text-primary mt-1">{c.productSkus?.length || 0} products · {c.isActive ? 'Active' : 'Hidden'}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1" onClick={(e) => e.stopPropagation()}>
                    <a href={`/collection/${c.slug}`} target="_blank" rel="noreferrer" className="font-label text-label-sm text-primary hover:underline">View</a>
                    <button type="button" onClick={() => handleDelete(c)} className="font-label text-label-sm text-error hover:underline">Delete</button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSave} className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg space-y-gutter-md">
          <h3 className="font-headline text-title-lg text-on-surface border-b border-outline-variant pb-2">
            {editingId ? 'Edit Collection' : 'Create New Collection'}
          </h3>
          {error && <div className="bg-red-50 border border-red-200 text-error rounded p-3 font-body text-body-md">{error}</div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <div>
              <label className={labelClass}>Collection Name *</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Eid Formal Edit"
                className={inputClass}
                data-testid="collection-name-input"
              />
            </div>
            <div>
              <label className={labelClass}>URL Slug</label>
              <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated if blank" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Badge Text</label>
              <input value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} placeholder="NEW DROP" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Display Order</label>
              <input type="number" min="0" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} className={inputClass} />
            </div>
          </div>

          <div>
            <label className={labelClass}>Subtitle</label>
            <input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClass} />
          </div>

          <div className="space-y-2">
            <label className={labelClass}>Collection Banner Image</label>
            <div className="flex flex-wrap items-center gap-2">
              <input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="/images/mayfair-1.jpg or /uploads/..." className={inputClass} />
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={handleImageUpload} className="hidden" />
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploadingImg} className="shrink-0 px-3 py-2 rounded border border-primary text-primary font-label text-label-sm hover:bg-primary hover:text-on-primary">
                {uploadingImg ? 'Uploading...' : 'Upload'}
              </button>
            </div>
            {form.image && <img src={form.image} alt="Collection banner" className="h-28 rounded border border-outline-variant object-cover" />}
          </div>

          <div className="flex flex-wrap items-center gap-gutter-lg">
            <label className="flex items-center gap-2 font-label text-label-md cursor-pointer">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="rounded border-outline text-primary" />
              Active (visible on storefront)
            </label>
            <label className="flex items-center gap-2 font-label text-label-md cursor-pointer">
              <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="rounded border-outline text-primary" />
              Featured on Home page
            </label>
          </div>

          <div className="space-y-2">
            <label className={labelClass}>Selected Products ({selectedSkus.length}) — drag chips to set display order</label>
            {selectedSkus.length > 0 && (
              <div className="flex flex-wrap gap-1.5 p-2 rounded bg-surface-container-low border border-outline-variant">
                {selectedSkus.map((sku, idx) => (
                  <div
                    key={sku}
                    draggable
                    onDragStart={() => {
                      dragChipIdx.current = idx;
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const from = dragChipIdx.current;
                      if (from === null || from === idx) return;
                      setSelectedSkus((prev) => {
                        const copy = [...prev];
                        const [item] = copy.splice(from, 1);
                        copy.splice(idx, 0, item);
                        return copy;
                      });
                    }}
                    className="inline-flex items-center gap-1 bg-surface-container-lowest border border-outline-variant rounded px-2 py-1 font-label text-label-sm cursor-grab"
                  >
                    <span>{idx + 1}. {skuToProduct.get(sku)?.name || sku}</span>
                    <button type="button" onClick={() => moveSku(idx, -1)} className="text-on-surface-variant px-0.5">↑</button>
                    <button type="button" onClick={() => moveSku(idx, 1)} className="text-on-surface-variant px-0.5">↓</button>
                    <button type="button" onClick={() => toggleSku(sku)} className="text-error px-0.5">×</button>
                  </div>
                ))}
              </div>
            )}
            <input
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
              placeholder="Search products to add to this collection..."
              className={inputClass}
            />
            <div className="max-h-72 overflow-y-auto border border-outline-variant rounded divide-y divide-outline-variant">
              {pickerProducts.map((p) => {
                const checked = selectedSkus.includes(p.sku);
                return (
                  <label key={p.sku} className={`flex items-center gap-3 p-2 cursor-pointer ${checked ? 'bg-primary-container/20' : 'hover:bg-surface-container-low'}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggleSku(p.sku)} className="rounded border-outline text-primary" />
                    {p.images?.[0] && <img src={p.images[0]} alt="" className="w-10 h-10 rounded object-cover bg-surface-container" />}
                    <div className="flex-1 min-w-0">
                      <p className="font-title text-body-md text-on-surface truncate">{p.name}</p>
                      <p className="font-label text-label-sm text-on-surface-variant">{p.sku} · {p.audience || 'men'}</p>
                    </div>
                    <span className="font-label text-label-sm text-primary">{formatRs(p.price)}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={startNew} className="px-gutter-md py-2 rounded border border-outline-variant font-body text-label-lg">Reset Form</button>
            <button type="submit" disabled={saving} className="px-gutter-lg py-2 rounded bg-primary text-on-primary font-body text-label-lg hover:bg-secondary disabled:opacity-50" data-testid="save-collection-btn">
              {saving ? 'Saving...' : editingId ? 'Save Collection' : 'Create Collection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
