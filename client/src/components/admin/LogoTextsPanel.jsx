import React, { useCallback, useEffect, useRef, useState } from 'react';
import { adminApi, apiErrorMessage } from '../../api/client';
import { useStore, DEFAULT_TEXTS } from '../../context/StoreContext';

const TEXT_LABELS = {
  promoBarLeft: 'Top Promo Bar — Left Text',
  promoBarRight: 'Top Promo Bar — Right Text',
  footerAbout: 'Footer About Us Paragraph',
  saleBadge: 'Sale Page Top Badge Text',
  saleTitle: 'Sale Page Main Heading',
  saleSubtitle: 'Sale Page Subtitle',
  saleBonusText: 'Sale Page Gift Banner Strip Text',
  mensTitle: 'Mens Page Heading (/men)',
  mensSubtitle: 'Mens Page Subtitle',
  ladiesTitle: 'Ladies Page Heading (/women)',
  ladiesSubtitle: 'Ladies Page Subtitle',
  kidsTitle: 'Kids Page Heading (/kids)',
  kidsSubtitle: 'Kids Page Subtitle',
  giftPageTitle: 'Gifts Page Main Heading (/gifts)',
  giftPageSubtitle: 'Gifts Page Subtitle',
  bestSellersTitle: 'Home Best Sellers Heading',
  bestSellersSub: 'Home Best Sellers Subtitle',
};

const LONG_TEXT_KEYS = ['promoBarLeft', 'promoBarRight', 'footerAbout', 'saleSubtitle', 'saleBonusText', 'mensSubtitle', 'ladiesSubtitle', 'kidsSubtitle', 'giftPageSubtitle', 'bestSellersSub'];

