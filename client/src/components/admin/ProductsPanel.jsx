import React, { useMemo, useState } from 'react';
import { adminApi, apiErrorMessage } from '../../api/client';
import { AUDIENCE_OPTIONS, AUDIENCE_LABELS } from '../../utils/sizes';
import { formatRs } from '../../utils/format';

const CARD = 'bg-white rounded-xl border border-black/5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]';

export default function ProductsPanel({
  products,
  loading,
  onLocalReorder,
  onLocalProductUpdate,
  onRefresh,
  onOpenModal,
  onDeleteProduct,
  notify,
}) {
  const [search, setSearch] = useState('');
  const [audienceFilter, setAudienceFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('all');
  const [priceDrafts, setPriceDrafts] = useState({});
  const [savingPriceId, setSavingPriceId] = useState('');
  const [dragSku, setDragSku] = useState('');
  const [dragOverSku, setDragOverSku] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (audienceFilter !== 'all' && (p.audience || 'men') !== audienceFilter) return false;
      if (catFilter !== 'all' && p.cat !== catFilter) return false;
      if (!q) return true;
      return p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q) || p.badge?.toLowerCase().includes(q);
    });
  }, [products, search, audienceFilter, catFilter]);

  async function persistOrder(nextFiltered) {
    const visibleSet = new Set(nextFiltered.map((p) => p._id));
    let cursor = 0;
    const merged = products.map((p) => (visibleSet.has(p._id) ? nextFiltered[cursor++] : p));
    onLocalReorder(merged);
    try {
      const res = await adminApi.put('/products/reorder', { ids: merged.map((p) => p._id) });
      onLocalReorder(res.data.products || merged);
      notify('Card order saved. Storefront cards updated.');
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not save card order.'), 'error');
      onRefresh();
    }
  }

  function moveFiltered(fromIdx, toIdx) {
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= filtered.length || toIdx >= filtered.length || fromIdx === toIdx) return;
    const copy = [...filtered];
    const [item] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, item);
    persistOrder(copy);
  }

  function handleDropOn(targetSku) {
    setDragOverSku('');
    if (!dragSku || dragSku === targetSku) return;
    const fromIdx = filtered.findIndex((p) => p.sku === dragSku);
    const toIdx = filtered.findIndex((p) => p.sku === targetSku);
    setDragSku('');
    moveFiltered(fromIdx, toIdx);
  }

  function getPriceDraft(p) {
    return priceDrafts[p._id] || { price: String(p.price), comparePrice: String(p.comparePrice || 0) };
  }

  function setPriceField(p, field, value) {
    const cur = getPriceDraft(p);
    setPriceDrafts((prev) => ({ ...prev, [p._id]: { ...cur, [field]: value } }));
  }

  function isPriceDirty(p) {
    const d = priceDrafts[p._id];
    if (!d) return false;
    return Number(d.price) !== Number(p.price) || Number(d.comparePrice || 0) !== Number(p.comparePrice || 0);
  }

  async function savePrice(p) {
    const d = getPriceDraft(p);
    if (d.price === '' || Number(d.price) < 0) {
      notify('Price must be a valid non-negative number.', 'error');
      return;
    }
    setSavingPriceId(p._id);
    try {
      const res = await adminApi.put(`/products/${p._id}`, {
        price: Number(d.price),
        comparePrice: Number(d.comparePrice || 0),
      });
      onLocalProductUpdate(res.data.product);
      setPriceDrafts((prev) => {
        const next = { ...prev };
        delete next[p._id];
        return next;
      });
      notify(`${p.name} price updated to ${formatRs(res.data.product.price)}.`);
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not update price.'), 'error');
    } finally {
      setSavingPriceId('');
    }
  }

  async function toggleFlag(p, key) {
    const nextVal = !p[key];
    onLocalProductUpdate({ ...p, [key]: nextVal });
    try {
      const res = await adminApi.put(`/products/${p._id}`, { [key]: nextVal });
      onLocalProductUpdate(res.data.product);
    } catch (err) {
      onLocalProductUpdate(p);
      notify(apiErrorMessage(err, 'Could not update product setting.'), 'error');
    }
  }

  return (
    <div className="space-y-4" data-testid="products-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-semibold tracking-tight text-on-surface leading-tight">
            Products <span className="text-on-surface-variant font-medium">({products.length})</span>
          </h2>
          <p className="font-body text-body-md text-on-surface-variant mt-0.5">
            Drag cards to reorder storefront display, edit prices directly, manage sale page visibility and edit full product details.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenModal(null)}
          data-testid="add-product-btn"
          className="px-4 py-2.5 rounded-lg bg-primary text-on-primary text-[13px] font-semibold hover:bg-secondary inline-flex items-center gap-1.5 shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Add product
        </button>
      </div>

      <div className={`${CARD} p-3 flex flex-wrap items-center gap-2`}>
        <div className="inline-flex flex-wrap rounded-lg border border-outline-variant overflow-hidden">
          {AUDIENCE_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => setAudienceFilter(o.value)}
              className={`px-3 py-1.5 font-label text-label-sm transition-colors ${
                audienceFilter === o.value ? 'bg-primary text-on-primary' : 'bg-white text-on-surface hover:bg-surface-container-low'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-lg border border-outline-variant bg-white px-3 py-1.5 font-label text-label-sm"
          aria-label="Category filter"
        >
          <option value="all">All Styles</option>
          <option value="dress">Formal &amp; Dress</option>
          <option value="athletic">Casual &amp; Athletic</option>
        </select>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, SKU or badge..."
          className="flex-1 min-w-[180px] rounded-lg border border-outline-variant bg-white px-3 py-1.5 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
        />
      </div>

      {loading ? (
        <div className={`${CARD} p-8 text-center text-on-surface-variant`}>Loading products...</div>
      ) : filtered.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-on-surface-variant`}>
          {products.length === 0 ? 'No products yet. Click "Add product" to create your first product.' : 'No products match your filters.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filtered.map((p, idx) => {
            const draft = getPriceDraft(p);
            const dirty = isPriceDirty(p);
            return (
              <div
                key={p._id}
                draggable
                data-testid={`product-admin-card-${p.sku}`}
                data-sku={p.sku}
                onDragStart={(e) => {
                  setDragSku(p.sku);
                  e.dataTransfer.setData('text/plain', p.sku);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverSku !== p.sku) setDragOverSku(p.sku);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) setDragOverSku('');
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOn(p.sku);
                }}
                className={`${CARD} p-4 flex flex-col gap-3 transition-all cursor-grab active:cursor-grabbing ${
                  dragOverSku === p.sku ? 'border-primary ring-2 ring-primary/30' : ''
                } ${!p.isActive ? 'opacity-70' : ''}`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-20 h-20 rounded-lg bg-surface-container-low shrink-0 overflow-hidden border border-outline-variant relative">
                    {p.images?.[0] ? (
                      <img src={p.images[0]} alt={p.name} draggable="false" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
                        <span className="material-symbols-outlined text-[22px]">image</span>
                      </div>
                    )}
                    <span className="absolute top-0 left-0 bg-black/70 text-white font-label text-[10px] px-1.5 py-0.5 rounded-br-lg">#{idx + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="bg-primary-container text-on-primary-container px-1.5 py-0.5 rounded font-label text-[10px] uppercase">
                        {AUDIENCE_LABELS[p.audience] || 'Men'}
                      </span>
                      {p.onSalePage && (
                        <span className="bg-secondary-container text-on-secondary-container px-1.5 py-0.5 rounded font-label text-[10px]">SALE</span>
                      )}
                      {!p.isActive && <span className="bg-red-100 text-error px-1.5 py-0.5 rounded font-label text-[10px]">Hidden</span>}
                      <span className={`font-label text-[10px] ${p.stock <= 5 ? 'text-error' : 'text-on-surface-variant'}`}>
                        Stock: {p.stock}
                      </span>
                    </div>
                    <h3 className="font-semibold text-[14px] text-on-surface mt-1 truncate" title={p.name}>{p.name}</h3>
                    <p className="font-label text-label-sm text-on-surface-variant truncate">{p.sku}</p>
                    <p className="font-label text-[11px] text-on-surface-variant truncate" title={(p.sizes || []).join(', ')}>
                      Sizes: {(p.sizes || []).join(', ') || '—'}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveFiltered(idx, idx - 1)}
                      disabled={idx === 0}
                      aria-label={`Move ${p.name} up`}
                      className="w-7 h-7 rounded-lg border border-outline-variant flex items-center justify-center hover:border-primary disabled:opacity-40"
                    >
                      <span className="material-symbols-outlined text-[16px]">arrow_upward</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => moveFiltered(idx, idx + 1)}
                      disabled={idx === filtered.length - 1}
                      aria-label={`Move ${p.name} down`}
                      className="w-7 h-7 rounded-lg border border-outline-variant flex items-center justify-center hover:border-primary disabled:opacity-40"
                    >
                      <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-label text-[11px] text-on-surface-variant mb-1">Price (Rs)</label>
                    <input
                      type="number"
                      min="0"
                      value={draft.price}
                      onChange={(e) => setPriceField(p, 'price', e.target.value)}
                      data-testid={`price-input-${p.sku}`}
                      className="w-full rounded-lg border border-outline-variant bg-white px-2.5 py-1.5 font-label text-label-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-[11px] text-on-surface-variant mb-1">Compare Price</label>
                    <input
                      type="number"
                      min="0"
                      value={draft.comparePrice}
                      onChange={(e) => setPriceField(p, 'comparePrice', e.target.value)}
                      className="w-full rounded-lg border border-outline-variant bg-white px-2.5 py-1.5 font-label text-label-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                {dirty && (
                  <button
                    type="button"
                    onClick={() => savePrice(p)}
                    disabled={savingPriceId === p._id}
                    className="w-full py-2 rounded-lg bg-secondary-container text-on-secondary-container font-label text-label-sm font-semibold hover:bg-secondary hover:text-on-primary transition-colors"
                  >
                    {savingPriceId === p._id ? 'Saving price...' : `Save Price (${formatRs(draft.price)})`}
                  </button>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 py-2 border-t border-black/5">
                  <label className="flex items-center gap-1.5 cursor-pointer font-label text-label-sm text-on-surface">
                    <input
                      type="checkbox"
                      checked={Boolean(p.onSalePage)}
                      onChange={() => toggleFlag(p, 'onSalePage')}
                      data-testid={`product-sale-toggle-${p.sku}`}
                      className="rounded border-outline text-primary focus:ring-primary"
                    />
                    On Sale Page
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer font-label text-label-sm text-on-surface">
                    <input
                      type="checkbox"
                      checked={Boolean(p.isActive)}
                      onChange={() => toggleFlag(p, 'isActive')}
                      className="rounded border-outline text-primary focus:ring-primary"
                    />
                    Active
                  </label>
                </div>

                <div className="flex items-center gap-2 mt-auto pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenModal(p)}
                    data-testid={`edit-product-${p.sku}`}
                    className="flex-1 py-2 rounded-lg bg-primary text-on-primary text-[13px] font-semibold hover:bg-secondary transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                    Edit product
                  </button>
                  <a
                    href={`/product/${p.sku}`}
                    target="_blank"
                    rel="noreferrer"
                    title={`View ${p.name} in store`}
                    aria-label={`View ${p.name} in store`}
                    className="w-9 h-9 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface-variant hover:border-primary hover:text-primary"
                  >
                    <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => onDeleteProduct(p)}
                    aria-label={`Delete ${p.name}`}
                    title="Delete product"
                    className="w-9 h-9 rounded-lg border border-red-200 text-error flex items-center justify-center hover:bg-red-50"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
