import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { lineKey, useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { formatRs } from '../utils/format';
import GiftPromoChoice from './GiftPromoChoice';

export default function CartDrawer() {
  const {
    items,
    count,
    shoePairs,
    shoePairsNeeded,
    requiredPairs,
    subtotal,
    discount,
    shippingFee,
    total,
    giftBoxIncluded,
    giftQualified,
    giftBoxProgress,
    promo,
    promoBlocked,
    giftEnabled,
    promoGiftMode,
    promoMessage,
    promoLoading,
    isOpen,
    closeCart,
    updateQty,
    removeItem,
    applyPromo,
    clearPromo,
  } = useCart();
  const { settings } = useStore();
  const [promoInput, setPromoInput] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (promo?.code) setPromoInput(promo.code);
  }, [promo?.code, isOpen]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') closeCart();
    };
    if (isOpen) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  const handleCheckout = () => {
    closeCart();
    navigate('/checkout');
  };

  const submitPromo = (e) => {
    e.preventDefault();
    applyPromo(promoInput);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/25 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeCart();
      }}
    >
      <aside className="w-full max-w-md bg-surface-container-lowest border-l border-outline-variant h-full flex flex-col justify-between shadow-2xl">
        <header className="flex items-center justify-between px-gutter-lg py-gutter-md border-b border-outline-variant">
          <div className="flex items-center gap-gutter-sm">
            <h2 id="bag-drawer-title" className="font-title text-title-lg text-on-surface">
              Your Bag
            </h2>
            <span className="font-label text-label-sm bg-surface-container px-2 py-0.5 rounded-full text-on-surface-variant">
              {count} {count === 1 ? 'item' : 'items'}
            </span>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close bag"
            className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </header>

        <div className="p-gutter-lg flex-1 overflow-y-auto flex flex-col gap-gutter-md">
          {giftEnabled && (
            <div className={`border rounded p-gutter-md ${giftBoxIncluded ? 'bg-secondary-container/30 border-secondary/40' : 'bg-surface-container-low border-outline-variant'}`}>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-label text-label-sm text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-primary">featured_seasonal_and_gifts</span>
                  {giftBoxIncluded
                    ? 'FREE Gift Trio Added To Bag!'
                    : giftQualified && promoGiftMode === 'either'
                      ? 'Gift Trio Available - Currently Promo Selected'
                      : `${shoePairs}/${requiredPairs} pairs · Unlock FREE Gifts`}
                </span>
                <span className="font-label text-label-sm text-primary tabular-nums">{giftBoxProgress}%</span>
              </div>
              <div className="h-1.5 w-full bg-surface-container-high rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-surface-enter"
                  style={{ width: `${giftBoxProgress}%` }}
                />
              </div>
              <p className="font-body text-body-md text-on-surface-variant mt-2">
                {giftBoxIncluded
                  ? 'Socks + Insole + Shoe Shiner are included at Rs 0.'
                  : giftQualified
                    ? 'Your bag qualifies for Free Gifts - choose Free Gifts below to include them.'
                    : `Add ${shoePairsNeeded} more ${shoePairsNeeded === 1 ? 'pair' : 'pairs'} of shoes to get FREE Socks, Insole & Shoe Shiner.`}
              </p>
              {!giftQualified && (
                <button
                  type="button"
                  onClick={() => {
                    closeCart();
                    navigate('/shop');
                  }}
                  className="mt-2 font-label text-label-sm text-primary hover:underline inline-flex items-center gap-1"
                >
                  Shop shoes to unlock gifts
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </button>
              )}
            </div>
          )}

          <GiftPromoChoice />

          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 gap-gutter-md">
              <span className="material-symbols-outlined text-[56px] text-outline">shopping_bag</span>
              <div>
                <p className="font-title text-title-lg text-on-surface">Your bag is empty</p>
                <p className="font-body text-body-md text-on-surface-variant mt-1">
                  Explore Men's, Ladies' and Kids' shoes for every size.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  closeCart();
                  navigate('/shop');
                }}
                className="bg-primary text-on-primary px-gutter-lg py-2.5 rounded font-body text-label-lg hover:bg-secondary transition-colors"
              >
                Shop Footwear
              </button>
            </div>
          ) : (
            items.map((item) => {
              const key = lineKey(item);
              if (item.isFreeGift) {
                return (
                  <div
                    key={key}
                    data-testid="free-gift-item"
                    className="flex gap-gutter-sm bg-secondary-container/25 border border-secondary/30 rounded p-gutter-sm items-center"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-16 h-16 object-contain rounded-sm bg-white shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="bg-primary text-on-primary px-1.5 py-0.5 rounded font-label text-[10px] uppercase">FREE GIFT</span>
                        <p className="font-title text-body-md text-on-surface font-semibold leading-snug">{item.name}</p>
                      </div>
                      <p className="font-label text-label-sm text-on-surface-variant mt-0.5">{item.width} · Auto-added</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-label text-label-md text-success font-bold">FREE</p>
                      <p className="font-label text-[11px] text-on-surface-variant">Included</p>
                    </div>
                  </div>
                );
              }
              return (
                <div key={key} className="flex gap-gutter-md bg-surface-container-low border border-outline-variant rounded p-gutter-sm">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-20 h-20 object-cover rounded-sm bg-surface-container-lowest shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-title text-body-md text-on-surface font-semibold leading-snug">{item.name}</p>
                      <button
                        type="button"
                        onClick={() => removeItem(key)}
                        className="text-on-surface-variant hover:text-error shrink-0"
                        aria-label={`Remove ${item.name}`}
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </div>
                    <p className="font-label text-label-sm text-on-surface-variant mt-0.5">
                      {item.isGiftCard ? item.width : item.size}
                    </p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="font-label text-label-md text-primary tabular-nums">
                        {formatRs(item.price * item.qty)}
                      </span>
                      <div className="inline-flex items-center border border-outline-variant rounded bg-surface-container-lowest">
                        <button
                          type="button"
                          onClick={() => updateQty(key, -1)}
                          className="w-7 h-7 flex items-center justify-center text-on-surface hover:bg-surface-container-low"
                          aria-label="Decrease quantity"
                        >
                          <span className="material-symbols-outlined text-[14px]">remove</span>
                        </button>
                        <span className="w-7 text-center font-label text-label-sm tabular-nums">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(key, 1)}
                          className="w-7 h-7 flex items-center justify-center text-on-surface hover:bg-surface-container-low"
                          aria-label="Increase quantity"
                        >
                          <span className="material-symbols-outlined text-[14px]">add</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {items.length > 0 && (
            <div className="pt-gutter-xs bg-surface-container-low/60 rounded p-gutter-sm border border-outline-variant/70">
              <form onSubmit={submitPromo} className="flex gap-gutter-xs">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder={`Code ${settings.promoCode}`}
                  aria-label="Promo code"
                  className="flex-1 min-w-0 rounded bg-surface border border-outline-variant px-3 py-2 font-label text-label-md uppercase text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
                <button
                  type="submit"
                  disabled={promoLoading}
                  className="px-gutter-md py-2 rounded border border-primary text-primary font-label text-label-md hover:bg-primary hover:text-on-primary transition-colors disabled:opacity-60"
                >
                  {promoLoading ? '...' : 'Apply'}
                </button>
              </form>
              {promo?.code ? (
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className={`font-label text-label-sm ${promoBlocked ? 'text-warning' : 'text-success'}`}>
                    {promoBlocked ? `Code ${promo.code} saved - inactive while Free Gifts selected` : `Code ${promo.code} applied (${promo.percent}% off)`}
                  </span>
                  <button type="button" onClick={clearPromo} className="font-label text-label-sm text-error hover:underline shrink-0">
                    Remove
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => applyPromo(settings.promoCode)}
                  className="mt-2 w-full text-left font-label text-label-sm text-primary hover:underline flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[14px]">sell</span>
                  Tap to apply {settings.promoCode} ({settings.promoPercent}% OFF)
                </button>
              )}
              {!promo?.code && promoMessage && (
                <p className={`mt-1.5 font-label text-label-sm ${promoMessage.type === 'error' ? 'text-error' : 'text-success'}`}>
                  {promoMessage.text}
                </p>
              )}
            </div>
          )}
        </div>

        <footer className="p-gutter-lg border-t border-outline-variant bg-surface-container-low flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="font-body text-body-md text-on-surface-variant">Subtotal</span>
            <span className="font-title text-body-lg text-on-surface tabular-nums">{formatRs(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-success">Promo discount ({promo?.code})</span>
              <span className="font-label text-label-md text-success tabular-nums">-{formatRs(discount)}</span>
            </div>
          )}
          {items.length > 0 && (
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-on-surface-variant">Express Delivery</span>
              <span className={`font-label text-label-md tabular-nums ${shippingFee === 0 ? 'text-success' : 'text-on-surface'}`}>
                {shippingFee === 0 ? 'FREE' : formatRs(shippingFee)}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between pt-gutter-xs border-t border-outline-variant">
            <span className="font-body text-body-md text-on-surface font-semibold">Estimated Total</span>
            <span className="font-title text-title-lg text-primary tabular-nums">{formatRs(total)}</span>
          </div>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={handleCheckout}
            className="mt-1 w-full bg-primary text-on-primary py-3 rounded text-center font-body text-label-lg hover:bg-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Proceed to Checkout
          </button>
        </footer>
      </aside>
    </div>
  );
}
