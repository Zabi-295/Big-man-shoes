import React, { useEffect, useState } from 'react';

const TABLES = {
  men: [
    { us: 'US 6', uk: 'UK 5', eu: 'EU 38.5', cm: '24.4 cm' },
    { us: 'US 7', uk: 'UK 6', eu: 'EU 40', cm: '25.0 cm' },
    { us: 'US 8', uk: 'UK 7', eu: 'EU 41', cm: '25.4 cm' },
    { us: 'US 9', uk: 'UK 8', eu: 'EU 42', cm: '26.2 cm' },
    { us: 'US 10', uk: 'UK 9', eu: 'EU 43', cm: '27.1 cm' },
    { us: 'US 11', uk: 'UK 10', eu: 'EU 44', cm: '27.9 cm' },
    { us: 'US 12', uk: 'UK 11', eu: 'EU 45', cm: '28.8 cm' },
  ],
  women: [
    { us: 'US 4', uk: 'UK 1.5', eu: 'EU 35', cm: '22.1 cm' },
    { us: 'US 5', uk: 'UK 2.5', eu: 'EU 36', cm: '22.8 cm' },
    { us: 'US 6', uk: 'UK 3.5', eu: 'EU 37', cm: '23.5 cm' },
    { us: 'US 7', uk: 'UK 4.5', eu: 'EU 38', cm: '24.1 cm' },
    { us: 'US 8', uk: 'UK 5.5', eu: 'EU 39', cm: '24.8 cm' },
    { us: 'US 9', uk: 'UK 6.5', eu: 'EU 40', cm: '25.5 cm' },
    { us: 'US 10', uk: 'UK 7.5', eu: 'EU 41', cm: '26.2 cm' },
  ],
  kids: [
    { us: 'US 10K', uk: 'UK 9.5', eu: 'EU 27', cm: '16.8 cm' },
    { us: 'US 11K', uk: 'UK 10.5', eu: 'EU 28', cm: '17.4 cm' },
    { us: 'US 12K', uk: 'UK 11.5', eu: 'EU 29', cm: '18.0 cm' },
    { us: 'US 13K', uk: 'UK 12.5', eu: 'EU 30.5', cm: '18.7 cm' },
    { us: 'US 1', uk: 'UK 13', eu: 'EU 31.5', cm: '19.4 cm' },
    { us: 'US 2', uk: 'UK 1', eu: 'EU 33', cm: '20.0 cm' },
    { us: 'US 3', uk: 'UK 2', eu: 'EU 34', cm: '20.6 cm' },
    { us: 'US 4', uk: 'UK 3', eu: 'EU 35.5', cm: '21.3 cm' },
    { us: 'US 5', uk: 'UK 4', eu: 'EU 36.5', cm: '22.0 cm' },
  ],
};

const TABS = [
  { key: 'men', label: 'Mens (6-12)' },
  { key: 'women', label: 'Ladies (4-10)' },
  { key: 'kids', label: 'Kids (10K-5)' },
];

export default function SizeGuideModal({ open, onClose, audience = 'men' }) {
  const initialTab = ['men', 'women', 'kids'].includes(audience) ? audience : 'men';
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    if (open) setTab(['men', 'women', 'kids'].includes(audience) ? audience : 'men');
  }, [open, audience]);

  if (!open) return null;
  const ROWS = TABLES[tab] || TABLES.men;

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/30 flex items-center justify-center p-gutter-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between px-gutter-lg py-gutter-md border-b border-outline-variant">
          <h3 className="font-headline text-headline-sm text-on-surface">Size Guide · US, UK & EU</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded border border-outline-variant flex items-center justify-center hover:bg-surface-container-low"
            aria-label="Close size guide"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
        <div className="p-gutter-lg overflow-y-auto">
          <div className="flex flex-wrap gap-2 mb-gutter-md">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`px-3 py-1.5 rounded font-label text-label-sm border transition-colors ${
                  tab === t.key ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant text-on-surface hover:border-primary'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className="font-body text-body-md text-on-surface-variant mb-gutter-md">
            Measure your foot from heel to longest toe in centimetres at the end of the day. Choose the size that matches your foot length for the best fit.
          </p>
          <div className="border border-outline-variant rounded overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-surface-container-low">
                <tr>
                  <th className="px-3 py-2 font-label text-label-md">US</th>
                  <th className="px-3 py-2 font-label text-label-md">UK</th>
                  <th className="px-3 py-2 font-label text-label-md">EU</th>
                  <th className="px-3 py-2 font-label text-label-md">FOOT LENGTH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {ROWS.map((r) => (
                  <tr key={r.us} className="hover:bg-surface-container-low/60">
                    <td className="px-3 py-2 font-label text-label-sm font-bold text-primary">{r.us}</td>
                    <td className="px-3 py-2 font-body text-body-md">{r.uk}</td>
                    <td className="px-3 py-2 font-body text-body-md">{r.eu}</td>
                    <td className="px-3 py-2 font-label text-label-sm tabular-nums">{r.cm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </div>
      </div>
    </div>
  );
}
