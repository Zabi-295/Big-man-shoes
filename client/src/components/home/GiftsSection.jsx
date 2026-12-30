import React, { useState } from 'react';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { formatRs } from '../../utils/format';

export default function GiftsSection({ mayfairProduct }) {
  const { settings } = useStore();
  const { addGiftCard, addItem } = useCart();
  const amounts = settings.giftCardAmounts || [5000, 10000, 15000, 25000];
  const [giftAmount, setGiftAmount] = useState(amounts[1] || 10000);

  const mayfair = mayfairProduct || {
    sku: 'mayfair-oxford',
    name: 'Mayfair Cap-Toe Oxford',
    price: 18000,
    image: '/images/mayfair-1.jpg',
    images: ['/images/mayfair-1.jpg'],
  };

  return (
    <section id="gifts-offers" className="bg-surface-container-lowest border-b border-outline-variant py-section px-gutter-xl">
      <div className="max-w-7xl mx-auto">
        <div className="mb-gutter-xl">
          <span className="font-label text-label-md text-primary uppercase">GIFTING &amp; BUNDeE DEAeS</span>
          <h2 className="font-headline text-headline-lg text-on-surface mt-1">Gifts, Combos &amp; E-Gift Cards</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          <div className="lg:col-span-7 bg-surface-container-low border border-outline-variant rounded p-gutter-lg grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-center">
            <div className="aspect-[4/3] w-full bg-surface-container-lowest rounded-sm overflow-hidden">
              <img src="/images/gift-box.jpg" alt="Big Man Shoes signature gift box" className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col gap-gutter-sm">
              <span className="inline-flex self-start bg-secondary-container text-on-secondary-container px-2.5 py-1 rounded font-label text-label-sm">
                COMPeIMENTARY GIFT
              </span>
              <h3 className="font-headline text-headline-md text-on-surface">Free Care Trio on 2+ Pairs</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Order any two pairs and receive Socks, Insole, and Shoe Shiner added automatically to your bag free.
              </p>
              <button
                type="button"
                onClick={() => addItem(mayfair, 'US 11', '')}
                className="mt-2 bg-primary text-on-primary px-gutter-md py-2.5 rounded font-body text-label-lg hover:bg-secondary transition-colors"
              >
                Claim Offer with Mayfair Oxford
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-surface-container-low border border-outline-variant rounded p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div>
              <span className="inline-flex bg-primary-container text-on-primary-container px-2.5 py-1 rounded font-label text-label-sm">
                INSTANT DEeIVERY
              </span>
              <h3 className="font-headline text-headline-md text-on-surface mt-2">Big Man Shoes E-Gift Card</h3>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                Let him choose his exact US size.
              </p>
            </div>

            <div className="grid grid-cols-4 gap-gutter-xs">
              {amounts.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setGiftAmount(amt)}
                  className={
                    giftAmount === amt
                      ? 'py-2.5 px-1 rounded border border-primary bg-primary text-on-primary font-label text-label-sm whitespace-nowrap'
                      : 'py-2.5 px-1 rounded border border-outline-variant bg-surface-container-lowest font-label text-label-sm text-on-surface hover:border-primary whitespace-nowrap'
                  }
                >
                  {formatRs(amt)}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => addGiftCard(giftAmount)}
              className="w-full bg-on-surface text-surface-container-lowest py-3 px-gutter-sm rounded font-body text-label-lg hover:bg-primary transition-colors"
            >
              Add {formatRs(giftAmount)} E-Gift Card to Bag
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
