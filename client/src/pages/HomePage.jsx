import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import HeroSection from '../components/home/HeroSection';
import CategoryStrip from '../components/home/CategoryStrip';
import BestSellers from '../components/home/BestSellers';
import EngineeringSection from '../components/home/EngineeringSection';
import PromisesStrip from '../components/home/PromisesStrip';
import ProductCard from '../components/ProductCard';
import { FALLBACK_SALE_PRODUCTS } from '../components/home/FlashSaleGrid';
import { useStore } from '../context/StoreContext';

const FALLBACK_SPOTLIGHT = [
  { sku: 'aero-runner', name: 'Stride Aero Runner', sub: 'Everyday Athletic • Anti-Slip', price: 10500, img: '/images/aero-2.jpg' },
  { sku: 'mayfair-oxford', name: 'Mayfair Cap-Toe Oxford', sub: 'Dress Leather • Cognac Calfskin', price: 18000, img: '/images/mayfair-1.jpg' },
  { sku: 'metro-court', name: 'Metro Court Low', sub: 'Everyday Casual • Chalk & Sand', price: 13500, img: '/images/court-1.jpg' },
  { sku: 'kensington-loafer', name: 'Kensington Penny Loafer', sub: 'Dress Suede • Espresso', price: 14000, img: '/images/loafer-1.jpg' },
  { sku: 'trail-stride', name: 'Ridge Trail Trainer', sub: 'All-Terrain • Trail Grip', price: 12750, img: '/images/trail-1.jpg' },
];

const DEPARTMENTS = [
  {
    key: 'men',
    testId: 'dept-card-men',
    title: "MEN'S SHOES",
    sub: 'Sizes US 6, 7, 8, 9, 10, 11, 12',
    desc: 'Formal oxfords, loafers & athletic sneakers in extended sizes.',
    href: '/men',
    img: '/images/mayfair-1.jpg',
  },
  {
    key: 'women',
    testId: 'dept-card-women',
    title: "LADIES' SHOES",
    sub: 'Sizes US 4 to 10',
    desc: 'Comfort loafers, elegant oxfords & everyday court sneakers.',
    href: '/women',
    img: '/images/loafer-1.jpg',
  },
  {
    key: 'kids',
    testId: 'dept-card-kids',
    title: "KIDS' SHOES",
    sub: 'Sizes US 10K to US 5',
    desc: 'School-ready dress shoes & cushioned sports runners for kids.',
    href: '/kids',
    img: '/images/aero-2.jpg',
  },
];

