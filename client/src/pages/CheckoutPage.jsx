import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { formatRs } from '../utils/format';
import GiftPromoChoice from '../components/GiftPromoChoice';

const PAKISTAN_CITIES = [
  'Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Gujranwala', 'Sialkot',
  'Peshawar', 'Quetta', 'Hyderabad', 'Bahawalpur', 'Sargodha', 'Abbottabad', 'Sukkur',
];

export default function CheckoutPage() {
  const {
    items, subtotal, discount, shippingFee, total, promo, promoBlocked, promoMessage, promoLoading,
    benefitChoice, giftBoxIncluded, applyPromo, clearPromo, clearCart, openCart,
  } = useCart();
  const { settings } = useStore();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState(() => ({
    fullName: '',
    phone: localStorage.getItem('bms_last_phone') || '',
    email: '',
    city: 'Lahore',
    address: '',
    postalCode: '',
    notes: '',
  }));
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [paymentDetails, setPaymentDetails] = useState({ senderNumber: '', transactionId: '' });
  const [promoInput, setPromoInput] = useState(promo?.code || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const walletNumber =
    paymentMethod === 'jazzcash'
      ? settings.jazzcashNumber
      : paymentMethod === 'easypaisa'
        ? settings.easypaisaNumber
        : '';
  const walletTitle = paymentMethod === 'jazzcash' ? settings.jazzcashTitle : settings.easypaisaTitle;

  const setField = (field, value) => setCustomer((prev) => ({ ...prev, [field]: value }));

  const copyWallet = () => {
    navigator.clipboard?.writeText(walletNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (!customer.fullName.trim() || !customer.phone.trim() || !customer.address.trim() || !customer.city.trim()) {
      setError('Please fill in your full name, phone number, city and complete delivery address.');
      return;
    }
    if (customer.phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid mobile number (at least 10 digits).');
      return;
    }
    if (paymentMethod !== 'cod') {
      if (paymentDetails.senderNumber.replace(/\D/g, '').length < 10) {
        setError('Please enter the sender mobile number used for the wallet payment.');
        return;
      }
      if (paymentDetails.transactionId.trim().length < 6) {
        setError('Please enter a valid Transaction ID (TID) of at least 6 characters.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await api.post('/orders', {
        customer,
        items: items
          .filter((i) => !i.isFreeGift)
          .map((i) => ({
            sku: i.sku,
            size: i.size,
            width: i.width,
            qty: i.qty,
            price: i.price,
            isGiftCard: Boolean(i.isGiftCard),
          })),
        promoCode: promo?.code || '',
        benefitChoice,
        paymentMethod,
        paymentDetails,
      });

      const order = res.data.order;
      try {
        localStorage.setItem('bms_last_phone', customer.phone);
        localStorage.setItem('bms_last_order', JSON.stringify(order));
      } catch {}

      clearCart();
      clearPromo();
      navigate(`/order-success/${order.orderNumber}`);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not place your order. Please review your details and try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="max-w-7xl mx-auto px-gutter-xl py-section text-center">
        <img src="/logo/logo-icon.png" alt="Big Man Shoes" className="h-24 w-24 mx-auto object-contain mb-gutter-md" />
        <h1 className="font-headline text-headline-lg text-on-surface">Your Bag Is Empty</h1>
        <p className="font-body text-body-lg text-on-surface-variant mt-2 max-w-md mx-auto">
          Add a pair of wide-fit shoes or an E-Gift Card to your bag before checking out.
        </p>
        <Link to="/shop" className="inline-block mt-gutter-lg bg-primary text-on-primary px-gutter-lg py-3 rounded font-body text-label-lg hover:bg-secondary">
          Explore Footwear
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-gutter-xl py-gutter-xl">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-xl">
        <div>
          <span className="font-label text-label-md text-primary uppercase">SECURE CHECKOUT</span>
          <h1 className="font-headline text-display-md-mobile md:text-display-md text-on-surface mt-1">Checkout</h1>
        </div>
        <img src={settings.logoFull} alt={`${settings.storeName} logo`} className="h-20 w-auto object-contain" />
      </div>

      <form onSubmit={placeOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          <section className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-on-surface flex items-center gap-2">
              <span className="font-label text-label-md bg-primary text-on-primary w-6 h-6 rounded-full inline-flex items-center justify-center">1</span>
              Delivery Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div>
                <label className="block font-label text-label-sm text-on-surface mb-1.5">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customer.fullName}
                  onChange={(e) => setField('fullName', e.target.value)}
                  placeholder="e.g. Muhammad Ahmed"
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block font-label text-label-sm text-on-surface mb-1.5">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={customer.phone}
                  onChange={(e) => setField('phone', e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block font-label text-label-sm text-on-surface mb-1.5">Email (optional — for receipt)</label>
                <input
                  type="email"
                  value={customer.email}
                  onChange={(e) => setField('email', e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block font-label text-label-sm text-on-surface mb-1.5">City *</label>
                <input
                  type="text"
                  required
                  list="bms-cities"
                  value={customer.city}
                  onChange={(e) => setField('city', e.target.value)}
                  placeholder="City"
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
                <datalist id="bms-cities">
                  {PAKISTAN_CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label className="block font-label text-label-sm text-on-surface mb-1.5">Complete Street Address *</label>
              <input
                type="text"
                required
                value={customer.address}
                onChange={(e) => setField('address', e.target.value)}
                placeholder="House / Flat No., Street, Area, Nearest Landmark"
                className="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <div>
                <label className="block font-label text-label-sm text-on-surface mb-1.5">Postal Code</label>
                <input
                  type="text"
                  value={customer.postalCode}
                  onChange={(e) => setField('postalCode', e.target.value)}
                  placeholder="54000"
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-label text-label-sm text-on-surface mb-1.5">Delivery Notes / Gift Note</label>
                <input
                  type="text"
                  value={customer.notes}
                  onChange={(e) => setField('notes', e.target.value)}
                  placeholder="e.g. Call on arrival, gift wrap note..."
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          </section>

          <section className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-on-surface flex items-center gap-2">
              <span className="font-label text-label-md bg-primary text-on-primary w-6 h-6 rounded-full inline-flex items-center justify-center">2</span>
              Payment Method
            </h2>

            <div className="flex flex-col gap-gutter-sm">
              {[
                { id: 'cod', icon: 'payments', title: 'Cash on Delivery (COD)', sub: 'Pay in cash when your shoes arrive at your doorstep.' },
                { id: 'jazzcash', icon: 'smartphone', title: 'JazzCash (Manual Transfer)', sub: 'Transfer to our JazzCash wallet and share your Transaction ID.' },
                { id: 'easypaisa', icon: 'account_balance_wallet', title: 'EasyPaisa (Manual Transfer)', sub: 'Transfer to our EasyPaisa account and share your Transaction ID.' },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-start gap-gutter-sm p-gutter-md rounded border cursor-pointer transition-colors ${
                    paymentMethod === opt.id
                      ? 'border-primary bg-primary-container/20 ring-1 ring-primary'
                      : 'border-outline-variant bg-surface hover:border-primary'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={opt.id}
                    checked={paymentMethod === opt.id}
                    onChange={() => setPaymentMethod(opt.id)}
                    className="mt-1 border-outline text-primary focus:ring-primary"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[20px] text-primary">{opt.icon}</span>
                      <span className="font-title text-title-md text-on-surface">{opt.title}</span>
                    </div>
                    <p className="font-body text-body-md text-on-surface-variant mt-1">{opt.sub}</p>
                  </div>
                </label>
              ))}
            </div>

            {paymentMethod !== 'cod' && (
              <div className="bg-surface-container-low border border-primary/30 rounded p-gutter-md flex flex-col gap-gutter-md">
                <div className="bg-primary-container/40 text-on-primary-container rounded p-gutter-sm font-body text-body-md">
                  Step 1: Send <strong>{formatRs(total)}</strong> to our {paymentMethod === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'} number below from your mobile wallet app.<br />
                  Step 2: Enter your Sender Number and Transaction ID (TID) below. Our team verifies payments before dispatch.
                </div>

                <div className="flex flex-wrap items-center justify-between gap-gutter-sm bg-surface-container-lowest border border-outline-variant rounded p-gutter-md">
                  <div>
                    <p className="font-label text-label-sm text-on-surface-variant">{paymentMethod === 'jazzcash' ? 'JAZZCASH NUMBER' : 'EASYPAISA NUMBER'}</p>
                    <p className="font-label text-headline-md text-primary tabular-nums">{walletNumber}</p>
                    <p className="font-body text-body-md text-on-surface">Account Title: <strong>{walletTitle}</strong></p>
                  </div>
                  <button
                    type="button"
                    onClick={copyWallet}
                    className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded border border-primary text-primary font-label text-label-md hover:bg-primary hover:text-on-primary transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">{copied ? 'check' : 'content_copy'}</span>
                    {copied ? 'Copied' : 'Copy Number'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div>
                    <label className="block font-label text-label-sm text-on-surface mb-1.5">Sender Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      value={paymentDetails.senderNumber}
                      onChange={(e) => setPaymentDetails((p) => ({ ...p, senderNumber: e.target.value }))}
                      placeholder="03XX-XXXXXXX (number you sent from)"
                      className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-label-sm text-on-surface mb-1.5">Transaction ID (TID) *</label>
                    <input
                      type="text"
                      required
                      value={paymentDetails.transactionId}
                      onChange={(e) => setPaymentDetails((p) => ({ ...p, transactionId: e.target.value }))}
                      placeholder="e.g. 9472816350"
                      className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2.5 font-label text-label-md uppercase focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">Order Summary</h2>
            <button type="button" onClick={openCart} className="font-label text-label-sm text-primary hover:underline">
              Edit Bag
            </button>
          </div>

          <div className="flex flex-col gap-gutter-sm max-h-80 overflow-y-auto pr-1">
            {items.map((item) => (
              <div
                key={`${item.sku}-${item.size}-${item.width}`}
                className={`flex items-center gap-gutter-sm p-gutter-sm rounded border ${
                  item.isFreeGift
                    ? 'bg-secondary-container/25 border-secondary/30'
                    : 'bg-surface-container-low border-outline-variant'
                }`}
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className={`w-14 h-14 rounded-sm bg-surface-container-lowest shrink-0 ${item.isFreeGift ? 'object-contain' : 'object-cover'}`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {item.isFreeGift && (
                      <span className="bg-primary text-on-primary px-1.5 py-0.5 rounded font-label text-[10px] uppercase">FREE</span>
                    )}
                    <p className="font-title text-body-md text-on-surface font-semibold">{item.name}</p>
                  </div>
                  <p className="font-label text-label-sm text-on-surface-variant">
                    {item.isGiftCard ? `${item.size} A� ${item.width}` : item.size} A- {item.qty}
                  </p>
                </div>
                {item.isFreeGift ? (
                  <span className="font-label text-label-md text-success font-bold shrink-0">FREE</span>
                ) : (
                  <span className="font-label text-label-md text-primary tabular-nums shrink-0">{formatRs(item.price * item.qty)}</span>
                )}
              </div>
            ))}
          </div>

          {giftBoxIncluded && (
            <div className="bg-secondary-container/40 text-on-secondary-container rounded p-gutter-sm flex items-center gap-2 font-label text-label-sm">
              <span className="material-symbols-outlined text-[18px]">featured_seasonal_and_gifts</span>
              Free Gift Trio (Socks + Insole + Shoe Shiner) included with qualifying pairs
            </div>
          )}

          <GiftPromoChoice />

          <div className="pt-gutter-xs border-t border-outline-variant">
            {promo?.code ? (
              <div className="flex items-center justify-between bg-primary-container/30 rounded px-gutter-sm py-2 mb-2 gap-2">
                <span className={`font-label text-label-sm ${promoBlocked ? 'text-warning' : 'text-primary'}`}>
                  {promoBlocked ? `Code ${promo.code} inactive (gifts chosen)` : `Code ${promo.code} (${promo.percent}% OFF)`}
                </span>
                <button type="button" onClick={clearPromo} className="font-label text-label-sm text-error hover:underline shrink-0">
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-gutter-xs mb-1">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder={`Promo code (${settings.promoCode})`}
                  aria-label="Promo code"
                  className="flex-1 min-w-0 rounded border border-outline-variant bg-surface px-3 py-2 font-label text-label-sm uppercase"
                />
                <button
                  type="button"
                  disabled={promoLoading}
                  onClick={() => applyPromo(promoInput)}
                  className="px-gutter-md py-2 rounded border border-primary text-primary font-label text-label-md hover:bg-primary hover:text-on-primary transition-colors"
                >
                  {promoLoading ? '...' : 'Apply'}
                </button>
              </div>
            )}
            {!promo?.code && (
              <p className="font-label text-label-sm text-on-surface-variant mb-2">
                Use code <strong className="text-primary">{settings.promoCode}</strong> for {settings.promoPercent}% OFF.
              </p>
            )}
            {!promo?.code && promoMessage && (
              <p className={`font-label text-label-sm mb-2 ${promoMessage.type === 'error' ? 'text-error' : 'text-success'}`}>
                {promoMessage.text}
              </p>
            )}

            <div className="flex items-center justify-between mt-2">
              <span className="font-body text-body-md text-on-surface-variant">Subtotal</span>
              <span className="font-body text-body-md text-on-surface tabular-nums">{formatRs(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex items-center justify-between mt-1">
                <span className="font-body text-body-md text-success">Discount</span>
                <span className="font-label text-label-md text-success tabular-nums">-{formatRs(discount)}</span>
              </div>
            )}
            <div className="flex items-center justify-between mt-1">
              <span className="font-body text-body-md text-on-surface-variant">Express Delivery</span>
              <span className={`font-label text-label-md tabular-nums ${shippingFee === 0 ? 'text-success' : 'text-on-surface'}`}>
                {shippingFee === 0 ? 'FREE' : formatRs(shippingFee)}
              </span>
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-outline-variant">
              <span className="font-title text-title-lg text-on-surface">Total to Pay</span>
              <span className="font-label text-headline-md text-primary tabular-nums">{formatRs(total)}</span>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-error rounded p-gutter-sm font-body text-body-md">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-primary text-on-primary py-3.5 rounded font-body text-label-lg hover:bg-secondary transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {submitting && <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>}
            {submitting ? 'Placing Order...' : `Place Order · ${formatRs(total)}`}
          </button>
          <p className="font-label text-[11px] text-on-surface-variant text-center">
            By placing your order you agree to our 60-day size exchange policy and nationwide delivery terms.
          </p>
        </aside>
      </form>
    </main>
  );
}
