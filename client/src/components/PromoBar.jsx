import React from 'react';
import { useStore } from '../context/StoreContext';
import { formatRs } from '../utils/format';

export default function PromoBar() {
  const { settings } = useStore();
  const leftText =
    settings.texts?.promoBarLeft ||
    `WINTER SALE: UP TO 30% OFF - FREE DELIVERY OVER ${formatRs(settings.freeShippingThreshold).toUpperCase()}`;
  const rightText = settings.texts?.promoBarRight || `EXTRA ${settings.promoPercent}% OFF WITH CODE: ${settings.promoCode}`;

  return (
    <div className="bg-primary text-on-primary py-2.5 px-gutter-md sm:px-gutter-xl">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-x-gutter-lg gap-y-1 text-center">
        <span className="font-label text-[11px] sm:text-label-sm">{leftText}</span>
        <span className="font-label text-[11px] sm:text-label-sm">{rightText}</span>
      </div>
    </div>
  );
}
