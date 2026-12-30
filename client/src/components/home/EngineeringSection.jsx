import React from 'react';

export default function EngineeringSection() {
  return (
    <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-gutter-lg sm:py-gutter-xl border-t border-outline-variant">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl items-center">
        <div className="md:col-span-5">
          <div className="rounded overflow-hidden border border-outline-variant bg-surface-container-low aspect-[4/5]">
            <img src="/images/mayfair-1.jpg" alt="Premium leather footwear construction detail" className="w-full h-full object-cover" loading="lazy" />
          </div>
        </div>

        <div className="md:col-span-7 flex flex-col gap-gutter-lg">
          <div>
            <span className="font-label text-label-md text-primary uppercase">COMFORT ENGINEERING</span>
            <h2 className="font-headline text-headline-lg md:text-display-md-mobile text-on-surface mt-2">
              Built for the Long Walk
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant mt-gutter-sm max-w-prose">
              Advanced materials and ergonomic engineering for stability, comfort, and control.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="bg-surface-container-low border border-outline-variant rounded p-gutter-md">
              <span className="material-symbols-outlined text-[24px] text-primary">straighten</span>
              <h3 className="font-title text-title-md text-on-surface mt-2">Comfort Fit</h3>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                Supportive shape designed for everyday comfort.
              </p>
            </div>
            <div className="bg-surface-container-low border border-outline-variant rounded p-gutter-md">
              <span className="material-symbols-outlined text-[24px] text-primary">air</span>
              <h3 className="font-title text-title-md text-on-surface mt-2">Breathable Lining</h3>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                Soft leather interior keeps feet dry and cool for daily 8+ hour wear.
              </p>
            </div>
            <div className="bg-surface-container-low border border-outline-variant rounded p-gutter-md">
              <span className="material-symbols-outlined text-[24px] text-primary">layers</span>
              <h3 className="font-title text-title-md text-on-surface mt-2">Cushioned Midsole</h3>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                Dual-density foam absorbs shock and reduces heel impact on every step.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
