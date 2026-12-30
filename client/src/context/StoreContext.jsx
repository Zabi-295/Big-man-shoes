import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

export const DEFAULT_TEXTS = {
  promoBarLeft: 'WINTER SALE: UP TO 30% OFF - FREE DELIVERY OVER RS 15,000',
  promoBarRight: 'EXTRA 20% OFF WITH CODE: PRIDE20',
  footerAbout: 'Stride With Pride. Formal leather, casual sneakers, seasonal sales, and luxury footwear gifting for Men, Ladies and Kids.',
  saleBadge: 'Winter Sale Is Live Now',
  saleTitle: 'Winter Mega Sale',
  saleSubtitle: 'Up to 30% OFF formal leather & athletic sneakers with winter deals on selected pairs.',
  saleBonusText: 'Buy 2+ pairs and choose your FREE Gift Trio (Socks + Insole + Shiner)!',
  mensTitle: "Men's Shoes Collection",
  mensSubtitle: 'Sizes US 6 to 12 - Formal leather, casual sneakers & wide-fit comfort for men.',
  ladiesTitle: "Ladies' Shoes Collection",
  ladiesSubtitle: "Sizes US 4 to 10 - Elegant loafers, stylish sneakers & everyday comfort for women.",
  kidsTitle: "Kids' Shoes Collection",
  kidsSubtitle: 'Play, school & casual shoes for kids in growing sizes.',
  giftPageTitle: 'Free Gifts & Care Bundles',
  giftPageSubtitle: 'Unlock our premium Socks, Insole & Shoe Shiner trio with qualifying shoe orders, or explore digital E-Gift Cards.',
  bestSellersTitle: 'Best Sellers Spotlight',
  bestSellersSub: 'Our most-loved wide-fit styles chosen by customers.',
};

export const DEFAULT_SETTINGS = {
  storeName: 'Big Man Shoes',
  storeSlogan: 'STRIDE WITH PRIDE',
  logoIcon: '/logo/logo-icon.png',
  logoFull: '/logo/logo-full.png',
  storePhone: '0326-7249731',
  storeWhatsApp: '923267249731',
  storeEmail: 'info@bigmanshoes.pk',
  storeAddress: 'Main Boulevard, Gulberg III, Lahore, Pakistan',
  jazzcashNumber: '0326-7249731',
  jazzcashTitle: 'Muhammad Jahanzaib',
  easypaisaNumber: '0326-7249731',
  easypaisaTitle: 'Muhammad Jahanzaib',
  deliveryFee: 350,
  freeShippingThreshold: 15000,
  freeGiftBoxThreshold: 20000,
  freeGiftPairsRequired: 2,
  giftEnabled: true,
  promoGiftMode: 'either',
  promoCode: 'PRIDE20',
  promoPercent: 20,
  saleEndAt: '',
  saleDurationHours: 72,
  saleAutoExtend: true,
  winterSnowEnabled: true,
  giftCardAmounts: [5000, 10000, 15000, 25000],
  currency: 'PKR',
  texts: { ...DEFAULT_TEXTS },
};

function mergeSettings(prev, next) {
  if (!next || typeof next !== 'object') return prev;
  return {
    ...prev,
    ...next,
    texts: { ...(prev.texts || DEFAULT_TEXTS), ...(next.texts || {}) },
  };
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await api.get('/settings');
      if (res.data) setSettings((prev) => mergeSettings(prev, res.data));
      return res.data;
    } catch {
      return null;
    }
  }, []);

  const applyLocalSettings = useCallback((patch) => {
    setSettings((prev) => mergeSettings(prev, patch));
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/settings')
      .then((res) => {
        if (active && res.data) setSettings((prev) => mergeSettings(prev, res.data));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <StoreContext.Provider value={{ settings, loaded, refreshSettings, applyLocalSettings }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