export default function HomePage() {
  const { settings } = useStore();
  const [data, setData] = useState(null);
  const [collections, setCollections] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get('/storefront')
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch(() => {});
    api
      .get('/collections')
      .then((res) => {
        if (active) setCollections(res.data.collections || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="flex-1 overflow-x-hidden">
      <HeroSection slides={data?.hero} />

      <section id="flash-sale-home" className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl pt-gutter-lg">
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md sm:p-gutter-lg mb-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-md text-primary uppercase flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">local_fire_department</span>
              WINTER SALE • LIVE NOW
            </span>
            <h2 className="font-headline text-headline-lg sm:text-display-md-mobile text-on-surface mt-1">{settings.texts?.saleTitle || 'Winter Mega Sale'}</h2>
            <p className="font-body text-body-md text-on-surface-variant mt-1">{settings.texts?.saleSubtitle || 'Up to 30% OFF on selected formal & athletic styles.'}</p>
          </div>
          <Link to="/sale" className="inline-flex items-center gap-2 bg-primary text-on-primary px-gutter-lg py-2.5 rounded font-body text-label-lg hover:bg-secondary transition-colors">
            <span>Shop Sale</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md sm:gap-gutter-lg">
          {(data?.saleProducts?.length ? data.saleProducts : FALLBACK_SALE_PRODUCTS).slice(0, 4).map((p) => (
            <ProductCard key={p.sku} product={p} />
          ))}
        </div>
      </section>

      <CategoryStrip categories={data?.categories} />

      <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl pb-gutter-xl">
        <div className="flex flex-wrap items-end justify-between gap-gutter-sm mb-gutter-lg">
          <div>
            <span className="font-label text-label-md text-primary uppercase">DEPARTMENTS FOR EVERYONE</span>
            <h2 className="font-headline text-headline-lg sm:text-display-md text-on-surface mt-1">Shop by Department</h2>
          </div>
          <Link to="/shop" className="font-label text-label-md text-primary hover:underline inline-flex items-center gap-1">
            View Full Catalog
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          {DEPARTMENTS.map((d) => (
            <Link
              key={d.key}
              to={d.href}
              data-testid={d.testId}
              className="group bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden hover:border-primary hover:shadow-lg transition-all flex flex-col"
            >
              <div className="aspect-[16/10] bg-surface-container-low overflow-hidden relative">
                <img src={d.img} alt={d.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute bottom-3 left-3 bg-primary text-on-primary px-3 py-1 rounded font-label text-label-sm">{d.sub}</span>
              </div>
              <div className="p-gutter-lg flex items-center justify-between gap-gutter-sm">
                <div>
                  <h3 className="font-headline text-headline-md text-on-surface group-hover:text-primary">{d.title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant mt-1">{d.desc}</p>
                </div>
                <span className="material-symbols-outlined text-[28px] text-primary shrink-0 transition-transform group-hover:translate-x-1">arrow_forward</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {collections.length > 0 && (
        <section data-testid="home-collections-section" className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl pb-gutter-xl">
          <div className="flex flex-wrap items-end justify-between gap-gutter-sm mb-gutter-lg">
            <div>
              <span className="font-label text-label-md text-secondary uppercase">CURATED STYLES</span>
              <h2 className="font-headline text-headline-lg sm:text-display-md text-on-surface mt-1">Featured Collections</h2>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
            {collections.map((c) => (
              <Link
                key={c._id}
                to={`/collection/${c.slug}`}
                data-testid={`collection-card-${c.slug}`}
                className="group bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden hover:border-primary transition-colors flex flex-col"
              >
                <div className="aspect-[16/9] bg-surface-container-low overflow-hidden relative">
                  {c.image && <img src={c.image} alt={c.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />}
                  {c.badge && (
                    <span className="absolute top-3 left-3 bg-secondary-container text-on-secondary-container px-2.5 py-1 rounded font-label text-label-sm">
                      {c.badge}
                    </span>
                  )}
                </div>
                <div className="p-gutter-md flex flex-col gap-1 flex-1">
                  <h3 className="font-headline text-headline-sm text-on-surface group-hover:text-primary">{c.name}</h3>
                  {c.subtitle && <p className="font-body text-body-md text-on-surface-variant">{c.subtitle}</p>}
                  <span className="mt-auto pt-2 font-label text-label-sm text-primary">
                    Explore {c.productCount || c.products?.length || 0} styles →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <BestSellers
        items={data?.spotlight || FALLBACK_SPOTLIGHT}
        title={settings.texts?.bestSellersTitle}
        subtitle={settings.texts?.bestSellersSub}
      />
      <EngineeringSection />
      <PromisesStrip />
      <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl pb-gutter-xl grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        <Link
          to="/sale"
          className="group relative overflow-hidden rounded bg-primary text-on-primary p-gutter-lg flex items-center justify-between gap-gutter-md hover:bg-secondary transition-colors"
        >
          <div>
            <span className="font-label text-label-sm text-primary-container flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]">ac_unit</span>
              WINTER SALE • LIVE NOW
            </span>
            <h3 className="font-headline text-headline-md mt-1.5">{settings.texts?.saleTitle || 'Winter Mega Sale'} • Up to 30% OFF</h3>
            <p className="font-body text-body-md text-primary-container mt-1">Visit our dedicated Winter Sale page →</p>
          </div>
          <span className="material-symbols-outlined text-[32px] shrink-0 transition-transform group-hover:translate-x-1">arrow_forward</span>
        </Link>
        <Link
          to="/gifts"
          className="group bg-surface-container-lowest border border-outline-variant rounded p-gutter-lg flex items-center justify-between gap-gutter-md hover:border-primary transition-colors"
        >
          <div>
            <span className="font-label text-label-sm text-secondary flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]">featured_seasonal_and_gifts</span>
              GIFTS &amp; BUNDLES
            </span>
            <h3 className="font-headline text-headline-md text-on-surface mt-1.5">Free Care Trio + E-Gift Cards</h3>
            <p className="font-body text-body-md text-on-surface-variant mt-1">Free Socks, Insole &amp; Shiner offers →</p>
          </div>
          <span className="material-symbols-outlined text-[32px] text-primary shrink-0 transition-transform group-hover:translate-x-1">arrow_forward</span>
        </Link>
      </section>
    </main>
  );
}
