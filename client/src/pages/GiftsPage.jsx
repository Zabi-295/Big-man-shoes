import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FREE_GIFT_ITEMS, useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import GiftPromoChoice from '../components/GiftPromoChoice';
import { formatRs } from '../utils/format';

const GIFT_META = {
  'free-gift-socks': {
    value: 800,
    tagline: 'Breathable Combed Cotton',
    desc: 'Soft cushioned crew socks with a reinforced heel & toe — made for roomy wide-fit shoes.',
  },
  'free-gift-insole': {
    value: 1500,
    tagline: 'Shock-Absorbing Comfort',
    desc: 'Supportive orthotic insole pair with arch support and soft heel cushion for all-day relief.',
  },
  'free-gift-shiner': {
    value: 700,
    tagline: 'Instant Leather Shine',
    desc: 'Express shoe shiner sponge that restores a rich gloss on leather shoes in seconds.',
  },
};

const TOTAL_GIFT_VALUE = FREE_GIFT_ITEMS.reduce((sum, g) => sum + (GIFT_META[g.sku]?.value || 0), 0);

const BUNDLE_SHOE_1 = {
  sku: 'aero-runner',
  name: 'Stride Aero Runner',
  price: 10500,
  image: '/images/aero-2.jpg',
};

const BUNDLE_SHOE_2 = {
  sku: 'mayfair-oxford',
  name: 'Mayfair Cap-Toe Oxford',
  price: 18000,
  image: '/images/mayfair-1.jpg',
};

