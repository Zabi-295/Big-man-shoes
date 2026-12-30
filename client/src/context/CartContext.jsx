import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/client';
import { formatRs } from '../utils/format';
import { useStore } from './StoreContext';

const BAG_KEY = 'bms_bag';
const PROMO_KEY = 'bms_promo';
const CHOICE_KEY = 'bms_benefit_choice';

export const FREE_GIFT_ITEMS = [
  {
    sku: 'free-gift-socks',
    name: 'Premium Comfort Socks',
    size: 'Free Size',
    width: 'Soft Cotton',
    price: 0,
    qty: 1,
    image: '/images/gift-socks.svg',
    isGiftCard: false,
    isFreeGift: true,
  },
  {
    sku: 'free-gift-insole',
    name: 'Cushion Support Insole',
    size: 'Free Size',
    width: 'Shock-Absorbing',
    price: 0,
    qty: 1,
    image: '/images/gift-insole.svg',
    isGiftCard: false,
    isFreeGift: true,
  },
  {
    sku: 'free-gift-shiner',
    name: 'Express Shoe Shiner',
    size: 'Travel Size',
    width: 'Instant Polish',
    price: 0,
    qty: 1,
    image: '/images/gift-shiner.svg',
    isGiftCard: false,
    isFreeGift: true,
  },
];

const CartContext = createContext(null);

