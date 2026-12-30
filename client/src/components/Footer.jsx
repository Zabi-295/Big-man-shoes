import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';
import { useStore } from '../context/StoreContext';

export default function Footer() {
  const { settings } = useStore();
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleNewsletter(e) {
    e.preventDefault();
    setSubmitting(true);
    setMsg(null);
    try {
      const res = await api.post('/newsletter', { email });
      setMsg({ type: 'success', text: res.data.message });
      setEmail('');
    } catch (err) {
      setMsg({ type: 'error', text: apiErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="bg-surface-container-lowest border-t border-outline-variant py-gutter-xl px-gutter-xl">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <Link to="/" className="inline-flex items-center gap-gutter-sm">
            <img src={settings.logoFull || '/logo/logo-full.png'} alt={`${settings.storeName} logo`} className="h-24 w-auto object-contain" />
          </Link>
          <p className="font-body text-body-md text-on-surface-variant text-balance">
            {settings.texts?.footerAbout}
          </p>
          <p className="font-label text-label-sm text-on-surface-variant mt-1">{settings.storeAddress}</p>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface mb-1">SHOP BY DEPARTMENT</span>
          <Link to="/men" className="text-body-md text-on-surface-variant hover:text-primary">
            Men&apos;s Shoes (US 6-12)
          </Link>
          <Link to="/women" className="text-body-md text-on-surface-variant hover:text-primary">
            Ladies&apos; Shoes (US 4-10)
          </Link>
          <Link to="/kids" className="text-body-md text-on-surface-variant hover:text-primary">
            Kids&apos; Shoes (US 10K-5)
          </Link>
          <Link to="/shop?cat=dress" className="text-body-md text-on-surface-variant hover:text-primary">
            Formal &amp; Dress Shoes
          </Link>
          <Link to="/shop?cat=athletic" className="text-body-md text-on-surface-variant hover:text-primary">
            Casual &amp; Athletic
          </Link>
          <Link to="/sale" className="text-body-md text-on-surface-variant hover:text-primary">
            Winter Sale (-30%)
          </Link>
          <Link to="/gifts" className="text-body-md text-on-surface-variant hover:text-primary">
            Gifts &amp; Free Gift Trio
          </Link>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface mb-1">CUSTOMER CARE</span>
          <Link to="/shop" className="text-body-md text-on-surface-variant hover:text-primary">
            Full Product Catalog
          </Link>
          <Link to="/track-order" className="text-body-md text-on-surface-variant hover:text-primary">
            Track Your Order
          </Link>
          <Link to="/about" className="text-body-md text-on-surface-variant hover:text-primary">
            About Big Man Shoes
          </Link>
          <Link to="/contact" className="text-body-md text-on-surface-variant hover:text-primary">
            Contact &amp; Store Info
          </Link>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-md text-on-surface">VIP SALE ALERTS</span>
          <form onSubmit={handleNewsletter} className="flex gap-gutter-xs">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="flex-1 min-w-0 rounded bg-surface border border-outline-variant px-3 py-2 text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
            <button
              type="submit"
              disabled={submitting}
              className="bg-primary text-on-primary px-gutter-md py-2 rounded text-label-lg hover:bg-secondary disabled:opacity-60"
            >
              {submitting ? '...' : 'Join'}
            </button>
          </form>
          {msg && (
            <span className={`font-label text-label-sm ${msg.type === 'success' ? 'text-success' : 'text-error'}`}>
              {msg.text}
            </span>
          )}
          <p className="font-label text-label-sm text-on-surface-variant">
            Need help? <a href={`tel:${settings.storePhone}`} className="text-primary hover:underline">{settings.storePhone}</a>
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto mt-gutter-xl pt-gutter-md border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
        <p className="font-label text-label-sm text-on-surface-variant">
          © {new Date().getFullYear()} {settings.storeName}. All rights reserved. · {settings.storeSlogan}
        </p>
        <p className="font-label text-label-sm text-on-surface-variant">COD · JazzCash · EasyPaisa · Nationwide Delivery</p>
      </div>
    </footer>
  );
}
