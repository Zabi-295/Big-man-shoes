import React, { useEffect, useMemo, useState } from 'react';
import { adminApi, apiErrorMessage } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import { ORDER_STATUSES, formatRs } from '../../utils/format';
import { AUDIENCE_LABELS } from '../../utils/sizes';

export default function ManualOrderModal({ products, onClose, onCreated }) {
  const { settings } = useStore();
  const activeProducts = useMemo(() => products.filter((p) => p.isActive !== false), [products]);
  const [customer, setCustomer] = useState({ fullName: '', phone: '', email: '', address: '', city: '', notes: '' });
  const [sku, setSku] = useState(activeProducts[0]?.sku || '');
  const selectedProduct = useMemo(() => activeProducts.find((p) => p.sku === sku) || null, [activeProducts, sku]);
  const [size, setSize] = useState(selectedProduct?.sizes?.[0] || '');

  useEffect(() => {
    if (!activeProducts.length) return;
    if (!activeProducts.some((p) => p.sku === sku)) {
      const first = activeProducts[0];
      setSku(first.sku);
      setSize(first.sizes?.[0] || '');
    }
  }, [activeProducts, sku]);
  const [qty, setQty] = useState('1');
  const [giftAmount, setGiftAmount] = useState(String(settings.giftCardAmounts?.[0] || 5000));
  const [lines, setLines] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [status, setStatus] = useState('Confirmed');
  const [promoCode, setPromoCode] = useState('');
  const [benefitChoice, setBenefitChoice] = useState('gift');
  const [giftNote, setGiftNote] = useState('');
  const [shippingFeeOverride, setShippingFeeOverride] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function selectProduct(nextSku) {
    setSku(nextSku);
    const prod = activeProducts.find((p) => p.sku === nextSku);
    setSize(prod?.sizes?.[0] || '');
  }

  function addShoeLine() {
    if (!selectedProduct) return;
    const q = Math.max(1, Number(qty) || 1);
    setLines((prev) => [
      ...prev,
      {
        key: `${selectedProduct.sku}-${size}-${Date.now()}`,
        sku: selectedProduct.sku,
        name: selectedProduct.name,
        price: Number(selectedProduct.price),
        image: selectedProduct.images?.[0] || '',
        size: size || selectedProduct.sizes?.[0] || '',

        qty: q,
        isGiftCard: false,
      },
    ]);
  }

  function addEGiftLine() {
    const amount = Number(giftAmount) || 5000;
    setLines((prev) => [
      ...prev,
      {
        key: `egift-${amount}-${Date.now()}`,
        sku: `egift-${amount}`,
        name: `Big Man Shoes E-Gift Card (${formatRs(amount)})`,
        price: amount,
        image: '/images/gift-box.jpg',
        size: 'Digital',
        width: 'E-Delivery',
        qty: 1,
        isGiftCard: true,
      },
    ]);
  }

  function removeLine(key) {
    setLines((prev) => prev.filter((l) => l.key !== key));
  }

  function changeLineQty(key, delta) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, qty: Math.max(1, l.qty + delta) } : l)));
  }

  const estimatedSubtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const shoePairs = lines.filter((l) => !l.isGiftCard).reduce((sum, l) => sum + l.qty, 0);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!lines.length) {
      setError('Please add at least one shoe or E-Gift Card item to the order.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        customer: {
          fullName: customer.fullName.trim(),
          phone: customer.phone.trim(),
          email: customer.email.trim(),
          address: customer.address.trim(),
          city: customer.city.trim(),
          notes: customer.notes.trim(),
        },
        items: lines.map((l) => ({ sku: l.sku, qty: l.qty, size: l.size, isGiftCard: l.isGiftCard })),
        paymentMethod,
        paymentDetails: { senderNumber: senderNumber.trim(), transactionId: transactionId.trim() },
        promoCode: promoCode.trim() || undefined,
        benefitChoice,
        giftNote: giftNote.trim(),
        status,
        source: 'manual',
      };
      if (paymentStatus) payload.paymentStatus = paymentStatus;
      if (shippingFeeOverride !== '') payload.shippingFeeOverride = Number(shippingFeeOverride);
      const res = await adminApi.post('/orders/manual', payload);
      onCreated(res.data.order);
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not create manual order.'));
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    'w-full rounded border border-outline-variant bg-surface px-3 py-2 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary';
  const labelClass = 'block font-label text-label-sm text-on-surface mb-1';

  return (
    <div className="fixed inset-0 z-[80] bg-black/50 overflow-y-auto p-gutter-sm sm:p-gutter-lg" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <div className="max-w-4xl mx-auto bg-surface-container-lowest rounded-lg border border-outline-variant shadow-2xl my-gutter-md">
        <form onSubmit={handleSubmit}>
          <div className="sticky top-0 z-10 bg-surface-container-lowest border-b border-outline-variant px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm rounded-t-lg">
            <div>
              <span className="font-label text-label-sm text-primary">MANUAL ORDER ENTRY</span>
              <h2 className="font-headline text-headline-sm text-on-surface">Create Customer / Phone / Walk-in Order</h2>
            </div>
            <button type="button" onClick={onClose} className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center" aria-label="Close manual order">
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          <div className="p-gutter-lg space-y-gutter-lg">
            {error && <div className="bg-red-50 border border-red-200 text-error rounded p-gutter-sm font-body text-body-md">{error}</div>}

            <section className="space-y-3">
              <h3 className="font-headline text-title-lg text-on-surface">1. Customer Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <div>
                  <label className={labelClass}>Full Name *</label>
                  <input required value={customer.fullName} onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })} className={inputClass} data-testid="manual-customer-name" />
                </div>
                <div>
                  <label className={labelClass}>Phone Number *</label>
                  <input required value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} placeholder="03XX-XXXXXXX" className={inputClass} data-testid="manual-customer-phone" />
                </div>
                <div>
                  <label className={labelClass}>City *</label>
                  <input required value={customer.city} onChange={(e) => setCustomer({ ...customer, city: e.target.value })} className={inputClass} data-testid="manual-customer-city" />
                </div>
                <div>
                  <label className={labelClass}>Email (optional)</label>
                  <input type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} className={inputClass} />
                </div>
              </div>
              <div>
                <label className={labelClass}>Delivery Address *</label>
                <input required value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} className={inputClass} data-testid="manual-customer-address" />
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="font-headline text-title-lg text-on-surface">2. Add Products &amp; Sizes</h3>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end bg-surface-container-low p-gutter-sm rounded border border-outline-variant">
                <div className="sm:col-span-6">
                  <label className={labelClass}>Product</label>
                  <select value={sku} onChange={(e) => selectProduct(e.target.value)} className={inputClass}>
                    {activeProducts.map((p) => (
                      <option key={p.sku} value={p.sku}>[{AUDIENCE_LABELS[p.audience] || 'Men'}] {p.name} — {formatRs(p.price)}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className={labelClass}>Size</label>
                  <select value={size} onChange={(e) => setSize(e.target.value)} className={inputClass}>
                    {(selectedProduct?.sizes || []).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 flex gap-1">
                  <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} aria-label="Quantity" className={`${inputClass} w-14 px-2`} />
                  <button type="button" onClick={addShoeLine} className="px-3 py-2 rounded bg-primary text-on-primary font-label text-label-sm whitespace-nowrap" data-testid="manual-add-item-btn">
                    Add
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <label className={labelClass}>Or add E-Gift Card</label>
                  <select value={giftAmount} onChange={(e) => setGiftAmount(e.target.value)} className={inputClass}>
                    {(settings.giftCardAmounts || [5000, 10000, 15000, 25000]).map((a) => (
                      <option key={a} value={a}>{formatRs(a)}</option>
                    ))}
                  </select>
                </div>
                <button type="button" onClick={addEGiftLine} className="px-3 py-2 rounded border border-primary text-primary font-label text-label-sm hover:bg-primary hover:text-on-primary">
                  Add E-Gift Card
                </button>
              </div>

              {lines.length > 0 && (
                <div className="border border-outline-variant rounded divide-y divide-outline-variant" data-testid="manual-lines-list">
                  {lines.map((l) => (
                    <div key={l.key} className="p-2.5 flex flex-wrap items-center gap-2 justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="font-title text-body-md text-on-surface">{l.name}</p>
                        <p className="font-label text-label-sm text-on-surface-variant">
                          {l.isGiftCard ? 'E-Gift Card' : l.size} • {formatRs(l.price)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => changeLineQty(l.key, -1)} className="w-7 h-7 rounded border border-outline-variant">-</button>
                        <span className="w-8 text-center font-label text-label-md">{l.qty}</span>
                        <button type="button" onClick={() => changeLineQty(l.key, 1)} className="w-7 h-7 rounded border border-outline-variant">+</button>
                        <button type="button" onClick={() => removeLine(l.key)} className="ml-2 text-error font-label text-label-sm">Remove</button>
                      </div>
                    </div>
                  ))}
                  <div className="p-2.5 bg-surface-container-low flex flex-wrap justify-between font-label text-label-md">
                    <span>{shoePairs} shoe pairs</span>
                    <span>Estimated item value: {formatRs(estimatedSubtotal)}</span>
                  </div>
                </div>
              )}
            </section>

            <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              <div>
                <label className={labelClass}>Payment Method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className={inputClass}>
                  <option value="cod">Cash on Delivery</option>
                  <option value="jazzcash">JazzCash</option>
                  <option value="easypaisa">EasyPaisa</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Order Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Payment Status (optional)</label>
                <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className={inputClass}>
                  <option value="">Auto</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="pending_verification">Pending Verification</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
              {paymentMethod !== 'cod' && (
                <>
                  <div>
                    <label className={labelClass}>Sender Number *</label>
                    <input required value={senderNumber} onChange={(e) => setSenderNumber(e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Transaction ID (TID) *</label>
                    <input required value={transactionId} onChange={(e) => setTransactionId(e.target.value)} className={inputClass} />
                  </div>
                </>
              )}
            </section>

            <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              <div>
                <label className={labelClass}>Promo Code (optional)</label>
                <input value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder="PRIDE20" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Benefit Preference</label>
                <select value={benefitChoice} onChange={(e) => setBenefitChoice(e.target.value)} className={inputClass}>
                  <option value="gift">Gift (Free Gifts when eligible)</option>
                  <option value="promo">Promo (Discount over gifts)</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Shipping Fee Override (Rs)</label>
                <input type="number" min="0" value={shippingFeeOverride} onChange={(e) => setShippingFeeOverride(e.target.value)} placeholder="Auto" className={inputClass} />
              </div>
              <div className="sm:col-span-3">
                <label className={labelClass}>Gift Note / Admin Note</label>
                <input value={giftNote} onChange={(e) => setGiftNote(e.target.value)} placeholder="Optional gift message for the parcel" className={inputClass} />
              </div>
            </section>

            <p className="font-body text-body-md text-on-surface-variant">
              Server applies current product prices, gift vs promo rules, delivery fees and deducts stock (unless status is Cancelled).
            </p>
          </div>

          <div className="border-t border-outline-variant px-gutter-lg py-gutter-md flex flex-wrap justify-end gap-2">
            <button type="button" onClick={onClose} className="px-gutter-md py-2 rounded border border-outline-variant font-body text-label-lg">Cancel</button>
            <button type="submit" disabled={saving} className="px-gutter-lg py-2 rounded bg-primary text-on-primary font-body text-label-lg hover:bg-secondary disabled:opacity-50" data-testid="manual-submit-btn">
              {saving ? 'Creating Order...' : 'Create Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
