import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';
import ProductCard from '../components/ProductCard';

export default function CollectionPage() {
  const { slug } = useParams();
  const [collection, setCollection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/collections/${slug}`)
      .then((res) => {
        if (active) setCollection(res.data.collection || null);
      })
      .catch((err) => {
        if (active) setError(apiErrorMessage(err, 'Collection not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-xl py-gutter-lg sm:py-gutter-xl">
      <nav className="font-label text-label-sm text-on-surface-variant flex flex-wrap items-center gap-2 mb-gutter-md">
        <Link to="/" className="hover:text-primary">Home</Link>
        <span>/</span>
        <span className="text-on-surface">Collections</span>
        {collection && (
          <>
            <span>/</span>
            <span className="text-primary">{collection.name}</span>
          </>
        )}
      </nav>

      {loading ? (
        <div className="space-y-gutter-lg">
          <div className="h-56 rounded border border-outline-variant bg-surface-container-low animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-80 rounded border border-outline-variant bg-surface-container-low animate-pulse" />
            ))}
          </div>
        </div>
      ) : error || !collection ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-xl text-center">
          <span className="material-symbols-outlined text-[48px] text-outline">folder_off</span>
          <h1 className="font-headline text-headline-lg text-on-surface mt-2">{error || 'Collection not found'}</h1>
          <Link to="/shop" className="inline-block mt-gutter-lg bg-primary text-on-primary px-gutter-lg py-3 rounded font-body text-label-lg">
            Browse Full Shop
          </Link>
        </div>
      ) : (
        <>
          <section className="bg-primary text-on-primary rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 mb-gutter-xl shadow-sm">
            <div className="md:col-span-7 p-gutter-lg sm:p-gutter-xl flex flex-col justify-center gap-gutter-sm">
              {collection.badge && (
                <span className="self-start bg-secondary-container text-on-secondary-container px-3 py-1 rounded font-label text-label-sm uppercase">
                  {collection.badge}
                </span>
              )}
              <h1 className="font-headline text-display-md-mobile md:text-display-md uppercase leading-tight">{collection.name}</h1>
              {collection.subtitle && <p className="font-title text-title-lg text-primary-container">{collection.subtitle}</p>}
              {collection.description && <p className="font-body text-body-lg text-white/90 mt-1">{collection.description}</p>}
              <p className="font-label text-label-sm text-secondary-container mt-2">{collection.products?.length || 0} styles in this collection</p>
            </div>
            {collection.image && (
              <div className="md:col-span-5 aspect-[16/10] md:aspect-auto bg-white">
                <img src={collection.image} alt={collection.name} className="w-full h-full object-cover" />
              </div>
            )}
          </section>

          {collection.products?.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
              {collection.products.map((p) => (
                <ProductCard key={p.sku} product={p} />
              ))}
            </div>
          ) : (
            <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-xl text-center">
              <p className="font-title text-title-lg text-on-surface">No active products in this collection yet.</p>
              <p className="font-body text-body-md text-on-surface-variant mt-1">Our team is adding styles — check back soon or explore all footwear.</p>
              <Link to="/shop" className="inline-block mt-gutter-md bg-primary text-on-primary px-gutter-lg py-2.5 rounded font-body text-label-lg">
                Shop All Footwear
              </Link>
            </div>
          )}
        </>
      )}
    </main>
  );
}