export default function LogoTextsPanel({ notify }) {
  const { applyLocalSettings, refreshSettings } = useStore();
  const [form, setForm] = useState(null);
  const [textDefaults, setTextDefaults] = useState(DEFAULT_TEXTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState('');
  const [error, setError] = useState('');
  const iconFileRef = useRef(null);
  const fullFileRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.get('/settings');
      const s = res.data.settings || {};
      setTextDefaults(res.data.textDefaults || DEFAULT_TEXTS);
      setForm({
        storeName: s.storeName || '',
        storeSlogan: s.storeSlogan || '',
        logoIcon: s.logoIcon || '/logo/logo-icon.png',
        logoFull: s.logoFull || '/logo/logo-full.png',
        storePhone: s.storePhone || '',
        storeWhatsApp: s.storeWhatsApp || '',
        storeEmail: s.storeEmail || '',
        storeAddress: s.storeAddress || '',
        jazzcashNumber: s.jazzcashNumber || '',
        jazzcashTitle: s.jazzcashTitle || '',
        easypaisaNumber: s.easypaisaNumber || '',
        easypaisaTitle: s.easypaisaTitle || '',
        deliveryFee: String(s.deliveryFee ?? 350),
        freeShippingThreshold: String(s.freeShippingThreshold ?? 15000),
        freeGiftBoxThreshold: String(s.freeGiftBoxThreshold ?? 20000),
        giftCardAmounts: Array.isArray(s.giftCardAmounts) ? s.giftCardAmounts.join(', ') : '5000, 10000, 15000, 25000',
        texts: { ...DEFAULT_TEXTS, ...(s.texts || {}) },
      });
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load store settings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleLogoUpload(slot, e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingSlot(slot);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await adminApi.post('/upload', fd);
      setForm((prev) => ({ ...prev, [slot]: res.data.url }));
      notify('Logo uploaded! Click "Save Logo, Details & Texts" to apply on the store.');
    } catch (err) {
      notify(apiErrorMessage(err, 'Logo upload failed.'), 'error');
    } finally {
      setUploadingSlot('');
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const amounts = String(form.giftCardAmounts || '')
        .split(',')
        .map((n) => Number(n.trim()))
        .filter((n) => Number.isFinite(n) && n > 0);

      const payload = {
        storeName: form.storeName.trim(),
        storeSlogan: form.storeSlogan.trim(),
        logoIcon: form.logoIcon.trim(),
        logoFull: form.logoFull.trim(),
        storePhone: form.storePhone.trim(),
        storeWhatsApp: form.storeWhatsApp.trim(),
        storeEmail: form.storeEmail.trim(),
        storeAddress: form.storeAddress.trim(),
        jazzcashNumber: form.jazzcashNumber.trim(),
        jazzcashTitle: form.jazzcashTitle.trim(),
        easypaisaNumber: form.easypaisaNumber.trim(),
        easypaisaTitle: form.easypaisaTitle.trim(),
        deliveryFee: Number(form.deliveryFee || 0),
        freeShippingThreshold: Number(form.freeShippingThreshold || 0),
        freeGiftBoxThreshold: Number(form.freeGiftBoxThreshold || 0),
        giftCardAmounts: amounts.length ? amounts : [5000, 10000, 15000, 25000],
        texts: form.texts,
      };
      const res = await adminApi.put('/settings', payload);
      applyLocalSettings(res.data.settings);
      await refreshSettings();
      notify('Logo, store details and texts saved — live on storefront now!');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save settings.'));
    } finally {
      setSaving(false);
    }
  }

  if (loading || !form) {
    return <div className="bg-surface-container-lowest border border-outline-variant rounded p-8 text-center text-on-surface-variant">Loading store settings...</div>;
  }

  const inputClass = 'w-full rounded border border-outline-variant bg-surface px-3 py-2 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary';
  const labelClass = 'block font-label text-label-sm text-on-surface mb-1';

  const textEntries = Object.keys(DEFAULT_TEXTS).map((key) => ({ key, label: TEXT_LABELS[key] || key }));

  return (
    <form onSubmit={handleSave} className="space-y-gutter-lg" data-testid="logo-texts-panel">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-md sticky top-0 z-20 shadow-sm flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-headline text-headline-md text-on-surface">Logo, Store Details &amp; All Website Texts</h2>
          <p className="font-body text-body-md text-on-surface-variant">Every change applies immediately across Header, Footer, Home, Mens, Ladies, Kids, Sale, Gifts &amp; Checkout after saving.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={load} disabled={saving} className="px-3 py-2 rounded border border-outline-variant font-label text-label-md">Reset Unsaved</button>
          <button type="submit" disabled={saving} data-testid="save-logo-texts-btn" className="px-gutter-lg py-2 rounded bg-primary text-on-primary font-body text-label-lg hover:bg-secondary disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Logo, Details & Texts'}
          </button>
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-error rounded p-gutter-sm font-body text-body-md">{error}</div>}

      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg space-y-4">
        <h3 className="font-headline text-title-lg text-on-surface border-b border-outline-variant pb-2">Store Logos</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {[
            { slot: 'logoIcon', title: 'Header Icon Logo (next to store name)', refObj: iconFileRef, def: '/logo/logo-icon.png', testId: 'logo-icon-file' },
            { slot: 'logoFull', title: 'Full Logo (Footer & Checkout)', refObj: fullFileRef, def: '/logo/logo-full.png', testId: 'logo-full-file' },
          ].map((l) => (
            <div key={l.slot} className="border border-outline-variant rounded p-gutter-sm space-y-2 bg-surface">
              <p className="font-label text-label-md text-on-surface">{l.title}</p>
              <div className="h-24 bg-surface-container-low rounded border border-outline-variant flex items-center justify-center p-2">
                <img src={form[l.slot]} alt={l.title} className="max-h-full max-w-full object-contain" />
              </div>
              <input value={form[l.slot]} onChange={(e) => setForm({ ...form, [l.slot]: e.target.value })} className={`${inputClass} font-label text-label-sm`} data-testid={`${l.slot}-input`} />
              <div className="flex flex-wrap gap-2">
                <input ref={l.refObj} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => handleLogoUpload(l.slot, e)} data-testid={l.testId} className="hidden" />
                <button type="button" onClick={() => l.refObj.current?.click()} disabled={Boolean(uploadingSlot)} className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-secondary disabled:opacity-50">
                  {uploadingSlot === l.slot ? 'Uploading...' : 'Upload Logo File'}
                </button>
                <button type="button" onClick={() => setForm({ ...form, [l.slot]: l.def })} className="px-3 py-1.5 rounded border border-outline-variant font-label text-label-sm">
                  Use Original Logo
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg space-y-3">
        <h3 className="font-headline text-title-lg text-on-surface border-b border-outline-variant pb-2">Store Name, Contact &amp; Wallet Numbers</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            ['storeName', 'Store Name'],
            ['storeSlogan', 'Store Slogan'],
            ['storePhone', 'Phone Number'],
            ['storeWhatsApp', 'WhatsApp Number (92...)'],
            ['storeEmail', 'Contact Email'],
            ['storeAddress', 'Store Address'],
            ['jazzcashNumber', 'JazzCash Number'],
            ['jazzcashTitle', 'JazzCash Account Title'],
            ['easypaisaNumber', 'EasyPaisa Number'],
            ['easypaisaTitle', 'EasyPaisa Account Title'],
          ].map(([key, label]) => (
            <div key={key}>
              <label className={labelClass}>{label}</label>
              <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={inputClass} data-testid={`setting-${key}`} />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
          <div>
            <label className={labelClass}>Delivery Fee (Rs)</label>
            <input type="number" min="0" value={form.deliveryFee} onChange={(e) => setForm({ ...form, deliveryFee: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Free Shipping Above (Rs)</label>
            <input type="number" min="0" value={form.freeShippingThreshold} onChange={(e) => setForm({ ...form, freeShippingThreshold: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Gift Box Threshold (Rs)</label>
            <input type="number" min="0" value={form.freeGiftBoxThreshold} onChange={(e) => setForm({ ...form, freeGiftBoxThreshold: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>E-Gift Card Amounts (comma)</label>
            <input value={form.giftCardAmounts} onChange={(e) => setForm({ ...form, giftCardAmounts: e.target.value })} className={inputClass} />
          </div>
        </div>
      </section>

      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-2">
          <h3 className="font-headline text-title-lg text-on-surface">Edit All Page Texts &amp; Headings</h3>
          <button
            type="button"
            onClick={() => setForm({ ...form, texts: { ...(textDefaults || DEFAULT_TEXTS) } })}
            className="px-3 py-1.5 rounded border border-outline-variant font-label text-label-sm hover:border-primary"
          >
            Reset All Texts to Default
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {textEntries.map(({ key, label }) =>
            LONG_TEXT_KEYS.includes(key) ? (
              <div key={key}>
                <label className={labelClass}>{label}</label>
                <textarea rows={2} value={form.texts[key] ?? ''} onChange={(e) => setForm({ ...form, texts: { ...form.texts, [key]: e.target.value } })} className={inputClass} data-testid={`text-input-${key}`} />
              </div>
            ) : (
              <div key={key}>
                <label className={labelClass}>{label}</label>
                <input value={form.texts[key] ?? ''} onChange={(e) => setForm({ ...form, texts: { ...form.texts, [key]: e.target.value } })} className={inputClass} data-testid={`text-input-${key}`} />
              </div>
            )
          )}
        </div>
      </section>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="px-gutter-xl py-3 rounded bg-primary text-on-primary font-body text-label-lg hover:bg-secondary disabled:opacity-50">
          {saving ? 'Saving...' : 'Save Logo, Details & Texts'}
        </button>
      </div>
    </form>
  );
}
