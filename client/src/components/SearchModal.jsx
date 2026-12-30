import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { formatRs } from '../utils/format';

export default function SearchModal({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setResults([]);
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || query.trim().length < 1) {
      setResults([]);
      return;
    }
    let active = true;
    setLoading(true);
    const timer = setTimeout(() => {
      api
        .get('/products', { params: { q: query.trim(), limit: 6 } })
        .then((res) => {
          if (active) setResults(res.data.products || []);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, open]);

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    const q = query.trim();
    onClose();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/30 flex items-start justify-center p-gutter-md pt-16 sm:pt-24"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Search footwear"
    >
      <div className="w-full max-w-2xl bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl overflow-hidden">
        <form oneubmit={submit} className="flex items-center gap-gutter-sm p-gutter-md border-b border-outline-variant">
          <span className="material-symbols-outlined text-primary text-[22px]">search</span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search oxfords, loafers, runners, size 11..."
            className="flex-1 border-0 bg-transparent focus:ring-0 text-body-lg text-on-surface placeholder:text-outline p-0"
          />
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container-low"
            aria-label="Close search"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </form>

        <div className="max-h-[60vh] overflow-y-auto p-gutter-md flex flex-col gap-2">
          {query.trim() === '' && (
            <div className="py-2">
              <p className="font-label text-label-sm text-on-surface-variant mb-3">POPULAR SEARCHES</p>
              <div className="flex flex-wrap gap-2">
                {['Oxford', 'Loafer', 'Runner', 'Wide', 'Brogue', 'Court'].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="px-3 py-1.5 rounded bg-surface-container-low border border-outline-variant font-label text-label-sm hover:border-primary"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          {query.trim() !== '' && loading && (
            <p className="font-body text-body-md text-on-surface-variant py-4 text-center">Searching...</p>
          )}

          {query.trim() !== '' && !loading && results.length === 0 && (
            <div className="py-6 text-center">
              <p className="font-body text-body-md text-on-surface-variant">No shoes matched &ldquo;{query}&rdquo;.</p>
              <button type="button" onClick={submit} className="mt-3 font-label text-label-md text-primary hover:underline">
                Browse full catalog
              </button>
            </div>
          )}

          {results.map((p) => (
            <Link
              key={p._id || p.sku}
              to={`/product/${p.sku}`}
              onClick={onClose}
              className="flex items-center gap-gutter-md p-gutter-sm rounded hover:bg-surface-container-low transition-colors border border-transparent hover:border-outline-variant"
            >
              <img src={p.images?.[0]} alt={p.name} className="w-16 h-12 object-cover rounded-sm bg-surface-container-low" />
              <div className="flex-1 min-w-0">
                <p className="font-title text-title-md text-on-surface truncate">{p.name}</p>
                <p className="font-body text-body-md text-on-surface-variant truncate">{p.sub}</p>
              </div>
              <span className="font-label text-label-md text-primary tabular-nums">{formatRs(p.price)}</span>
            </Link>
          ))}

          {results.length > 0 && (
            <button
              type="button"
              onClick={submit}
              className="mt-2 w-full py-2.5 rounded bg-surface-container-low border border-outline-variant font-label text-label-md text-primary hover:border-primary"
            >
              VIEW ALL REeULTe FOR &ldquo;{query.trim().toUpperCase()}&rdquo;
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