export default function GiftsPage() {
  const { settings } = useStore();
  const {
    addGiftCard,
    addItem,
    setBenefitChoice,
    items,
    shoePairs,
    requiredPairs,
    shoePairsNeeded,
    giftBoxIncluded,
    giftQualified,
    giftBoxProgress,
    openCart,
    count,
  } = useCart();
  const amounts = settings.giftCardAmounts || [5000, 10000, 15000, 25000];
  const [giftAmount, setGiftAmount] = useState(amounts[1] || 10000);
  const giftsEnabled = settings.giftEnabled !== false;
  const freeGifts = items.filter((i) => i.isFreeGift);
  const freeGiftCount = freeGifts.length;
  const freeGiftValue = freeGifts.reduce((sum, g) => sum + (GIFT_META[g.sku]?.value || g.price || 0), 0);

  const addOnePair = () => {
    setBenefitChoice('gift');
    addItem(BUNDLE_SHOE_1, 'US 11', '', 1, true);
  };

  const addThreePairBundle = () => {
    setBenefitChoice('gift');
    addItem(BUNDLE_SHOE_1, 'US 11', '', 1, false);
    addItem(BUNDLE_SHOE_2, 'US 11', '', 1, false);
    addItem(BUNDLE_SHOE_1, 'US 11', '', 1, true);
  };

  return (
    <main className="flex-1 bg-surface overflow-x-hidden">
      <section className="bg-surface-container-lowest border-b border-outline-variant relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 w-80 h-80 rounded-full bg-secondary-container/50 blur-3xl" />
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center relative z-10">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 bg-secondary-container text-on-secondary-container px-3.5 py-1.5 rounded-full font-label text-label-sm">
              <span className="material-symbols-outlined text-[16px]">featured_seasonal_and_gifts</span>
              GIFTS, BUNDLES &amp; E-GIFT CARDS
            </span>
            <h1 className="font-headline text-display-md-mobile md:text-display-lg text-on-surface uppercase leading-tight mt-gutter-md">
              {settings.texts?.giftPageTitle || 'Free Gifts & Care Bundles'}
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant mt-gutter-md max-w-xl text-pretty">
              {settings.texts?.giftPageSubtitle ||
                'Buy 3 pairs of shoes to get 2 free gifts, or 4+ pairs to unlock the complete Care Trio — Socks, Insole & Shoe Shiner — completely free.'}
            </p>
            <div className="mt-gutter-lg flex flex-wrap gap-3">
              {giftsEnabled && (
                <a
                  href="#free-gift-trio"
                  className="bg-primary text-on-primary px-gutter-lg py-3 rounded font-body text-label-lg hover:bg-secondary transition-colors"
                >
                  Claim Free Gift Trio
                </a>
              )}
              <a
                href="#egift-cards"
                className="bg-surface border border-outline-variant text-on-surface px-gutter-lg py-3 rounded font-body text-label-lg hover:border-primary transition-colors"
              >
                E-Gift Cards
              </a>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="relative rounded-xl overflow-hidden border border-outline-variant shadow-lg aspect-[4/3] bg-surface-container-low">
              <img src="/images/gift-shoes-box.jpg" alt="Big Man Shoes luxury gift packaging" className="w-full h-full object-cover" />
              <div className="absolute bottom-3 left-3 bg-primary text-on-primary px-3 py-1.5 rounded font-label text-label-sm shadow">
                3+ PAIRS = FREE GIFTS · 4+ = ALL 3 FREE
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="free-gift-trio" className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-section scroll-mt-24">
        {!giftsEnabled ? (
          <div className="mb-gutter-xl bg-amber-50 border border-amber-300 text-warning rounded-xl p-gutter-lg text-center max-w-3xl mx-auto" data-testid="gifts-paused-notice">
            <p className="font-title text-title-lg font-semibold">Free gift bundle offer is currently paused by the store.</p>
            <p className="font-body text-body-md mt-1">Promo codes and E-Gift Cards are still available. Check back soon for free gift offers.</p>
          </div>
        ) : (
          <div className="max-w-xl mx-auto mb-gutter-xl">
            <GiftPromoChoice />
          </div>
        )}
        <div className="text-center max-w-3xl mx-auto mb-gutter-xl">
          <span className="font-label text-label-md text-primary uppercase">AUTOMATIC BUNDLE OFFER</span>
          <h2 className="font-headline text-headline-lg sm:text-display-md text-on-surface mt-1">Buy 3+ Pairs · Get Free Gifts</h2>
          <p className="font-body text-body-lg text-on-surface-variant mt-2">
            3 pairs unlock 2 free gifts automatically at Rs 0, and a 4th pair unlocks all 3 — included in your order.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          {FREE_GIFT_ITEMS.map((gift) => {
            const meta = GIFT_META[gift.sku] || { value: 0, tagline: 'Complimentary', desc: '' };
            const inBag = freeGifts.some((g) => g.sku === gift.sku);
            return (
              <div
                key={gift.sku}
                data-testid="gift-trio-card"
                className="bg-surface-container-lowest border border-outline-variant rounded-xl p-gutter-lg flex flex-col items-center text-center gap-gutter-sm shoe-card-hover relative overflow-hidden"
              >
                <span className="absolute top-4 right-4 bg-secondary-container text-on-secondary-container px-2.5 py-1 rounded font-label text-label-sm font-bold">
                  FREE
                </span>
                <div className="w-44 h-44 sm:w-48 sm:h-48 bg-surface rounded-lg p-3 flex items-center justify-center">
                  <img src={gift.image} alt={gift.name} className="w-full h-full object-contain" />
                </div>
                <span className="font-label text-label-sm text-secondary uppercase tracking-wider">{meta.tagline}</span>
                <h3 className="font-headline text-headline-md text-on-surface">{gift.name}</h3>
                <p className="font-body text-body-md text-on-surface-variant">{meta.desc}</p>
                <div className="mt-auto pt-gutter-sm border-t border-outline-variant w-full flex items-center justify-between">
                  <span className="font-label text-label-sm text-outline line-through">Worth {formatRs(meta.value)}</span>
                  <span className={`font-label text-label-md font-bold ${giftsEnabled && inBag ? 'text-success' : 'text-primary'}`}>
                    {!giftsEnabled ? 'PAUSED' : inBag ? '✓ IN YOUR BAG' : 'FREE WITH 3+ PAIRS'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-gutter-xl bg-surface-container-lowest border-2 border-primary/30 rounded-xl p-gutter-lg md:p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-7 flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label text-label-md text-primary uppercase flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]">shopping_bag</span>
                LIVE BAG GIFT TRACKER
              </span>
              <span className="font-label text-label-sm bg-surface-container px-2.5 py-1 rounded-full text-on-surface-variant">
                {shoePairs} / {requiredPairs} shoe pairs
              </span>
            </div>

            <h3 className="font-headline text-headline-md text-on-surface mt-1">
              {giftBoxIncluded
                ? `Your ${freeGiftCount} Free Gift${freeGiftCount === 1 ? ' Is' : 's Are'} Added To Your Bag!`
                : giftQualified
                  ? 'Gift Tier Unlocked — Choose Free Gifts In Your Bag'
                  : `Add ${shoePairsNeeded} More Pair${shoePairsNeeded === 1 ? '' : 's'} To Unlock Your Free Gifts!`}
            </h3>

            <div className="h-3 w-full bg-surface-container rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-surface-enter ${giftBoxIncluded ? 'bg-success' : 'bg-primary'}`}
                style={{ width: `${giftBoxProgress}%` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-xs mt-2">
              {FREE_GIFT_ITEMS.map((gift) => {
                const inBag = freeGifts.some((g) => g.sku === gift.sku);
                return (
                  <div
                    key={gift.sku}
                    className={`flex items-center gap-2 rounded p-2.5 border ${
                      inBag
                        ? 'bg-primary-container/30 border-primary/30 text-on-primary-container'
                        : 'bg-surface border-outline-variant text-on-surface-variant'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px] shrink-0">
                      {inBag ? 'check_circle' : 'lock'}
                    </span>
                    <span className="font-label text-label-sm leading-tight">{gift.name.replace('Premium ', '').replace('Cushion Support ', '').replace('Express ', '')}</span>
                  </div>
                );
              })}
            </div>

            <p className="font-body text-body-md text-on-surface-variant mt-1">
              {giftBoxIncluded
                ? `${freeGiftCount} gift${freeGiftCount === 1 ? '' : 's'} (worth ${formatRs(freeGiftValue)}) are in your bag right now at Rs 0 and will appear in your order confirmation. Add a 4th pair to unlock the full Care Trio (worth ${formatRs(TOTAL_GIFT_VALUE)}).`
                : `You currently have ${shoePairs} pair${shoePairs === 1 ? '' : 's'} of shoes in your bag. Gifts are added and removed automatically as your pair count changes.`}
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-2.5">
            {!giftsEnabled ? (
              <p className="font-body text-body-md text-on-surface-variant text-center p-3 rounded bg-surface border border-outline-variant">
                Free gift tracking is paused until the store re-enables gift offers from the admin panel.
              </p>
            ) : !giftBoxIncluded ? (
              <>
                <button
                  type="button"
                  onClick={addThreePairBundle}
                  className="w-full bg-primary text-on-primary py-3.5 px-4 rounded font-body text-label-lg hover:bg-secondary transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[20px]">featured_seasonal_and_gifts</span>
                  Add 3 Pairs &amp; Unlock 2 Free Gifts
                </button>
                <button
                  type="button"
                  onClick={addOnePair}
                  className="w-full bg-surface text-on-surface border border-outline-variant py-2.5 px-4 rounded font-body text-label-lg hover:border-primary transition-colors"
                >
                  {shoePairs === 0 ? 'Add 1 Pair First (See Progress)' : 'Add 1 More Pair'}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={openCart}
                className="w-full bg-primary text-on-primary py-3.5 px-4 rounded font-body text-label-lg hover:bg-secondary transition-colors flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[20px]">shopping_bag</span>
                View Free Gifts In My Bag ({count} items)
              </button>
            )}
            <Link
              to="/shop"
              className="w-full text-center py-2.5 px-4 rounded border border-outline-variant text-on-surface font-label text-label-md hover:border-primary hover:text-primary transition-colors"
            >
              Choose My Own Pairs in Shop →
            </Link>
            {giftBoxIncluded && (
              <Link
                to="/checkout"
                className="w-full text-center py-2.5 px-4 rounded bg-primary-container text-on-primary-container font-label text-label-md hover:bg-primary-container/80 transition-colors"
              >
                Proceed to Checkout with Gifts →
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="bg-surface-container-low border-y border-outline-variant py-section px-gutter-md sm:px-gutter-xl">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-gutter-xl items-center">
          <div className="rounded-xl overflow-hidden border border-outline-variant aspect-[4/3] bg-white">
            <img src="/images/gift-box.jpg" alt="Executive Gift Box presentation packaging" className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col gap-gutter-md">
            <span className="font-label text-label-md text-secondary uppercase">PREMIUM PRESENTATION</span>
            <h2 className="font-headline text-headline-lg sm:text-display-md text-on-surface">Signature Gift Box &amp; Personal Note</h2>
            <p className="font-body text-body-lg text-on-surface-variant text-pretty">
              Every 3+ pair gift order arrives in our protective signature packaging. Sending a gift directly to someone special? Add a personal message in the <strong>Delivery Notes / Gift Note</strong> box at checkout and our team will include it with the parcel.
            </p>
            <ul className="flex flex-col gap-2">
              {[
                'Free gifts packed neatly with your 3+ pairs',
                'Protective dust bag & branded shoe box included',
                'Free gift note on request at checkout',
                'Nationwide delivery to all major cities in Pakistan',
              ].map((line) => (
                <li key={line} className="flex items-center gap-2 font-body text-body-md text-on-surface">
                  <span className="material-symbols-outlined text-[18px] text-primary shrink-0">check_circle</span>
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="egift-cards" className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-section scroll-mt-24">
        <div className="text-center max-w-2xl mx-auto mb-gutter-xl">
          <span className="font-label text-label-md text-primary uppercase">INSTANT DIGITAL DELIVERY</span>
          <h2 className="font-headline text-headline-lg sm:text-display-md text-on-surface mt-1">Big Man Shoes E-Gift Cards</h2>
          <p className="font-body text-body-lg text-on-surface-variant mt-2">
            Not sure about his exact US size? Let him pick his perfect pair.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center max-w-5xl mx-auto">
          <div className="lg:col-span-7">
            <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-gradient-to-br from-[#062E23] via-primary to-[#1A7A5E] text-white p-5 sm:p-8 flex flex-col justify-between shadow-2xl">
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 w-56 h-56 rounded-full border-[24px] border-white/10" />
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-2.5">
                  <img src={settings.logoIcon || '/logo/logo-icon.png'} alt={settings.storeName || 'Big Man Shoes'} className="h-11 w-11 sm:h-14 sm:w-14 object-contain" />
                  <div>
                    <p className="font-headline text-body-lg sm:text-title-lg font-bold tracking-tight leading-none">{settings.storeName || 'BIG MAN SHOES'}</p>
                    <p className="font-label text-[10px] sm:text-label-sm text-secondary-container tracking-[0.2em] mt-1">{settings.storeSlogan || 'STRIDE WITH PRIDE'}</p>
                  </div>
                </div>
                <span className="font-label text-[10px] sm:text-label-sm border border-white/30 px-2 py-1 rounded">E-GIFT CARD</span>
              </div>

              <div className="relative z-10">
                <p className="font-label text-label-sm text-primary-container uppercase tracking-widest">Gift Card Value</p>
                <p className="font-headline text-3xl sm:text-5xl md:text-6xl text-white font-bold tabular-nums leading-tight mt-1">{formatRs(giftAmount)}</p>
              </div>

              <div className="flex items-center justify-between font-label text-[10px] sm:text-label-sm text-primary-container relative z-10">
                <span>REDEEMABLE ON ALL FOOTWEAR</span>
                <span>MENS · LADIES · KIDS</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
            <div>
              <h3 className="font-headline text-headline-sm text-on-surface">Choose an Amount</h3>
              <p className="font-body text-body-md text-on-surface-variant mt-1">Delivered digitally. Can be applied toward any shoes on our store.</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-gutter-xs">
              {amounts.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setGiftAmount(amt)}
                  className={
                    giftAmount === amt
                      ? 'py-3 px-2 rounded border-2 border-primary bg-primary text-on-primary font-label text-label-md'
                      : 'py-3 px-2 rounded border border-outline-variant bg-surface font-label text-label-md text-on-surface hover:border-primary transition-colors'
                  }
                >
                  {formatRs(amt)}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => addGiftCard(giftAmount)}
              className="w-full bg-primary text-on-primary py-3.5 px-gutter-md rounded font-body text-label-lg hover:bg-secondary transition-colors flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[20px]">card_giftcard</span>
              Add {formatRs(giftAmount)} E-Gift Card to Bag
            </button>
            <p className="font-label text-label-sm text-on-surface-variant text-center">
              E-Gift Cards never expire and have no extra shipping charges.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
