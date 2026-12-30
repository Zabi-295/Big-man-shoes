import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import SectionLink from './SectionLink';
import SearchModal from './SearchModal';

const NAV_ITEMS = [
  { label: 'HOME', to: '/', exact: true },
  { label: 'MENS', to: '/men' },
  { label: 'LADIES', to: '/women' },
  { label: 'KIDS', to: '/kids' },
  { label: 'SALES -30%', to: '/sale', highlight: true },
  { label: 'GIFTS', to: '/gifts' },
];

export default function Header({ variant = 'hero' }) {
  const { count, openCart } = useCart();
  const { settings } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleNavClick = (item) => {
    setMobileOpen(false);
    if (!item.to.startsWith('#')) {
      navigate(item.to);
    }
  };

  const isActive = (item) => {
    if (item.to.startsWith('#')) return false;
    const [path, qs] = item.to.split('?');
    if (item.exact) return location.pathname === path && !location.search;
    if (location.pathname !== path) return false;
    if (!qs) return true;
    return location.search.includes(qs);
  };

  const headerContent = (
    <>
      <header className="flex items-center justify-between gap-2 sm:gap-gutter-md py-gutter-sm">
        <Link to="/" className="flex items-center gap-2 sm:gap-gutter-sm shrink min-w-0" aria-label="Big Man Shoes Home">
          <img src={settings.logoIcon || '/logo/logo-icon.png'} alt={`${settings.storeName} emblem`} className="h-9 w-9 sm:h-12 sm:w-12 object-contain shrink-0" />
          <div className="flex flex-col min-w-0">
            <span className="font-headline text-[13px] sm:text-title-md text-on-surface tracking-tight leading-tight truncate max-w-[118px] min-[420px]:max-w-[170px] sm:max-w-none">
              {String(settings.storeName || 'BIG MAN SHOES').toUpperCase()}
            </span>
            <span className="font-label text-[8px] sm:text-[10px] tracking-[0.16em] sm:tracking-[0.2em] text-secondary leading-tight mt-0.5 truncate max-w-[118px] min-[420px]:max-w-[170px] sm:max-w-none">
              {settings.storeSlogan}
            </span>
          </div>
        </Link>

        <nav aria-label="Primary" className="hidden lg:flex items-center gap-4 xl:gap-7">
          {NAV_ITEMS.map((item) => (
            <SectionLink
              key={item.label}
              href={item.to}
              onClick={() => handleNavClick(item)}
              className={`font-label text-xs xl:text-label-md whitespace-nowrap transition-colors ${
                isActive(item)
                  ? 'text-primary underline underline-offset-8 decoration-2'
                  : item.highlight
                    ? 'text-primary hover:text-secondary'
                    : 'text-on-surface hover:text-primary'
              }`}
            >
              {item.label}
            </SectionLink>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search footwear"
            className="inline-flex items-center justify-center w-9 h-9 rounded border border-outline-variant text-on-surface hover:border-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">search</span>
          </button>

          <button
            type="button"
            onClick={openCart}
            aria-label="Open shopping bag"
            className="inline-flex items-center gap-1 sm:gap-1.5 bg-primary text-on-primary px-2 sm:px-gutter-md py-2 rounded font-body text-label-md sm:text-label-lg hover:bg-secondary transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              shopping_bag
            </span>
            <span className="hidden sm:inline">Bag</span>
            <span className="font-label text-label-sm bg-surface-container-lowest text-on-surface px-1.5 py-0.5 rounded-full tabular-nums">
              {count}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-outline-variant text-on-surface hover:border-primary"
          >
            <span className="material-symbols-outlined text-[20px]">{mobileOpen ? 'close' : 'menu'}</span>
          </button>
        </div>
      </header>

      {mobileOpen && (
        <nav className="lg:hidden pb-gutter-md pt-gutter-xs flex flex-col gap-1 border-t border-outline-variant">
          {NAV_ITEMS.map((item) => (
            <SectionLink
              key={item.label}
              href={item.to}
              onClick={() => handleNavClick(item)}
              className={`py-2.5 px-gutter-sm rounded font-label text-label-md hover:bg-surface-container-low hover:text-primary ${
                isActive(item) || item.highlight ? 'text-primary bg-primary-container/30' : 'text-on-surface'
              }`}
            >
              {item.label}
            </SectionLink>
          ))}
          <div className="grid grid-cols-2 gap-2 mt-1">
            <Link to="/shop?cat=dress" onClick={() => setMobileOpen(false)} className="py-2 px-2 text-center rounded bg-surface font-label text-label-sm text-on-surface border border-outline-variant">
              Formal &amp; Dress
            </Link>
            <Link to="/shop?cat=athletic" onClick={() => setMobileOpen(false)} className="py-2 px-2 text-center rounded bg-surface font-label text-label-sm text-on-surface border border-outline-variant">
              Casual &amp; Athletic
            </Link>
          </div>
          <div className="border-t border-outline-variant mt-1 pt-2 grid grid-cols-3 gap-2">
            <Link to="/track-order" onClick={() => setMobileOpen(false)} className="text-center py-2 rounded bg-surface-container-low font-label text-label-sm text-on-surface">
              Track Order
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="text-center py-2 rounded bg-surface-container-low font-label text-label-sm text-on-surface">
              About
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="text-center py-2 rounded bg-surface-container-low font-label text-label-sm text-on-surface">
              Contact
            </Link>
          </div>
        </nav>
      )}

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );

  if (variant === 'sticky') {
    return (
      <div className="sticky top-0 z-30 bg-surface-container-lowest/95 backdrop-blur border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl">{headerContent}</div>
      </div>
    );
  }

  return headerContent;
}
