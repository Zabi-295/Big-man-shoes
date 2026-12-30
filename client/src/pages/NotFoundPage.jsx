import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <main className="max-w-3xl mx-auto px-gutter-xl py-section text-center">
      <img src="/logo/logo-icon.png" alt="Big Man Shoes" className="h-24 w-24 mx-auto object-contain mb-gutter-md" />
      <p className="font-label text-headline-lg text-primary">404</p>
      <h1 className="font-headline text-headline-lg text-on-surface mt-2">This Page Stepped Out</h1>
      <p className="font-body text-body-lg text-on-surface-variant mt-2">
        The page you are looking for could not be found. Let's get you back on track.
      </p>
      <div className="flex justify-center gap-gutter-sm mt-gutter-xl">
        <Link to="/" className="bg-primary text-on-primary px-gutter-lg py-2.5 rounded font-body text-label-lg hover:bg-secondary">
          Back to Home
        </Link>
        <Link to="/shop" className="border border-outline-variant bg-surface-container-lowest px-gutter-lg py-2.5 rounded font-body text-label-lg hover:border-primary">
          Shop Footwear
        </Link>
      </div>
    </main>
  );
}