function readBag() {
  try {
    const raw = localStorage.getItem(BAG_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((i) => i && !i.isFreeGift && !String(i.sku || '').startsWith('free-gift-'));
  } catch {
    return [];
  }
}

function readChoice() {
  try {
    return localStorage.getItem(CHOICE_KEY) === 'promo' ? 'promo' : 'gift';
  } catch {
    return 'gift';
  }
}

function countShoePairs(list) {
  return list.reduce((sum, i) => sum + (i.isGiftCard || i.isFreeGift ? 0 : i.qty), 0);
}

function getTieredGiftCount(shoePairs) {
  if (shoePairs >= 4) return 3;
  if (shoePairs >= 3) return 2;
  return 0;
}

export function lineKey(item) {
  if (item.isGiftCard || item.isFreeGift) return item.sku;
  return `${item.sku}|${item.size}|${item.width}`;
}

export function CartProvider({ children }) {
  const { settings } = useStore();
  const requiredPairs = Number(settings.freeGiftPairsRequired) > 0 ? Number(settings.freeGiftPairsRequired) : 2;
  const giftEnabled = settings.giftEnabled !== false;
  const mode = settings.promoGiftMode === 'both' ? 'both' : 'either';

  const [items, setItems] = useState(readBag);
  const [benefitChoice, setBenefitChoiceState] = useState(readChoice);
  const [promo, setPromo] = useState(() => {
    try {
      const raw = localStorage.getItem(PROMO_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [isOpen, setIsOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [promoMessage, setPromoMessage] = useState(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const toastTimer = useRef(null);
  const wasGiftAddedRef = useRef(false);

  const notify = useCallback((message, type = 'success') => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3400);
  }, []);

  const shoePairs = countShoePairs(items);
  const tieredGiftCount = getTieredGiftCount(shoePairs);
  const giftQualified = giftEnabled && shoePairs >= 3;
  const shouldHaveGifts = giftQualified && (mode === 'both' || benefitChoice === 'gift');
  const allowPromoNow = !shouldHaveGifts || mode === 'both';

  useEffect(() => {
    setItems((prev) => {
      const nonGifts = prev.filter((i) => !i.isFreeGift);
      const gifts = prev.filter((i) => i.isFreeGift);
      const targetGiftCount = tieredGiftCount;
      if (shouldHaveGifts) {
        const hasExactGifts =
          gifts.length === FREE_GIFT_ITEMS.length && FREE_GIFT_ITEMS.every((g) => gifts.some((i) => i.sku === g.sku));
        if (hasExactGifts && gifts.length === targetGiftCount) return prev;
        if (gifts.length < targetGiftCount) {
          const giftsToAdd = FREE_GIFT_ITEMS.slice(0, targetGiftCount).map((g) => ({ ...g }));
          const existingSkuSet = new Set(gifts.map((i) => i.sku));
          const giftsActuallyToAdd = giftsToAdd.filter((g) => !existingSkuSet.has(g.sku));
          return [...nonGifts, ...giftsActuallyToAdd];
        }
        if (gifts.length > targetGiftCount) {
          const filteredGifts = gifts.filter((g) => FREE_GIFT_ITEMS.some((fg) => fg.sku === g.sku));
          return [...nonGifts, ...filteredGifts.slice(0, targetGiftCount)];
        }
        return prev;
      }
      if (gifts.length > 0) {
        const giftsToRemove = gifts.slice(targetGiftCount);
        return nonGifts.concat(giftsToRemove.map((g) => ({ ...g })).filter((g) => !gifts.some((fg) => fg.sku === g.sku)));
      }
      return prev;
    });
  }, [shouldHaveGifts, tieredGiftCount]);

  useEffect(() => {
    if (shouldHaveGifts && !wasGiftAddedRef.current) {
      const giftNames = tieredGiftCount === 3 ? 'Socks, Insole & Shiner' : tieredGiftCount === 2 ? 'Socks & Insole' : '';
      notify(`Free Gift ${tieredGiftCount > 0 ? 'Pair' : ''} ${tieredGiftCount} unlocked! ${giftNames} added FREE to your bag.`);
    }
    wasGiftAddedRef.current = shouldHaveGifts;
  }, [shouldHaveGifts, tieredGiftCount, notify]);

  useEffect(() => {
    try {
      localStorage.setItem(BAG_KEY, JSON.stringify(items));
    } catch {}
  }, [items]);

  useEffect(() => {
    try {
      if (promo?.code) localStorage.setItem(PROMO_KEY, JSON.stringify(promo));
      else localStorage.removeItem(PROMO_KEY);
    } catch {}
  }, [promo]);

  useEffect(() => {
    try {
      localStorage.setItem(CHOICE_KEY, benefitChoice);
    } catch {}
  }, [benefitChoice]);

  useEffect(() => {
    if (promo?.code) {
      api
        .post('/promo/validate', { code: promo.code })
        .then((res) => {
          if (res.data?.valid) setPromo({ code: res.data.code, percent: res.data.percent });
          else setPromo(null);
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const setBenefitChoice = useCallback((choice) => {
    setBenefitChoiceState(choice === 'promo' ? 'promo' : 'gift');
  }, []);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(
    (product, size = '', width = '', qty = 1, openDrawerAfter = true) => {
      if (!product || !product.sku) return;
      if (String(product.sku).startsWith('free-gift-')) return;
      const price = Number(product.price) || 0;
      const chosenSize = size || product.cardSizes?.[0] || product.sizes?.[0] || 'US 11';
      const newItem = {
        sku: product.sku,
        name: product.name,
        size: chosenSize,
        width: '',
        price,
        qty: Math.max(1, Number(qty) || 1),
        image: product.image || product.images?.[0] || product.img || '',
        isGiftCard: false,
      };
      setItems((prev) => {
        const idx = prev.findIndex((i) => !i.isFreeGift && lineKey(i) === lineKey(newItem));
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], qty: copy[idx].qty + newItem.qty };
          return copy;
        }
        return [...prev, newItem];
      });
      notify(`${product.name} (${chosenSize}) added to bag.`);
      if (openDrawerAfter) setIsOpen(true);
    },
    [notify]
  );

  const addGiftCard = useCallback(
    (amount) => {
      const value = Number(amount) || 10000;
      const sku = `egift-${value}`;
      const newItem = {
        sku,
        name: `Big Man Shoes E-Gift Card (${formatRs(value)})`,
        size: 'Digital',
        width: 'Email Delivery',
        price: value,
        qty: 1,
        image: '/images/gift-box.jpg',
        isGiftCard: true,
      };
      setItems((prev) => {
        const idx = prev.findIndex((i) => !i.isFreeGift && lineKey(i) === lineKey(newItem));
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
          return copy;
        }
        return [...prev, newItem];
      });
      notify(`${formatRs(value)} E-Gift Card added to bag.`);
      setIsOpen(true);
    },
    [notify]
  );

  const updateQty = useCallback((key, delta) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.isFreeGift || lineKey(item) !== key) return item;
          const nextQty = item.qty + delta;
          return nextQty > 0 ? { ...item, qty: nextQty } : null;
        })
        .filter(Boolean)
    );
  }, []);

  const removeItem = useCallback((key) => {
    setItems((prev) => prev.filter((i) => i.isFreeGift || lineKey(i) !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setBenefitChoiceState('gift');
    wasGiftAddedRef.current = false;
  }, []);

  const clearPromo = useCallback(() => {
    setPromo(null);
    setPromoMessage(null);
  }, []);

  const applyPromo = useCallback(
    async (code, explicitSubtotal) => {
      const trimmed = String(code || '').trim();
      if (!trimmed) {
        setPromoMessage({ type: 'error', text: 'Please enter a promo code.' });
        return { valid: false };
      }
      const subtotalForCheck =
        explicitSubtotal !== undefined
          ? Number(explicitSubtotal)
          : items.reduce((sum, i) => sum + i.price * i.qty, 0);
      setPromoLoading(true);
      try {
        const res = await api.post('/promo/validate', { code: trimmed, subtotal: subtotalForCheck });
        if (res.data?.valid) {
          const applied = { code: res.data.code, percent: res.data.percent };
          setPromo(applied);
          let text = res.data.message;
          if (mode === 'either' && giftQualified) {
            setBenefitChoiceState('promo');
            text = `${text} Promo selected - free gifts removed. You can switch back to gifts in your bag.`;
          }
          setPromoMessage({ type: 'success', text });
          notify(text);
          return applied;
        }
        setPromoMessage({ type: 'error', text: res.data?.message || 'Invalid promo code.' });
        return { valid: false };
      } catch (err) {
        const msg = err?.response?.data?.message || 'Could not validate promo code.';
        setPromoMessage({ type: 'error', text: msg });
        return { valid: false };
      } finally {
        setPromoLoading(false);
      }
    },
    [items, mode, giftQualified, notify]
  );

  const totals = useMemo(() => {
    const count = items.reduce((sum, i) => sum + (i.isFreeGift ? 0 : i.qty), 0);
    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const shoePairs = countShoePairs(items);
    const promoBlocked = Boolean(promo?.code) && !allowPromoNow;
    const discount =
      promo?.code && allowPromoNow ? Math.min(subtotal, Math.round((subtotal * (promo.percent || 0)) / 100)) : 0;
    const payableCount = items.filter((i) => !i.isFreeGift).length;
    const shippingFee =
      payableCount === 0
        ? 0
        : shoePairs === 0 || subtotal - discount >= settings.freeShippingThreshold
          ? 0
          : settings.deliveryFee;
    const total = Math.max(0, subtotal - discount + shippingFee);
    const giftBoxIncluded = shouldHaveGifts;
    const giftBoxProgress = Math.min(100, Math.round((shoePairs / (tieredGiftCount + 1)) * 100));
    const shoePairsNeeded = tieredGiftCount === 3 ? Math.max(0, 4 - shoePairs) : tieredGiftCount === 2 ? Math.max(0, 3 - shoePairs) : Math.max(0, 2 - shoePairs);
    return {
      count,
      subtotal,
      shoePairs,
      shoePairsNeeded,
      discount,
      shippingFee,
      total,
      giftBoxIncluded,
      giftQualified,
      giftBoxProgress,
      requiredPairs,
      promoBlocked,
      allowPromoNow,
    };
  }, [items, promo, settings.freeShippingThreshold, settings.deliveryFee, requiredPairs, allowPromoNow, shouldHaveGifts, giftQualified]);

  const value = {
    items,
    promo,
    promoMessage,
    promoLoading,
    isOpen,
    toast,
    benefitChoice,
    setBenefitChoice,
    promoGiftMode: mode,
    giftEnabled,
    ...totals,
    addItem,
    addGiftCard,
    updateQty,
    removeItem,
    clearCart,
    applyPromo,
    clearPromo,
    openCart,
    closeCart,
    notify,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
