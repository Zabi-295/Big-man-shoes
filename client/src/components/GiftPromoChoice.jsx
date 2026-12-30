import React from 'react';
import { useCart } from '../context/CartContext';

export default function GiftPromoChoice() {
  const {
    benefitChoice,
    setBenefitChoice,
    promoGiftMode,
    giftEnabled,
    giftQualified,
    shoePairsNeeded,
    promo,
    promoBlocked,
  } = useCart();

  if (!giftEnabled) return null;

  if (promoGiftMode === 'both') {
    return (
      <div className="bg-secondary-container/30 border border-secondary/40 rounded p-gutter-sm font-body text-body-md text-on-secondary-container">
        <strong>Gift + Promo Together:</strong> Free Gifts and Promo Code discounts both apply together on qualifying orders.
      </div>
    );
  }

  return (
    <div data-testid="gift-promo-choice" className="bg-surface-container-low border border-outline-variant rounded p-gutter-md flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-label-sm text-on-surface font-semibold uppercase">Choose One Benefit</span>
        <span className="font-label text-[11px] text-on-surface-variant">Gift OR Promo</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          data-testid="benefit-choice-gift"
          onClick={() => setBenefitChoice('gift')}
          className={`text-left rounded p-gutter-sm border transition-colors ${
            benefitChoice === 'gift'
              ? 'border-primary bg-primary-container/25 ring-1 ring-primary'
              : 'border-outline-variant bg-surface-container-lowest hover:border-primary'
          }`}
        >
          <div className="flex items-center gap-1.5 font-label text-label-md text-on-surface">
            <span className="material-symbols-outlined text-[18px] text-primary">featured_seasonal_and_gifts</span>
            Free Gifts
            {benefitChoice === 'gift' && <span className="material-symbols-outlined text-[16px] text-primary ml-auto">check_circle</span>}
          </div>
          <p className="font-body text-[12px] text-on-surface-variant mt-1">
            {giftQualified ? 'Socks + Insole + Shiner included free.' : `Add ${shoePairsNeeded} more pair(s) to unlock gifts.`}
          </p>
        </button>

        <button
          type="button"
          data-testid="benefit-choice-promo"
          onClick={() => setBenefitChoice('promo')}
          className={`text-left rounded p-gutter-sm border transition-colors ${
            benefitChoice === 'promo'
              ? 'border-primary bg-primary-container/25 ring-1 ring-primary'
              : 'border-outline-variant bg-surface-container-lowest hover:border-primary'
          }`}
        >
          <div className="flex items-center gap-1.5 font-label text-label-md text-on-surface">
            <span className="material-symbols-outlined text-[18px] text-primary">sell</span>
            Promo Code
            {benefitChoice === 'promo' && <span className="material-symbols-outlined text-[16px] text-primary ml-auto">check_circle</span>}
          </div>
          <p className="font-body text-[12px] text-on-surface-variant mt-1">
            {promo?.code
              ? `${promo.code} (${promo.percent}% OFF) active instead of gifts.`
              : 'Use promo code discount instead of gifts.'}
          </p>
        </button>
      </div>

      {benefitChoice === 'gift' && promo?.code && promoBlocked && (
        <p className="font-label text-[12px] text-warning bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
          Gift selected: promo code <strong>{promo.code}</strong> will NOT be deducted. Switch to Promo Code above to apply the discount.
        </p>
      )}
    </div>
  );
}
