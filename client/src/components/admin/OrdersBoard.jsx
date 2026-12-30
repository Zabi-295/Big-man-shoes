import React, { useMemo, useState } from 'react';
import { ORDER_STATUSES, formatDate, formatRs, paymentMethodLabel, statusBadgeClass } from '../../utils/format';

export default function OrdersBoard({ orders, loading, onStatusChange, onOpenOrder, onNewManual }) {
  const [viewMode, setViewMode] = useState('board');
  const [orderStatus, setOrderStatus] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [giftsOnly, setGiftsOnly] = useState(false);
  const [dragOverCol, setDragOverCol] = useState('');

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatus !== 'all' && o.status !== orderStatus) return false;
      if (giftsOnly && !(o.giftBoxIncluded || (o.items || []).some((i) => i.isFreeGift))) return false;
      if (!q) return true;
      return (
        o.orderNumber?.toLowerCase().includes(q) ||
        o.customer?.fullName?.toLowerCase().includes(q) ||
        o.customer?.phone?.toLowerCase().includes(q) ||
        o.customer?.city?.toLowerCase().includes(q) ||
        o.paymentDetails?.transactionId?.toLowerCase().includes(q)
      );
    });
  }, [orders, orderStatus, orderSearch, giftsOnly]);

  const columns = useMemo(() => {
    return ORDER_STATUSES.map((status) => ({
      status,
      orders: filteredOrders.filter((o) => o.status === status),
    }));
  }, [filteredOrders]);

  function handleDragStart(e, order) {
    e.dataTransfer.setData('text/plain', order._id);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleDrop(e, status) {
    e.preventDefault();
    setDragOverCol('');
    const id = e.dataTransfer.getData('text/plain');
    const target = orders.find((o) => o._id === id);
    if (target && target.status !== status) {
      onStatusChange(target, status);
    }
  }

  function renderCardInner(o) {
    const giftCount = (o.items || []).filter((i) => i.isFreeGift).length;
    return (
      <>
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-label-md text-primary">{o.orderNumber}</span>
          <span className="font-label text-label-sm text-on-surface-variant">{formatRs(o.total)}</span>
        </div>
        <p className="font-title text-body-md font-semibold text-on-surface mt-1 truncate">{o.customer?.fullName}</p>
        <p className="font-body text-body-md text-on-surface-variant text-label-sm truncate">
          {o.customer?.city} · {o.customer?.phone}
        </p>
        <div className="flex flex-wrap items-center gap-1 mt-2">
          <span className="bg-surface border border-outline-variant px-1.5 py-0.5 rounded font-label text-[10px] text-on-surface-variant">
            {paymentMethodLabel(o.paymentMethod)}
          </span>
          {o.benefitChoice && (
            <span className="bg-primary-container text-on-primary-container px-1.5 py-0.5 rounded font-label text-[10px]">
              {o.benefitChoice === 'gift' ? 'Gift' : 'Promo'}
            </span>
          )}
          {(o.giftBoxIncluded || giftCount > 0) && (
            <span className="bg-secondary-container text-on-secondary-container px-1.5 py-0.5 rounded font-label text-[10px] inline-flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[12px]">redeem</span>
              {giftCount || 'Gift'}
            </span>
          )}
          {o.source === 'manual' && (
            <span className="bg-amber-100 text-warning px-1.5 py-0.5 rounded font-label text-[10px]">Manual</span>
          )}
        </div>
      </>
    );
  }

  return (
    <div className="space-y-gutter-md" data-testid="orders-panel">
      <div className="bg-white rounded-xl border border-black/5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[22px] font-semibold tracking-tight text-on-surface leading-tight">Orders</h2>
            <p className="font-body text-body-md text-on-surface-variant mt-0.5">Drag &amp; drop order cards between status columns, or use the status dropdown.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="new-manual-order-btn"
              onClick={onNewManual}
              className="px-4 py-2.5 rounded-lg bg-primary text-on-primary text-[13px] font-semibold hover:bg-secondary inline-flex items-center gap-1.5 shadow-sm"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              Create order
            </button>
            <div className="inline-flex rounded border border-outline-variant overflow-hidden">
              <button
                type="button"
                data-testid="orders-view-board"
                onClick={() => setViewMode('board')}
                className={`px-3 py-2 font-label text-label-sm ${viewMode === 'board' ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface'}`}
              >
                Board
              </button>
              <button
                type="button"
                data-testid="orders-view-table"
                onClick={() => setViewMode('table')}
                className={`px-3 py-2 font-label text-label-sm ${viewMode === 'table' ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface'}`}
              >
                Table
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={orderSearch}
            onChange={(e) => setOrderSearch(e.target.value)}
            placeholder="Search order #, name, phone, city or TID..."
            className="flex-1 min-w-[200px] rounded border border-outline-variant bg-surface px-3 py-2 font-body text-body-md"
          />
          <select
            value={orderStatus}
            onChange={(e) => setOrderStatus(e.target.value)}
            className="rounded border border-outline-variant bg-surface px-3 py-2 font-label text-label-md"
            aria-label="Filter orders by status"
          >
            <option value="all">All Statuses ({orders.length})</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{s} ({orders.filter((o) => o.status === s).length})</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setGiftsOnly((v) => !v)}
            data-testid="orders-gifts-filter"
            className={`px-3 py-2 rounded border font-label text-label-sm inline-flex items-center gap-1.5 ${
              giftsOnly ? 'bg-secondary-container border-secondary text-on-secondary-container' : 'bg-surface border-outline-variant text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">featured_seasonal_and_gifts</span>
            Gift Orders Only
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded p-8 text-center text-on-surface-variant">Loading orders...</div>
      ) : viewMode === 'board' ? (
        <div className="overflow-x-auto pb-3" data-testid="orders-kanban-board">
          <div className="flex gap-3 min-w-max items-start">
            {columns.map((col) => (
              <div
                key={col.status}
                data-testid={`kanban-col-${col.status}`}
                data-status={col.status}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                }}
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragOverCol(col.status);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) setDragOverCol('');
                }}
                onDrop={(e) => handleDrop(e, col.status)}
                className={`w-64 shrink-0 rounded-lg border p-2.5 transition-colors ${
                  dragOverCol === col.status ? 'bg-primary-container/30 border-primary ring-2 ring-primary/30' : 'bg-surface-container-low border-outline-variant'
                }`}
              >
                <div className="flex items-center justify-between px-1 pb-2 mb-2 border-b border-outline-variant">
                  <span className={`px-2 py-0.5 rounded-full border font-label text-label-sm ${statusBadgeClass(col.status)}`}>{col.status}</span>
                  <span className="font-label text-label-sm text-on-surface-variant">{col.orders.length}</span>
                </div>

                <div className="space-y-2 min-h-[80px]">
                  {col.orders.length === 0 ? (
                    <div className="border-2 border-dashed border-outline-variant rounded p-4 text-center font-label text-label-sm text-on-surface-variant">
                      Drop orders here
                    </div>
                  ) : (
                    col.orders.map((o) => (
                      <div
                        key={o._id}
                        draggable
                        data-testid={`order-card-${o._id}`}
                        data-order-number={o.orderNumber}
                        onDragStart={(e) => handleDragStart(e, o)}
                        className="bg-surface-container-lowest border border-outline-variant rounded p-2.5 shadow-xs cursor-grab active:cursor-grabbing hover:border-primary transition-colors"
                      >
                        {renderCardInner(o)}
                        <div className="mt-2 pt-2 border-t border-outline-variant flex items-center gap-1.5">
                          <select
                            value={o.status}
                            onChange={(e) => onStatusChange(o, e.target.value)}
                            aria-label={`Status for ${o.orderNumber}`}
                            className="flex-1 min-w-0 rounded border border-outline-variant bg-surface px-1.5 py-1 font-label text-[11px]"
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => onOpenOrder(o)}
                            className="px-2 py-1 rounded border border-primary text-primary font-label text-[11px] hover:bg-primary hover:text-on-primary"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-x-auto">
          <table className="w-full text-left font-body text-body-md">
            <thead className="bg-surface-container-low border-b border-outline-variant font-label text-label-sm text-on-surface-variant">
              <tr>
                <th className="py-2.5 px-3">Order</th>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Items</th>
                <th className="py-2.5 px-3">Total</th>
                <th className="py-2.5 px-3">Benefit</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-on-surface-variant">No orders match your filters.</td>
                </tr>
              ) : (
                filteredOrders.map((o) => (
                  <tr key={o._id} className="hover:bg-surface-container-low/50">
                    <td className="py-2.5 px-3">
                      <p className="font-label text-label-md text-primary">{o.orderNumber}</p>
                      <p className="font-label text-label-sm text-on-surface-variant">{formatDate(o.createdAt)}</p>
                    </td>
                    <td className="py-2.5 px-3">
                      <p className="font-semibold">{o.customer?.fullName}</p>
                      <p className="font-label text-label-sm text-on-surface-variant">{o.customer?.city} · {o.customer?.phone}</p>
                    </td>
                    <td className="py-2.5 px-3">{o.shoePairs || 0} pairs ({o.items?.length || 0} items)</td>
                    <td className="py-2.5 px-3 font-label text-label-md">{formatRs(o.total)}</td>
                    <td className="py-2.5 px-3 font-label text-label-sm">
                      {o.giftBoxIncluded ? 'Free Gifts' : o.promoCode ? `Promo ${o.promoCode}` : 'None'}
                    </td>
                    <td className="py-2.5 px-3">
                      <select
                        value={o.status}
                        onChange={(e) => onStatusChange(o, e.target.value)}
                        className={`rounded border px-2 py-1 font-label text-label-sm ${statusBadgeClass(o.status)}`}
                        aria-label={`Status for ${o.orderNumber}`}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3">
                      <button type="button" onClick={() => onOpenOrder(o)} className="px-3 py-1.5 rounded border border-primary text-primary font-label text-label-sm hover:bg-primary hover:text-on-primary">
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
