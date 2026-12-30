import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';
import { formatDate, formatRs, ORDER_FLOW, paymentMethodLabel, statusBadgeClass } from '../utils/format';

export default function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const initialOrder = searchParams.get('order') || '';

  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [phone, setPhone] = useState(() => {
    try {
      const raw = localStorage.getItem('bms_last_order');
      if (raw && initialOrder) {
        const saved = JSON.parse(raw);
        if (saved?.orderNumber === initialOrder && saved?.customer?.phone) return saved.customer.phone;
      }
    } catch {}
    return localStorage.getItem('bms_last_phone') || '';
  });

  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const track = async (num, ph) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/orders/track', { orderNumber: num, phone: ph });
      setOrder(res.data.order);
    } catch (err) {
      setOrder(null);
      setError(apiErrorMessage(err, 'Could not track your order.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrder && phone) {
      track(initialOrder, phone);
    }
  }, []);

  const submit = (e) => {
    e.preventDefault();
    track(orderNumber, phone);
  };

  const currentStepIdx = order ? ORDER_FLOW.indexOf(order.status) : -1;

  return (
    <main className="max-w-4xl mx-auto px-gutter-xl py-section">
      <div className="text-center mb-gutter-xl">
        <span className="font-label text-label-md text-primary uppercase">ORDER TRACKING</span>
        <h1 className="font-headline text-display-md-mobile md:text-display-md text-on-surface mt-1">Track Your Order</h1>
        <p className="font-body text-body-lg text-on-surface-variant mt-2">
          Enter the Order Number from your confirmation screen and the mobile number used at checkout.
        </p>
      </div>

      <form
        onSubmit={submit}
        className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg grid grid-cols-1 sm:grid-cols-12 gap-gutter-md items-end"
      >
        <div className="sm:col-span-5">
          <label className="block font-label text-label-sm text-on-surface mb-1.5">Order Number *</label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="BMS-XXXXXXXX"
            className="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 font-label text-label-md uppercase focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block font-label text-label-sm text-on-surface mb-1.5">Phone Number *</label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="03XX-XXXXXXX"
            className="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-on-primary py-2.5 rounded font-body text-label-lg hover:bg-secondary transition-colors disabled:opacity-60"
          >
            {loading ? 'Checking...' : 'Track Order'}
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-gutter-lg bg-red-50 border border-red-200 text-error rounded p-gutter-md font-body text-body-md flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px]">info</span>
          {error}
        </div>
      )}

      {order && (
        <div className="mt-gutter-xl bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant">
            <div>
              <p className="font-label text-label-sm text-on-surface-variant">ORDER NUMBER</p>
              <p className="font-label text-headline-sm text-primary">{order.orderNumber}</p>
              <p className="font-body text-body-md text-on-surface-variant">Placed {formatDate(order.createdAt)}</p>
            </div>
            <div className="text-right">
              <span className={`inline-block px-3 py-1.5 rounded-full border font-label text-label-md ${statusBadgeClass(order.status)}`}>
                {order.status}
              </span>
              <p className="font-label text-label-md text-on-surface mt-2">Total: {formatRs(order.total)}</p>
              <p className="font-label text-label-sm text-on-surface-variant">{paymentMethodLabel(order.paymentMethod)}</p>
            </div>
          </div>

          {order.status === 'Cancelled' ? (
            <div className="bg-red-50 border border-red-200 text-error rounded p-gutter-md font-body text-body-md">
              This order has been cancelled. Please contact us if you believe this is a mistake.
            </div>
          ) : (
            <div className="flex flex-col">
              {ORDER_FLOW.map((step, idx) => {
                const done = idx <= currentStepIdx;
                const isCurrent = idx === currentStepIdx;
                const historyEntry = [...(order.statusHistory || [])].reverse().find((h) => h.status === step);
                const isLast = idx === ORDER_FLOW.length - 1;

                return (
                  <div key={step} className="flex gap-gutter-md">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center border-2 shrink-0 ${
                          done
                            ? 'bg-primary border-primary text-on-primary'
                            : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant'
                        }`}
                      >
                        {done ? (
                          <span className="material-symbols-outlined text-[18px]">check</span>
                        ) : (
                          <span className="font-label text-label-sm">{idx + 1}</span>
                        )}
                      </div>
                      {!isLast && <div className={`w-0.5 flex-1 min-h-[40px] ${done && idx < currentStepIdx ? 'bg-primary' : 'bg-outline-variant'}`} />}
                    </div>
                    <div className={`pb-gutter-lg flex-1 ${isLast ? 'pb-0' : ''}`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={`font-title text-title-md ${done ? 'text-on-surface' : 'text-on-surface-variant'}`}>{step}</p>
                        {isCurrent && (
                          <span className="bg-primary-container text-on-primary-container px-2 py-0.5 rounded font-label text-[11px]">CURRENT</span>
                        )}
                      </div>
                      <p className="font-body text-body-md text-on-surface-variant">
                        {historyEntry
                          ? `${formatDate(historyEntry.at)}${historyEntry.note ? ` · ${historyEntry.note}` : ''}`
                          : step === 'Delivered'
                            ? 'Package delivered to your doorstep'
                            : 'We will update this step as soon as your parcel moves forward.'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="bg-surface-container-low rounded p-gutter-md border border-outline-variant">
            <p className="font-title text-title-md text-on-surface mb-2">Shipping to</p>
            <p className="font-body text-body-md text-on-surface">{order.customer?.fullName} · {order.customer?.phone}</p>
            <p className="font-body text-body-md text-on-surface-variant">{order.customer?.address}, {order.customer?.city}</p>
          </div>

          {Array.isArray(order.items) && order.items.length > 0 && (
            <div className="bg-surface-container-low rounded p-gutter-md border border-outline-variant">
              <p className="font-title text-title-md text-on-surface mb-gutter-sm">Items in this order</p>
              <div className="flex flex-col gap-2">
                {order.items.map((item, idx) => (
                  <div key={`${item.sku}-${idx}`} className="flex items-center gap-gutter-sm">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.name}
                        className={`w-11 h-11 rounded-sm bg-white shrink-0 ${item.isFreeGift ? 'object-contain' : 'object-cover'}`}
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-body text-body-md text-on-surface flex items-center gap-1.5 flex-wrap">
                        {item.isFreeGift && <span className="bg-primary text-on-primary px-1.5 py-0.5 rounded font-label text-[10px]">FREE GIFT</span>}
                        <span>{item.name} × {item.qty}</span>
                      </p>
                    </div>
                    {item.isFreeGift ? (
                      <span className="font-label text-label-sm text-success font-bold">FREE</span>
                    ) : (
                      <span className="font-label text-label-sm text-on-surface-variant">{formatRs(item.price * item.qty)}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
