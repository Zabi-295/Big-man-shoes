import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi, apiErrorMessage } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import { formatRs } from '../../utils/format';

function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function SalePromoPanel({ products, onLocalProductUpdate, notify }) {
  const { settings, applyLocalSettings, refreshSettings } = useStore();

  const [timerForm, setTimerForm] = useState(() => ({
    saleEndAtLocal: toLocalInput(settings.saleEndAt),
    saleDurationHours: String(settings.saleDurationHours || 72),
    saleAutoExtend: settings.saleAutoExtend !== false,
    winterSnowEnabled: settings.winterSnowEnabled !== false,
  }));
  const [giftForm, setGiftForm] = useState(() => ({
    giftEnabled: settings.giftEnabled !== false,
    promoGiftMode: settings.promoGiftMode === 'both' ? 'both' : 'either',
    freeGiftPairsRequired: String(settings.freeGiftPairsRequired || 2),
    promoCode: settings.promoCode || 'PRIDE20',
    promoPercent: String(settings.promoPercent ?? 20),
  }));
  const [savingTimer, setSavingTimer] = useState(false);
  const [savingGift, setSavingGift] = useState(false);

  const [promos, setPromos] = useState([]);
  const [promosLoading, setPromosLoading] = useState(true);
  const [promoForm, setPromoForm] = useState({
    code: '',
    percent: '20',
    label: '',
    maxUses: '0',
    minSubtotal: '0',
    expiresAt: '',
  });
  const [promoEdits, setPromoEdits] = useState({});
  const [creatingPromo, setCreatingPromo] = useState(false);
  const [saleSearch, setSaleSearch] = useState('');

  useEffect(() => {
    setTimerForm({
      saleEndAtLocal: toLocalInput(settings.saleEndAt),
      saleDurationHours: String(settings.saleDurationHours || 72),
      saleAutoExtend: settings.saleAutoExtend !== false,
      winterSnowEnabled: settings.winterSnowEnabled !== false,
    });
    setGiftForm({
      giftEnabled: settings.giftEnabled !== false,
      promoGiftMode: settings.promoGiftMode === 'both' ? 'both' : 'either',
      freeGiftPairsRequired: String(settings.freeGiftPairsRequired || 2),
      promoCode: settings.promoCode || 'PRIDE20',
      promoPercent: String(settings.promoPercent ?? 20),
    });
  }, [settings.saleEndAt, settings.saleDurationHours, settings.saleAutoExtend, settings.winterSnowEnabled, settings.giftEnabled, settings.promoGiftMode, settings.freeGiftPairsRequired, settings.promoCode, settings.promoPercent]);

  const loadPromos = useCallback(async () => {
    setPromosLoading(true);
    try {
      const res = await adminApi.get('/promos');
      setPromos(res.data.promos || []);
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not load promo codes.'), 'error');
    } finally {
      setPromosLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadPromos();
  }, [loadPromos]);

  async function saveTimerSettings(patchOverride = null) {
    setSavingTimer(true);
    try {
      const payload = patchOverride || {
        saleEndAt: timerForm.saleEndAtLocal ? new Date(timerForm.saleEndAtLocal).toISOString() : '',
        saleDurationHours: Number(timerForm.saleDurationHours || 72),
        saleAutoExtend: timerForm.saleAutoExtend,
        winterSnowEnabled: timerForm.winterSnowEnabled,
      };
      const res = await adminApi.put('/settings', payload);
      applyLocalSettings(res.data.settings);
      await refreshSettings();
      notify('Sale timer & snow settings saved.');
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not save sale settings.'), 'error');
    } finally {
      setSavingTimer(false);
    }
  }

  function quickTimerPreset(hoursFromNow) {
    const next = new Date(Date.now() + hoursFromNow * 3600 * 1000).toISOString();
    setTimerForm((prev) => ({ ...prev, saleEndAtLocal: toLocalInput(next) }));
    saveTimerSettings({ saleEndAt: next });
  }

  async function saveGiftSettings() {
    setSavingGift(true);
    try {
      const payload = {
        giftEnabled: giftForm.giftEnabled,
        promoGiftMode: giftForm.promoGiftMode,
        freeGiftPairsRequired: Number(giftForm.freeGiftPairsRequired || 2),
        promoCode: giftForm.promoCode.trim().toUpperCase() || 'PRIDE20',
        promoPercent: Number(giftForm.promoPercent || 0),
      };
      const res = await adminApi.put('/settings', payload);
      applyLocalSettings(res.data.settings);
      await refreshSettings();
      notify(
        payload.promoGiftMode === 'both'
          ? 'Saved: Customers can use BOTH Promo discount AND Free Gifts together.'
          : 'Saved: Gift OR Promo mode — customer chooses one benefit per order.'
      );
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not save gift/promo settings.'), 'error');
    } finally {
      setSavingGift(false);
    }
  }

  async function createPromo(custom = false) {
    setCreatingPromo(true);
    try {
      const payload = custom
        ? {
            code: promoForm.code.trim() || undefined,
            percent: Number(promoForm.percent),
            label: promoForm.label.trim(),
            maxUses: Number(promoForm.maxUses || 0),
            minSubtotal: Number(promoForm.minSubtotal || 0),
            expiresAt: promoForm.expiresAt || null,
          }
        : { code: '', percent: Number(promoForm.percent) || 20, label: promoForm.label.trim() };
      const res = await adminApi.post('/promos', payload);
      notify(`Promo code ${res.data.promo.code} (${res.data.promo.percent}% OFF) created!`);
      setPromoForm((prev) => ({ ...prev, code: '', label: '' }));
      await loadPromos();
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not create promo code.'), 'error');
    } finally {
      setCreatingPromo(false);
    }
  }

  async function updatePromo(p, patch) {
    try {
      const res = await adminApi.put(`/promos/${p._id}`, patch);
      setPromos((prev) => prev.map((x) => (x._id === p._id ? res.data.promo : x)));
      return res.data.promo;
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not update promo code.'), 'error');
      return null;
    }
  }

  async function savePromoEdits(p) {
    const d = promoEdits[p._id];
    if (!d) return;
    const updated = await updatePromo(p, {
      percent: Number(d.percent),
      label: d.label,
      maxUses: Number(d.maxUses || 0),
      minSubtotal: Number(d.minSubtotal || 0),
      expiresAt: d.expiresAt || null,
    });
    if (updated) {
      setPromoEdits((prev) => {
        const next = { ...prev };
        delete next[p._id];
        return next;
      });
      notify(`Promo ${p.code} updated.`);
    }
  }

  function getPromoDraft(p) {
    return (
      promoEdits[p._id] || {
        percent: String(p.percent),
        label: p.label || '',
        maxUses: String(p.maxUses || 0),
        minSubtotal: String(p.minSubtotal || 0),
        expiresAt: p.expiresAt ? String(p.expiresAt).slice(0, 10) : '',
      }
    );
  }

  function setPromoDraft(p, key, value) {
    const cur = getPromoDraft(p);
    setPromoEdits((prev) => ({ ...prev, [p._id]: { ...cur, [key]: value } }));
  }

  async function deletePromo(p) {
    if (!window.confirm(`Delete promo code ${p.code}?`)) return;
    try {
      await adminApi.delete(`/promos/${p._id}`);
      setPromos((prev) => prev.filter((x) => x._id !== p._id));
      notify(`Promo code ${p.code} deleted.`);
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not delete promo code.'), 'error');
    }
  }

  async function toggleSaleProduct(p, checked) {
    const prevVal = Boolean(p.onSalePage);
    onLocalProductUpdate({ ...p, onSalePage: checked });
    try {
      const res = await adminApi.put(`/products/${p._id}`, { onSalePage: checked });
      onLocalProductUpdate(res.data.product);
      notify(`${p.name} ${checked ? 'added to' : 'removed from'} Sale Page.`);
    } catch (err) {
      onLocalProductUpdate({ ...p, onSalePage: prevVal });
      notify(apiErrorMessage(err, 'Could not update sale selection.'), 'error');
    }
  }

  const filteredSaleProducts = useMemo(() => {
    const q = saleSearch.trim().toLowerCase();
    return products.filter((p) => !q || p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q));
  }, [products, saleSearch]);

  const inputClass = 'w-full rounded border border-outline-variant bg-surface px-3 py-2 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary';
  const labelClass = 'block font-label text-label-sm text-on-surface mb-1';

  return (
    <div className="space-y-gutter-lg" data-testid="sale-promo-panel">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-lg items-start">
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg space-y-3">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">Sale Timer &amp; Winter Snow</h2>
            <p className="font-body text-body-md text-on-surface-variant">Controls the shared countdown timer on /sale and snowfall effects.</p>
          </div>

          <div>
            <label className={labelClass}>Sale End Date &amp; Time</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="datetime-local"
                value={timerForm.saleEndAtLocal}
                onChange={(e) => setTimerForm({ ...timerForm, saleEndAtLocal: e.target.value })}
                data-testid="sale-end-datetime"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => saveTimerSettings({ saleEndAt: '' })}
                className="shrink-0 px-3 py-2 rounded border border-outline-variant font-label text-label-sm hover:border-primary"
              >
                Use Duration Timer
              </button>
            </div>
            <p className="font-body text-[13px] text-on-surface-variant mt-1">
              Leave blank to run a rolling countdown of {timerForm.saleDurationHours} hours.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => quickTimerPreset(24)} className="px-3 py-1.5 rounded bg-surface-container border border-outline-variant font-label text-label-sm hover:border-primary">End in 24h</button>
            <button type="button" onClick={() => quickTimerPreset(72)} className="px-3 py-1.5 rounded bg-surface-container border border-outline-variant font-label text-label-sm hover:border-primary">End in 3 Days</button>
            <button type="button" onClick={() => quickTimerPreset(168)} className="px-3 py-1.5 rounded bg-surface-container border border-outline-variant font-label text-label-sm hover:border-primary">End in 7 Days</button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Rolling Duration (hours)</label>
              <input
                type="number"
                min="1"
                value={timerForm.saleDurationHours}
                onChange={(e) => setTimerForm({ ...timerForm, saleDurationHours: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={timerForm.saleAutoExtend}
                onChange={(e) => setTimerForm({ ...timerForm, saleAutoExtend: e.target.checked })}
                className="rounded border-outline text-primary"
              />
              <span className="font-body text-body-md text-on-surface">Auto-extend timer in cycles when time runs out</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={timerForm.winterSnowEnabled}
                onChange={(e) => setTimerForm({ ...timerForm, winterSnowEnabled: e.target.checked })}
                data-testid="snow-toggle"
                className="rounded border-outline text-primary"
              />
              <span className="font-body text-body-md text-on-surface">Winter Snow Effect on Sale Page</span>
            </label>
          </div>

          <button
            type="button"
            onClick={() => saveTimerSettings()}
            disabled={savingTimer}
            data-testid="save-sale-settings"
            className="w-full py-2.5 rounded bg-primary text-on-primary font-body text-label-lg hover:bg-secondary disabled:opacity-50"
          >
            {savingTimer ? 'Saving...' : 'Save Timer & Snow Settings'}
          </button>
        </section>

        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg space-y-3">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">Gift vs Promo Benefit Option</h2>
            <p className="font-body text-body-md text-on-surface-variant">Decide whether customers can combine gifts &amp; promo codes or must choose one.</p>
          </div>

          <div className="space-y-2">
            <label className={`block p-3 rounded border cursor-pointer transition-colors ${giftForm.promoGiftMode === 'either' ? 'border-primary bg-primary-container/20' : 'border-outline-variant'}`}>
              <div className="flex items-start gap-2.5">
                <input
                  type="radio"
                  name="promoGiftMode"
                  value="either"
                  checked={giftForm.promoGiftMode === 'either'}
                  onChange={() => setGiftForm({ ...giftForm, promoGiftMode: 'either' })}
                  data-testid="promo-mode-either"
                  className="mt-1 text-primary"
                />
                <div>
                  <p className="font-label text-label-md text-on-surface">Gift OR Promo (Customer Chooses One)</p>
                  <p className="font-body text-body-md text-on-surface-variant">If a customer takes Free Gifts on 2+ pairs, promo discount is 0. Choosing a Promo Code removes free gifts.</p>
                </div>
              </div>
            </label>
            <label className={`block p-3 rounded border cursor-pointer transition-colors ${giftForm.promoGiftMode === 'both' ? 'border-primary bg-primary-container/20' : 'border-outline-variant'}`}>
              <div className="flex items-start gap-2.5">
                <input
                  type="radio"
                  name="promoGiftMode"
                  value="both"
                  checked={giftForm.promoGiftMode === 'both'}
                  onChange={() => setGiftForm({ ...giftForm, promoGiftMode: 'both' })}
                  data-testid="promo-mode-both"
                  className="mt-1 text-primary"
                />
                <div>
                  <p className="font-label text-label-md text-on-surface">Gift AND Promo Together (Stack Both)</p>
                  <p className="font-body text-body-md text-on-surface-variant">Eligible customers get Free Gifts AND the promo code discount on the same order.</p>
                </div>
              </div>
            </label>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={giftForm.giftEnabled}
              onChange={(e) => setGiftForm({ ...giftForm, giftEnabled: e.target.checked })}
              data-testid="gift-enabled-toggle"
              className="rounded border-outline text-primary"
            />
            <span className="font-body text-body-md text-on-surface">Free Gift Bundle Offer Enabled</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className={labelClass}>Min Pairs for Gift</label>
              <input type="number" min="1" value={giftForm.freeGiftPairsRequired} onChange={(e) => setGiftForm({ ...giftForm, freeGiftPairsRequired: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Main Promo Code</label>
              <input value={giftForm.promoCode} onChange={(e) => setGiftForm({ ...giftForm, promoCode: e.target.value.toUpperCase() })} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Main Promo %</label>
              <input type="number" min="0" max="100" value={giftForm.promoPercent} onChange={(e) => setGiftForm({ ...giftForm, promoPercent: e.target.value })} className={inputClass} />
            </div>
          </div>

          <button
            type="button"
            onClick={saveGiftSettings}
            disabled={savingGift}
            data-testid="save-gift-promo-settings"
            className="w-full py-2.5 rounded bg-primary text-on-primary font-body text-label-lg hover:bg-secondary disabled:opacity-50"
          >
            {savingGift ? 'Saving...' : 'Save Gift & Promo Rules'}
          </button>
        </section>
      </div>

      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg space-y-gutter-md" data-testid="promo-codes-section">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">Promo Code Generation &amp; Management</h2>
            <p className="font-body text-body-md text-on-surface-variant">Generate unique discount codes with one click or create custom codes.</p>
          </div>
          <button
            type="button"
            onClick={() => createPromo(false)}
            disabled={creatingPromo}
            data-testid="generate-promo-btn"
            className="px-gutter-md py-2.5 rounded bg-secondary-container text-on-secondary-container font-body text-label-lg hover:bg-secondary hover:text-on-primary transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
            Generate New Promo Code
          </button>
        </div>

        <div className="bg-surface-container-low border border-outline-variant rounded p-gutter-sm grid grid-cols-2 sm:grid-cols-7 gap-2 items-end">
          <div className="col-span-2 sm:col-span-1">
            <label className={labelClass}>Percent %</label>
            <input type="number" min="1" max="100" value={promoForm.percent} onChange={(e) => setPromoForm({ ...promoForm, percent: e.target.value })} className={inputClass} data-testid="new-promo-percent" />
          </div>
          <div className="col-span-2">
            <label className={labelClass}>Custom Code (optional)</label>
            <input value={promoForm.code} onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })} placeholder="Blank = auto code" className={inputClass} />
          </div>
          <div className="col-span-2">
            <label className={labelClass}>Label</label>
            <input value={promoForm.label} onChange={(e) => setPromoForm({ ...promoForm, label: e.target.value })} placeholder="Winter Special" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Max Uses</label>
            <input type="number" min="0" value={promoForm.maxUses} onChange={(e) => setPromoForm({ ...promoForm, maxUses: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Min Rs</label>
            <input type="number" min="0" value={promoForm.minSubtotal} onChange={(e) => setPromoForm({ ...promoForm, minSubtotal: e.target.value })} className={inputClass} />
          </div>
          <div className="col-span-2 sm:col-span-7 flex flex-wrap items-end gap-2 justify-between">
            <div>
              <label className={labelClass}>Expiry Date (optional)</label>
              <input type="date" value={promoForm.expiresAt} onChange={(e) => setPromoForm({ ...promoForm, expiresAt: e.target.value })} className={`${inputClass} w-auto`} />
            </div>
            <button
              type="button"
              onClick={() => createPromo(true)}
              disabled={creatingPromo}
              data-testid="create-promo-btn"
              className="px-gutter-md py-2 rounded bg-primary text-on-primary font-body text-label-lg hover:bg-secondary disabled:opacity-50"
            >
              Create Custom Promo
            </button>
          </div>
        </div>

        {promosLoading ? (
          <p className="font-body text-body-md text-on-surface-variant">Loading promo codes...</p>
        ) : promos.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant">No promo codes yet — generate one above.</p>
        ) : (
          <div className="space-y-2">
            {promos.map((p) => {
              const d = getPromoDraft(p);
              return (
                <div key={p._id} className="border border-outline-variant rounded p-3 bg-surface space-y-2" data-testid={`promo-row-${p.code}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-label text-headline-sm text-primary">{p.code}</span>
                      <span className="font-label text-label-sm text-on-surface-variant">Used: {p.usedCount || 0}{p.maxUses > 0 ? `/${p.maxUses}` : ''}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 font-label text-label-sm cursor-pointer">
                        <input type="checkbox" checked={p.active} onChange={(e) => updatePromo(p, { active: e.target.checked })} className="rounded border-outline text-primary" />
                        Active
                      </label>
                      <button type="button" onClick={() => deletePromo(p)} className="font-label text-label-sm text-error hover:underline px-2">
                        Delete
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
                    <div>
                      <label className={labelClass}>Percent %</label>
                      <input type="number" min="1" max="100" value={d.percent} onChange={(e) => setPromoDraft(p, 'percent', e.target.value)} className={inputClass} />
                    </div>
                    <div className="col-span-1">
                      <label className={labelClass}>Label</label>
                      <input value={d.label} onChange={(e) => setPromoDraft(p, 'label', e.target.value)} className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Max Uses</label>
                      <input type="number" min="0" value={d.maxUses} onChange={(e) => setPromoDraft(p, 'maxUses', e.target.value)} className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Min Subtotal</label>
                      <input type="number" min="0" value={d.minSubtotal} onChange={(e) => setPromoDraft(p, 'minSubtotal', e.target.value)} className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Expires</label>
                      <input type="date" value={d.expiresAt} onChange={(e) => setPromoDraft(p, 'expiresAt', e.target.value)} className={inputClass} />
                    </div>
                    <button type="button" onClick={() => savePromoEdits(p)} className="py-2 px-3 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-secondary">
                      Save
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg space-y-3" data-testid="sale-products-selector">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">Choose Sale Products ({products.filter((p) => p.onSalePage).length} selected)</h2>
            <p className="font-body text-body-md text-on-surface-variant">Select which products appear on the /sale page. Set Compare Price higher than Price to show a % OFF badge.</p>
          </div>
          <input
            value={saleSearch}
            onChange={(e) => setSaleSearch(e.target.value)}
            placeholder="Search products..."
            className="rounded border border-outline-variant bg-surface px-3 py-2 font-body text-body-md"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {filteredSaleProducts.map((p) => (
            <label key={p.sku} className={`flex items-center gap-3 p-2.5 rounded border cursor-pointer transition-colors ${p.onSalePage ? 'border-primary bg-primary-container/20' : 'border-outline-variant bg-surface'}`}>
              <input
                type="checkbox"
                checked={Boolean(p.onSalePage)}
                onChange={(e) => toggleSaleProduct(p, e.target.checked)}
                data-testid={`sale-product-checkbox-${p.sku}`}
                className="rounded border-outline text-primary"
              />
              {p.images?.[0] && <img src={p.images[0]} alt="" className="w-11 h-11 rounded object-cover bg-surface-container shrink-0" />}
              <div className="min-w-0 flex-1">
                <p className="font-title text-body-md text-on-surface truncate">{p.name}</p>
                <p className="font-label text-label-sm text-on-surface-variant">
                  {formatRs(p.price)} {p.comparePrice > p.price ? `(was ${formatRs(p.comparePrice)})` : ''}
                </p>
              </div>
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}
