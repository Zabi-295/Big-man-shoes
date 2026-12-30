import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export default function AboutPage() {
  const { settings } = useStore();

  return (
    <main>
      <section className="bg-surface-container-lowest border-b border-outline-variant py-section px-gutter-xl relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute right-[10%] top-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full bg-primary-container/60 blur-3xl" />
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl items-center relative z-10">
          <div>
            <span className="font-label text-label-md text-primary uppercase">OUR STORY · STRIDE WITH PRIDE</span>
            <h1 className="font-headline text-display-md-mobile md:text-display-lg text-on-surface mt-2 uppercase leading-tight">
              Built For Broader Feet. <span className="text-secondary">Made For Big Days.</span>
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant mt-gutter-md text-pretty">
              At Big Man Shoes, we believe premium footwear should fit comfortably from day one. We offer a wide range of sizes across men, women, and kids so everyone can find the right pair.
            </p>
            <p className="font-body text-body-lg text-on-surface-variant mt-gutter-sm text-pretty">
              From full-grain executive oxfords and suede penny loafers to cushioned everyday runners, every pair is chosen on a roomy anatomical last so you can walk tall, stand long, and stride with pride.
            </p>
            <div className="flex flex-wrap gap-gutter-md mt-gutter-xl">
              <Link to="/shop" className="bg-primary text-on-primary px-gutter-lg py-2.5 rounded font-body text-label-lg hover:bg-secondary transition-colors">
                Shop The Collection
              </Link>
              <Link to="/contact" className="bg-surface border border-outline-variant px-gutter-lg py-2.5 rounded font-body text-label-lg text-on-surface hover:border-primary">
                Visit / Contact Us
              </Link>
            </div>
          </div>
          <div className="bg-surface border border-outline-variant rounded-md p-gutter-xl flex flex-col items-center text-center shadow-sm">
            <img src="/logo/logo-full.png" alt="Big Man Shoes — Stride With Pride logo" className="w-full max-w-sm h-auto object-contain" />
            <p className="font-label text-label-md text-primary tracking-widest mt-gutter-md">STRIDE WITH PRIDE</p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-gutter-xl py-section">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg text-center mb-section">
          {[
            { value: 'US 4�?"15', label: 'Extended Size Range' },
            { value: 'Men, Women, Kids', label: 'For Everyone' },
            { value: '60 Days', label: 'Doorstep Size Exchange' },
            { value: 'Nationwide', label: 'Delivery Across Pakistan' },
          ].map((s) => (
            <div key={s.label} className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg">
              <p className="font-headline text-headline-lg text-primary">{s.value}</p>
              <p className="font-label text-label-md text-on-surface-variant mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          <div className="bg-surface-container-low border border-outline-variant rounded p-gutter-lg">
            <span className="material-symbols-outlined text-[28px] text-primary">straighten</span>
            <h3 className="font-headline text-headline-sm text-on-surface mt-2">True Wide-Fit Lasts</h3>
            <p className="font-body text-body-md text-on-surface-variant mt-2">
              We don't just stretch regular shoes — our patterns, toe boxes and insteps are lasted specifically for wider feet to eliminate pinching and blisters.
            </p>
          </div>
          <div className="bg-surface-container-low border border-outline-variant rounded p-gutter-lg">
            <span className="material-symbols-outlined text-[28px] text-primary">workspace_premium</span>
            <h3 className="font-headline text-headline-sm text-on-surface mt-2">Honest Premium Materials</h3>
            <p className="font-body text-body-md text-on-surface-variant mt-2">
              Full-grain calfskin, rich suede, breathable knits and shock-absorbing midsoles — curated for comfort that lasts thousands of daily steps.
            </p>
          </div>
          <div className="bg-surface-container-low border border-outline-variant rounded p-gutter-lg">
            <span className="material-symbols-outlined text-[28px] text-primary">handshake</span>
            <h3 className="font-headline text-headline-sm text-on-surface mt-2">Shop With Confidence</h3>
            <p className="font-body text-body-md text-on-surface-variant mt-2">
              Pay via Cash on Delivery, JazzCash or EasyPaisa. Not the right fit? Our 60-day doorstep exchange makes sizing stress-free. Questions? Call {settings.storePhone}.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
