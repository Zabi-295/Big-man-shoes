import React, { useCallback, useEffect, useState } from 'react';
import { adminApi, apiErrorMessage } from '../../api/client';
import { formatDate, formatRs, statusBadgeClass } from '../../utils/format';

function BarChart({ data, valueKey = 'revenue', labelKey = 'label', testId }) {
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey] || 0)));
  return (
    <div className="flex items-end gap-2 h-48 pt-6 px-1" data-testid={testId}>
      {data.map((d, i) => {
        const val = Number(d[valueKey] || 0);
        const pct = val > 0 ? Math.max(6, Math.round((val / max) * 100)) : 2;
        return (
          <div key={i} className="flex-1 min-w-0 flex flex-col items-center h-full justify-end group relative">
            <span className="font-label text-[10px] text-on-surface-variant mb-1 truncate max-w-full">
              {val > 0 ? `${Math.round(val / 1000)}k` : '0'}
            </span>
            <div
              title={`${d[labelKey]}: ${valueKey === 'revenue' ? formatRs(val) : val}`}
              style={{ height: `${pct}%` }}
              className={`w-full max-w-10 rounded-t transition-all ${val > 0 ? 'bg-primary group-hover:bg-secondary' : 'bg-surface-container-high'}`}
            />
            <span className="mt-2 font-label text-[10px] text-on-surface-variant text-center leading-tight line-clamp-2 w-full">
              {d[labelKey]}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function AnalyticsPanel() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.get('/analytics');
      setAnalytics(res.data.analytics);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <div className="bg-surface-container-lowest border border-outline-variant rounded p-8 text-center font-body text-body-md text-on-surface-variant">Loading sales analytics...</div>;
  }
  if (error || !analytics) {
    return (
      <div className="bg-red-50 border border-red-200 text-error rounded p-gutter-md flex items-center justify-between">
        <span>{error || 'Analytics unavailable.'}</span>
        <button type="button" onClick={load} className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm">Retry</button>
      </div>
    );
  }

  const p = analytics.periods || {};
  const gift = analytics.giftSummary || { totalGiftOrders: 0, totalGiftItems: 0, recentGiftOrders: [] };

  const cards = [
    { label: 'Today', data: p.today, compareLabel: 'Yesterday', compare: p.yesterday },
    { label: 'Last 7 Days (Weekly)', data: p.last7Days, compareLabel: 'Prev 7 Days', compare: p.prev7Days },
    { label: 'Last 30 Days', data: p.last30Days, compareLabel: 'Prev 30 Days', compare: p.prev30Days },
    { label: 'This Month', data: p.thisMonth, compareLabel: 'Last Month', compare: p.lastMonth },
  ];

  return (
    <div className="space-y-gutter-lg" data-testid="analytics-panel">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div>
          <h2 className="font-headline text-headline-md text-on-surface">Sales Analytics (Weekly &amp; Monthly)</h2>
          <p className="font-body text-body-md text-on-surface-variant">Cancelled orders are excluded. Updated in real time from your orders.</p>
        </div>
        <button type="button" onClick={load} className="px-gutter-md py-2 rounded border border-outline-variant font-label text-label-md text-on-surface hover:border-primary">
          Refresh Analytics
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        {cards.map((c) => (
          <div key={c.label} className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-md">
            <span className="font-label text-label-sm text-primary uppercase">{c.label}</span>
            <p className="font-label text-headline-md text-on-surface mt-2 tabular-nums">{formatRs(c.data?.revenue || 0)}</p>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-label text-label-sm text-on-surface-variant">
              <span>{c.data?.orders || 0} orders</span>
              <span>{c.data?.pairs || 0} pairs</span>
              <span>{c.data?.giftOrders || 0} gift orders</span>
            </div>
            <div className="mt-3 pt-3 border-t border-outline-variant font-body text-body-md text-on-surface-variant flex items-center justify-between">
              <span>{c.compareLabel}</span>
              <span className="font-label text-label-md text-on-surface">{formatRs(c.compare?.revenue || 0)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-lg">
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-md overflow-hidden">
          <h3 className="font-headline text-title-lg text-on-surface">Weekly Sales (Last 8 Weeks)</h3>
          <p className="font-body text-body-md text-on-surface-variant">Weekly revenue bars in PKR (k = thousand)</p>
          <BarChart data={analytics.weekly || []} testId="weekly-chart" />
          <div className="mt-gutter-sm overflow-x-auto">
            <table className="w-full text-left font-body text-body-md">
              <thead>
                <tr className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant">
                  <th className="py-2 pr-2">Week</th>
                  <th className="py-2 px-2">Revenue</th>
                  <th className="py-2 px-2">Orders</th>
                  <th className="py-2 pl-2">Gifts</th>
                </tr>
              </thead>
              <tbody>
                {[...(analytics.weekly || [])].reverse().slice(0, 4).map((w, i) => (
                  <tr key={i} className="border-b border-outline-variant/50 last:border-0">
                    <td className="py-2 pr-2">{w.label}</td>
                    <td className="py-2 px-2 font-label text-label-md">{formatRs(w.revenue)}</td>
                    <td className="py-2 px-2">{w.orders}</td>
                    <td className="py-2 pl-2">{w.giftOrders}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-md overflow-hidden">
          <h3 className="font-headline text-title-lg text-on-surface">Monthly Sales (Last 6 Months)</h3>
          <p className="font-body text-body-md text-on-surface-variant">Calendar month revenue, orders and pairs sold</p>
          <div className="mt-gutter-md space-y-3">
            {(analytics.monthly || []).map((m) => {
              const max = Math.max(1, ...(analytics.monthly || []).map((x) => Number(x.revenue || 0)));
              const pct = m.revenue > 0 ? Math.max(4, Math.round((m.revenue / max) * 100)) : 1;
              return (
                <div key={m.key} className="space-y-1">
                  <div className="flex items-center justify-between font-label text-label-sm">
                    <span className="text-on-surface">{m.label}</span>
                    <span className="text-primary">{formatRs(m.revenue)} · {m.orders} orders</span>
                  </div>
                  <div className="h-3 bg-surface-container rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${m.revenue > 0 ? 'bg-primary' : 'bg-surface-container-high'}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-lg">
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-md overflow-hidden">
          <h3 className="font-headline text-title-lg text-on-surface">Daily Sales (Last 14 Days)</h3>
          <BarChart data={analytics.daily || []} testId="daily-chart" />
        </section>

        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-md overflow-hidden">
          <h3 className="font-headline text-title-lg text-on-surface mb-3">Top Selling Products (Last 30 Days)</h3>
          {analytics.topProducts?.length ? (
            <div className="divide-y divide-outline-variant">
              {analytics.topProducts.map((t) => (
                <div key={t.sku} className="py-2.5 flex items-center gap-3">
                  {t.image && <img src={t.image} alt={t.name} className="w-10 h-10 rounded object-cover bg-surface-container" />}
                  <div className="flex-1 min-w-0">
                    <p className="font-title text-body-md text-on-surface truncate">{t.name}</p>
                    <p className="font-label text-label-sm text-on-surface-variant">{t.qty} pairs sold</p>
                  </div>
                  <span className="font-label text-label-md text-primary">{formatRs(t.revenue)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="font-body text-body-md text-on-surface-variant py-6 text-center">No product sales recorded in the last 30 days yet.</p>
          )}
        </section>
      </div>

      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-md" data-testid="gift-tracking-section">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm mb-gutter-md">
          <div>
            <h3 className="font-headline text-title-lg text-on-surface">Free Gifts Given — Tracking</h3>
            <p className="font-body text-body-md text-on-surface-variant">Which customer received gifts, what items were packed, and when.</p>
          </div>
          <div className="flex flex-wrap gap-gutter-sm">
            <span className="bg-primary-container text-on-primary-container px-3 py-1.5 rounded font-label text-label-sm">{gift.totalGiftOrders} gift orders</span>
            <span className="bg-secondary-container text-on-secondary-container px-3 py-1.5 rounded font-label text-label-sm">{gift.totalGiftItems} gift items given</span>
          </div>
        </div>

        {gift.recentGiftOrders?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-md">
              <thead>
                <tr className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant">
                  <th className="py-2 pr-3">Date / Time Given</th>
                  <th className="py-2 px-3">Order #</th>
                  <th className="py-2 px-3">Customer</th>
                  <th className="py-2 px-3">Gifts Included</th>
                  <th className="py-2 pl-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {gift.recentGiftOrders.map((o) => (
                  <tr key={o._id}>
                    <td className="py-2.5 pr-3 whitespace-nowrap">{formatDate(o.createdAt)}</td>
                    <td className="py-2.5 px-3 font-label text-label-md text-primary">{o.orderNumber}</td>
                    <td className="py-2.5 px-3">
                      <p className="font-semibold">{o.customer?.fullName}</p>
                      <p className="text-on-surface-variant text-label-sm">{o.customer?.city} · {o.customer?.phone}</p>
                    </td>
                    <td className="py-2.5 px-3">
                      {o.items?.length ? (
                        <span>{o.items.map((i) => `${i.name} (x${i.qty})`).join(', ')}</span>
                      ) : (
                        <span className="text-on-surface-variant">Gift packaging box</span>
                      )}
                    </td>
                    <td className="py-2.5 pl-3">
                      <span className={`px-2 py-0.5 rounded-full border font-label text-label-sm ${statusBadgeClass(o.status)}`}>{o.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="font-body text-body-md text-on-surface-variant py-6 text-center bg-surface rounded">
            No free gift orders yet. Orders that include free gifts (either via gift benefit or admin gift toggle) will appear here with date &amp; time.
          </p>
        )}
      </section>
    </div>
  );
}
