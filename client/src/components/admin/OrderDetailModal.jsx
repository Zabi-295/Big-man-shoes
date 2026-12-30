import React, { useEffect, useState } from 'react';
import { adminApi, apiErrorMessage } from '../../api/client';
import { ORDER_STATUSES, formatDate, formatRs, paymentMethodLabel, paymentStatusLabel, statusBadgeClass } from '../../utils/format';

export default function OrderDetailModal({ order, onClose, onUpdated }) {
  const [status, setStatus] = useState(order.status);
  const [paymentStatus, setPaymentStatus] = useState(order.paymentStatus);
  const [note, setNote] = useState('');
  const [giftBoxIncluded, setGiftBoxIncluded] = useState(Boolean(order.giftBoxIncluded));
  const [giftNote, setGiftNote] = useState(order.giftNote || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  const isWallet = order.paymentMethod === 'jazzcash' || order.paymentMethod === 'easypaisa';
  const dirty =
    status !== order.status ||
    paymentStatus !== order.paymentStatus ||
    giftBoxIncluded !== Boolean(order.giftBoxIncluded) ||
    giftNote !== (order.giftNote || '') ||
    note.trim().length > 0;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [saving, onClose]);

  function copyValue(text, label) {
    navigator.clipboard?.writeText(text || '');
    setCopied(label);
    setTimeout(() => setCopied(''), 1800);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await adminApi.put(`/orders/${order._id}`, {
        status,
        paymentStatus,
        note: note.trim(),
        giftBoxIncluded,
        giftNote: giftNote.trim(),
      });
      onUpdated(res.data.order);
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update order.'));
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    'w-full rounded border border-outline-variant bg-surface px-3 py-2.5 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary';

  return (
    <div className="fixed inset-0 z-[80] bg-black/50 overflow-y-auto p-gutter-sm sm:p-gutter-lg" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <div className="max-w-4xl mx-auto bg-surface-container-lowest rounded-lg border border-outline-variant shadow-2xl overflow-hidden my-gutter-md">
        <div className="bg-surface-container-lowest border-b border-outline-variant px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <div className="flex items-center gap-gutter-sm flex-wrap">
              <h2 className="font-label text-headline-sm text-primary">{order.orderNumber}</h2>
              <span className={`px-2.5 py-0.5 rounded-full border font-label text-label-sm ${statusBadgeClass(order.status)}`}>{order.status}</span>
            </div>
            <p className="font-body text-body-md text-on-surface-variant mt-1">Placed {formatDate(order.createdAt)}</p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button type="button" onClick={handleSave} disabled={saving || !dirty} className="px-gutter-lg py-2 rounded bg-primary text-on-primary font-body text-label-lg hover:bg-secondary transition-colors disabled:opacity-50">
              {saving ? 'Saving...' : dirty ? 'Save Updates' : 'Saved'}
            </button>
            <button type="button" onClick={onClose} aria-label="Close order details" className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container-low">
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        <div className="p-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            <section className="border border-outline-variant rounded overflow-hidden">
              <div className="bg-surface-container-low px-gutter-md py-2.5 font-headline text-title-md text-on-surface border-b border-outline-variant">
                Items ({order.items.length})
              </div>
              <div className="divide-y divide-outline-variant">
                {order.items.map((item, idx) => (
                  <div key={`${item.sku}-${idx}`} className={`p-gutter-md flex items-center gap-gutter-sm ${item.isFreeGift ? 'bg-secondary-container/20' : ''}`}>
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className={`w-14 h-14 rounded bg-surface-container-low shrink-0 ${item.isFreeGift ? 'object-contain bg-white' : 'object-cover'}`}
                      />
                    ) : (
                      <div className="w-14 h-14 rounded bg-surface-container-low flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-on-surface-variant">redeem</span>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.isFreeGift && (
                          <span className="bg-primary text-on-primary px-1.5 py-0.5 rounded font-label text-[10px] uppercase">FREE GIFT</span>
                        )}
                        <p className="font-title text-body-md font-semibold text-on-surface">{item.name}</p>
                      </div>
                    <p className="font-label text-label-sm text-on-surface-variant">
                      {item.isGiftCard ? `${item.size} A� ${item.width}` : item.size} A� SKU: {item.sku}
                    </p>
                    </div>
                    <div className="text-right shrink-0">
                      {item.isFreeGift ? (
                        <p className="font-label text-label-md text-success font-bold">FREE</p>
                      ) : (
                        <p className="font-label text-label-md text-primary tabular-nums">{formatRs(item.price * item.qty)}</p>
                      )}
                      <p className="font-label text-label-sm text-on-surface-variant">× {item.qty}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="bg-surface-container-low px-gutter-md py-gutter-sm space-y-1 border-t border-outline-variant">
                <div className="flex justify-between font-body text-body-md">
                  <span className="text-on-surface-variant">Subtotal</span>
                  <span className="tabular-nums">{formatRs(order.subtotal)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between font-body text-body-md text-success">
                    <span>Discount {order.promoCode ? `(${order.promoCode})` : ''}</span>
                    <span className="tabular-nums">-{formatRs(order.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-body text-body-md">
                  <span className="text-on-surface-variant">Shipping</span>
                  <span className="tabular-nums">{order.shippingFee === 0 ? 'FREE' : formatRs(order.shippingFee)}</span>
                </div>
                <div className="flex justify-between font-title text-title-lg text-primary pt-1 border-t border-outline-variant">
                  <span>Total</span>
                  <span className="font-label tabular-nums">{formatRs(order.total)}</span>
                </div>
              </div>
            </section>

            {order.giftBoxIncluded && (
              <div className="bg-secondary-container/40 text-on-secondary-container rounded p-gutter-sm space-y-1 font-label text-label-sm">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">featured_seasonal_and_gifts</span>
                  <span>Free Gift Trio included · Benefit: {order.benefitChoice === 'gift' ? 'Free Gifts' : 'Promo Discount'}</span>
                </div>
                {order.giftNote && <p className="font-body text-body-md pl-7">Gift note: {order.giftNote}</p>}
              </div>
            )}

            <section className="border border-outline-variant rounded p-gutter-md space-y-2">
              <h3 className="font-headline text-title-md text-on-surface mb-2">Shipping Details</h3>
              <p className="font-title text-body-lg text-on-surface">{order.customer.fullName}</p>
              <p className="font-body text-body-md text-on-surface-variant">
                {order.customer.address}, {order.customer.city} {order.customer.postalCode}
              </p>
              <div className="flex flex-wrap items-center gap-gutter-md pt-1">
                <button type="button" onClick={() => copyValue(order.customer.phone, 'phone')} className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline">
                  <span className="material-symbols-outlined text-[16px]">call</span>
                  {order.customer.phone} {copied === 'phone' && '(copied)'}
                </button>
                {order.customer.email && <span className="font-body text-body-md text-on-surface-variant">{order.customer.email}</span>}
              </div>
              {order.customer.notes && (
                <p className="font-body text-body-md bg-surface-container-low rounded p-2 text-on-surface mt-2">
                  <strong>Note:</strong> {order.customer.notes}
                </p>
              )}
            </section>

            <section className="border border-outline-variant rounded p-gutter-md space-y-3">
              <h3 className="font-headline text-title-md text-on-surface">Payment Verification</h3>
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-md text-on-surface">Method: <strong>{paymentMethodLabel(order.paymentMethod)}</strong></span>
                <span className={`px-2.5 py-1 rounded font-label text-label-sm ${order.paymentStatus === 'paid' ? 'bg-green-100 text-success' : order.paymentStatus === 'pending_verification' ? 'bg-amber-100 text-warning' : 'bg-surface-container text-on-surface-variant'}`}>
                  {paymentStatusLabel(order.paymentStatus)}
                </span>
              </div>

              {isWallet && (
                <div className="bg-surface-container-low rounded p-gutter-sm space-y-1.5 text-body-md">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-on-surface-variant">Sender Number:</span>
                    <button type="button" onClick={() => copyValue(order.paymentDetails?.senderNumber, 'sender')} className="font-label text-label-md text-on-surface hover:text-primary">
                      {order.paymentDetails?.senderNumber || '—'} {copied === 'sender' && '(copied)'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-on-surface-variant">Transaction ID (TID):</span>
                    <button type="button" onClick={() => copyValue(order.paymentDetails?.transactionId, 'tid')} className="font-label text-label-md text-primary bg-primary-container/40 px-2 py-0.5 rounded">
                      {order.paymentDetails?.transactionId || '—'} {copied === 'tid' && '(copied)'}
                    </button>
                  </div>
                  <p className="font-body text-[13px] text-on-surface-variant pt-1">
                    Verify this TID in your {paymentMethodLabel(order.paymentMethod)} account for exactly {formatRs(order.total)} before setting payment to Paid and dispatching.
                  </p>
                </div>
              )}
            </section>

            {(order.statusHistory || []).length > 0 && (
              <section className="border border-outline-variant rounded p-gutter-md">
                <h3 className="font-headline text-title-md text-on-surface mb-3">Status Timeline</h3>
                <ul className="space-y-3 border-l-2 border-outline-variant ml-2 pl-4">
                  {[...order.statusHistory].reverse().map((h, idx) => (
                    <li key={idx} className="relative">
                      <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-primary" />
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-label text-label-md text-on-surface">{h.status}</span>
                        <span className="font-label text-label-sm text-on-surface-variant">{formatDate(h.at)}</span>
                      </div>
                      {h.note && <p className="font-body text-body-md text-on-surface-variant mt-0.5">{h.note}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <div className="lg:col-span-5">
            <form onSubmit={handleSave} className="bg-surface-container-low border border-outline-variant rounded p-gutter-md flex flex-col gap-gutter-md lg:sticky lg:top-4">
              <h3 className="font-headline text-title-lg text-on-surface">Update Order</h3>

              <div>
                <label className="block font-label text-label-sm text-on-surface mb-1.5">Order Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-label text-label-sm text-on-surface mb-1.5">Payment Status</label>
                <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className={inputClass}>
                  <option value="unpaid">Unpaid {order.paymentMethod === 'cod' ? '(COD on delivery)' : ''}</option>
                  <option value="pending_verification">Pending Verification</option>
                  <option value="paid">Paid (verified)</option>
                </select>
              </div>

              <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-sm space-y-2.5">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={giftBoxIncluded}
                    onChange={(e) => setGiftBoxIncluded(e.target.checked)}
                    data-testid="order-gift-toggle"
                    className="rounded border-outline text-primary focus:ring-primary"
                  />
                  <span className="font-label text-label-md text-on-surface">Free Gift Trio Included</span>
                </label>
                <div>
                  <label className="block font-label text-label-sm text-on-surface mb-1">Gift Note / Packing Instructions</label>
                  <textarea
                    rows={2}
                    value={giftNote}
                    onChange={(e) => setGiftNote(e.target.value)}
                    data-testid="order-gift-note"
                    placeholder="e.g. Happy Birthday card included, wrap in gold paper"
                    className={inputClass}
                    maxLength={300}
                  />
                </div>
              </div>

              <div>
                <label className="block font-label text-label-sm text-on-surface mb-1.5">Status Note (optional — shown on tracking)</label>
                <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Payment verified via JazzCash, handed to courier TCS #12345" className={inputClass} maxLength={300} />
              </div>

              {status === 'Cancelled' && order.status !== 'Cancelled' && (
                <div className="bg-red-50 border border-red-200 text-error rounded p-2.5 font-body text-body-md">
                  Setting status to Cancelled will return the ordered quantities back into inventory stock.
                </div>
              )}

              {status !== 'Cancelled' && order.stockRestored && (
                <div className="bg-amber-50 border border-amber-200 text-warning rounded p-2.5 font-body text-body-md">
                  This order was previously cancelled and stock restored. Reopening it will deduct stock again (fails if stock is insufficient).
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 text-error rounded p-2.5 font-body text-body-md">{error}</div>
              )}

              <button type="submit" disabled={saving || !dirty} className="w-full bg-primary text-on-primary py-3 rounded font-body text-label-lg hover:bg-secondary transition-colors disabled:opacity-50">
                {saving ? 'Updating...' : 'Save Order Changes'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
