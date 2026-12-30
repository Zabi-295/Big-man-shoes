import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useStore } from '../context/StoreContext';
import { formatRs, paymentMethodLabel, statusBadgeClass } from '../utils/format';

export default function OrderSuccessPage() {
  const { orderNumber } = useParams();
  const { settings } = useStore();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get(`/orders/${encodeURIComponent(orderNumber)}`)
      .then((res) => {
        if (active) setOrder(res.data.order);
      })
      .catch(() => {
        try {
          const raw = localStorage.getItem('bms_last_order');
          const saved = raw ? JSON.parse(raw) : null;
          if (saved && saved.orderNumber === orderNumber && active) setOrder(saved);
        } catch {}
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderNumber]);

  const copyOrderNo = () => {
    if (!order) return;
    navigator.clipboard?.writeText(order.orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <main className="max-w-3xl mx-auto px-gutter-xl py-section text-center">
        <p className="font-label text-label-md text-primary">Loading your order confirmation...</p>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="max-w-3xl mx-auto px-gutter-xl py-section text-center">
        <h1 className="font-headline text-headline-lg">Order Not Found</h1>
        <p className="font-body text-body-lg text-on-surface-variant mt-2">
          We could not find order {orderNumber}. Please track your order or contact us for help.
        </p>
        <Link to="/track-order" className="inline-block mt-gutter-lg bg-primary text-on-primary px-gutter-lg py-3 rounded font-label text-label-lg">
          Track Order
        </Link>
      </main>
    );
  }

  const waNumber = String(settings.storeWhatsApp || '').replace(/\D/g, '');
  const waText = encodeURIComponent(`Assalam-o-Alaikum! I placed an order with order number ${order.orderNumber}.`);

  return (
    <main className="max-w-4xl mx-auto px-gutter-xl py-section">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
        <img src="/logo/logo-full.png" alt="Big Man Shoes — Stride With Pride" className="h-28 w-auto object-contain" />
        <span className="material-symbols-outlined text-[64px] text-success" style={{ fontVariationSettings: "'FILL' 1" }}>
          check_circle
        </span>
        <div>
          <span className="font-label text-label-md text-primary uppercase">ORDER RECEIVED</span>
          <h1 className="font-headline text-display-md-mobile md:text-display-md text-on-surface mt-1">
            Thank You{order.customer?.fullName ? `, ${order.customer.fullName.split(' ')[0]}` : ''}!
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant mt-2 max-w-lg mx-auto">
            We have received your order and will contact you on <strong>{order.customer?.phone}</strong> shortly to confirm delivery.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
          <div className="bg-surface-container-low border border-outline-variant rounded px-gutter-lg py-3 flex items-center gap-gutter-md">
            <div className="text-left">
              <p className="font-label text-label-sm text-on-surface-variant">YOUR ORDER NUMBER</p>
              <p className="font-label text-headline-sm text-primary tracking-wider">{order.orderNumber}</p>
            </div>
            <button
              type="button"
              onClick={copyOrderNo}
              className="px-3 py-2 rounded border border-primary text-primary font-label text-label-sm hover:bg-primary hover:text-on-primary"
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <span className={`px-3 py-2 rounded-full border font-label text-label-md ${statusBadgeClass(order.status)}`}>
            {order.status}
          </span>
        </div>

        {order.paymentMethod !== 'cod' ? (
          <div className="w-full bg-secondary-container/40 border border-secondary/30 rounded p-gutter-md text-left">
            <p className="font-title text-title-md text-on-secondary-container flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">hourglass_top</span>
              {paymentMethodLabel(order.paymentMethod)} Payment Verification
            </p>
            <p className="font-body text-body-md text-on-surface mt-1">
              Payment status: <strong>Pending Verification</strong>. We will verify your transaction{' '}
              <strong className="font-label">{order.paymentDetails?.transactionId}</strong> from{' '}
              <strong className="font-label">{order.paymentDetails?.senderNumber}</strong> and confirm your order by phone/WhatsApp.
            </p>
          </div>
        ) : (
          <div className="w-full bg-primary-container/30 border border-primary/20 rounded p-gutter-md text-left">
            <p className="font-title text-title-md text-on-primary-container flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">payments</span>
              Cash on Delivery Selected
            </p>
            <p className="font-body text-body-md text-on-surface mt-1">
              Please keep <strong>{formatRs(order.total)}</strong> ready to pay our courier partner upon delivery.
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg mt-gutter-lg">
        <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg">
          <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">Items Ordered</h2>
          <div className="flex flex-col gap-gutter-sm">
            {order.items.map((item, idx) => (
              <div
                key={idx}
                className={`flex items-center gap-gutter-sm ${item.isFreeGift ? 'bg-secondary-container/20 border border-secondary/30 rounded p-gutter-sm -m-gutter-sm mb-gutter-sm' : ''}`}
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className={`w-14 h-14 rounded-sm bg-surface-container-low shrink-0 ${item.isFreeGift ? 'object-contain bg-white' : 'object-cover'}`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.isFreeGift && (
                      <span className="bg-primary text-on-primary px-1.5 py-0.5 rounded font-label text-[10px] uppercase">FREE GIFT</span>
                    )}
                    <p className="font-title text-body-md text-on-surface">{item.name}</p>
                  </div>
                  <p className="font-label text-label-sm text-on-surface-variant">
                    {item.size} · {item.width} × {item.qty}
                  </p>
                </div>
                {item.isFreeGift ? (
                  <span className="font-label text-label-sm text-success font-bold shrink-0">FREE</span>
                ) : (
                  <span className="font-label text-label-sm text-primary tabular-nums shrink-0">{formatRs(item.price * item.qty)}</span>
                )}
              </div>
            ))}
          </div>

          <div className="border-t border-outline-variant mt-gutter-md pt-gutter-sm flex flex-col gap-1">
            <div className="flex justify-between font-body text-body-md text-on-surface-variant">
              <span>Subtotal</span>
              <span>{formatRs(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between font-body text-body-md text-success">
                <span>Discount ({order.promoCode})</span>
                <span>-{formatRs(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between font-body text-body-md text-on-surface-variant">
              <span>Delivery</span>
              <span>{order.shippingFee === 0 ? 'FREE' : formatRs(order.shippingFee)}</span>
            </div>
            <div className="flex justify-between font-title text-title-lg text-primary pt-1 border-t border-outline-variant mt-1">
              <span>Total</span>
              <span>{formatRs(order.total)}</span>
            </div>
          </div>

          {order.giftBoxIncluded && (
            <p className="mt-gutter-sm font-label text-label-sm text-secondary flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]">featured_seasonal_and_gifts</span>
              Free Gift Trio (Socks + Insole + Shoe Shiner) added with your 2+ pairs
            </p>
          )}
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-sm">Delivery Details</h2>
            <p className="font-title text-title-md text-on-surface">{order.customer?.fullName}</p>
            <p className="font-body text-body-md text-on-surface-variant mt-1">{order.customer?.address}</p>
            <p className="font-body text-body-md text-on-surface-variant">
              {order.customer?.city}
              {order.customer?.postalCode ? `, ${order.customer.postalCode}` : ''}
            </p>
            <p className="font-label text-label-md text-on-surface mt-2">{order.customer?.phone}</p>
            <p className="font-body text-body-md text-on-surface-variant mt-2">
              Payment method: <strong>{paymentMethodLabel(order.paymentMethod)}</strong>
            </p>
            <p className="font-body text-body-md text-on-surface-variant mt-2">
              Save your Order Number and Phone Number to track delivery status anytime.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <Link
              to={`/track-order?order=${encodeURIComponent(order.orderNumber)}`}
              className="w-full bg-primary text-on-primary text-center py-3 rounded font-body text-label-lg hover:bg-secondary transition-colors"
            >
              Track This Order
            </Link>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <Link
                to="/shop"
                className="text-center py-2.5 rounded border border-outline-variant font-label text-label-md text-on-surface hover:border-primary"
              >
                Continue Shopping
              </Link>
              <a
                href={`https://wa.me/${waNumber}?text=${waText}`}
                target="_blank"
                rel="noreferrer"
                className="text-center py-2.5 rounded bg-green-100 text-success font-label text-label-md hover:bg-green-200"
              >
                WhatsApp Us
              </a>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
