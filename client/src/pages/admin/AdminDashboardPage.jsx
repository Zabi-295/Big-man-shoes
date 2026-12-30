import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { adminApi, api, apiErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { ORDER_STATUSES, formatDate, formatRs, paymentMethodLabel, statusBadgeClass } from '../../utils/format';
import ProductFormModal from '../../components/admin/ProductFormModal';
import OrderDetailModal from '../../components/admin/OrderDetailModal';
import ManualOrderModal from '../../components/admin/ManualOrderModal';
import OrdersBoard from '../../components/admin/OrdersBoard';
import ProductsPanel from '../../components/admin/ProductsPanel';
import CollectionsPanel from '../../components/admin/CollectionsPanel';
import SalePromoPanel from '../../components/admin/SalePromoPanel';
import AnalyticsPanel from '../../components/admin/AnalyticsPanel';
import LogoTextsPanel from '../../components/admin/LogoTextsPanel';

const TABS = [
  { id: 'overview', label: 'Overview', icon: 'space_dashboard' },
  { id: 'products', label: 'Products', icon: 'inventory_2' },
  { id: 'orders', label: 'Orders', icon: 'receipt_long' },
  { id: 'collections', label: 'Collections', icon: 'folder_special' },
  { id: 'sale', label: 'Sale & Promo', icon: 'sell' },
  { id: 'analytics', label: 'Analytics', icon: 'monitoring' },
  { id: 'logo', label: 'Logo & Texts', icon: 'palette' },
  { id: 'subscribers', label: 'Subscribers', icon: 'campaign' },
  { id: 'messages', label: 'Messages', icon: 'mail' },
  { id: 'security', label: 'Security', icon: 'lock' },
];

const inputClass =
  'rounded border border-outline-variant bg-surface px-3 py-2 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary';

export default function AdminDashboardPage() {
  const { user, token, logout } = useAuth();
  const { notify } = useCart();
  const { settings } = useStore();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState('');

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productDraft, setProductDraft] = useState(null);
  const [manualOrderOpen, setManualOrderOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [subscriberSearch, setSubscriberSearch] = useState('');
  const [messageFilter, setMessageFilter] = useState('all');

  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState(null);

  const loadStats = useCallback(async () => {
    try {
      const res = await adminApi.get('/stats');
      setStats(res.data.stats);
    } catch {}
  }, []);

  const loadProducts = useCallback(async () => {
    try {
      const res = await adminApi.get('/products');
      setProducts(res.data.products || []);
    } catch (err) {
      setPageError(apiErrorMessage(err, 'Could not load products.'));
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setPageError('');
    try {
      const res = await adminApi.get('/orders');
      setOrders(res.data.orders || []);
    } catch (err) {
      setPageError(apiErrorMessage(err, 'Could not load orders.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSubscribers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.get('/newsletter');
      setSubscribers(res.data.subscribers || []);
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not load subscribers.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.get('/messages');
      setMessages(res.data.messages || []);
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not load messages.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadStats();
    loadProducts();
    loadOrders();
  }, [loadStats, loadProducts, loadOrders]);

  useEffect(() => {
    if (activeTab === 'orders') loadOrders();
    if (activeTab === 'subscribers') loadSubscribers();
    if (activeTab === 'messages') loadMessages();
    if (activeTab === 'overview') loadStats();
  }, [activeTab, loadOrders, loadSubscribers, loadMessages, loadStats]);

  function handleLogout() {
    logout();
    navigate('/admin/login', { replace: true });
  }

  async function handleDeleteProduct(p) {
    if (!window.confirm(`Delete "${p.name}" (${p.sku}) permanently from the catalog?`)) return;
    try {
      await adminApi.delete(`/products/${p._id}`);
      setProducts((prev) => prev.filter((x) => x._id !== p._id));
      notify(`${p.name} deleted from catalog.`);
      loadStats();
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not delete product.'), 'error');
    }
  }

  async function quickUpdateOrderStatus(order, nextStatus) {
    if (!nextStatus || order.status === nextStatus) return;
    const snapshot = orders;
    setOrders((prev) => prev.map((o) => (o._id === order._id ? { ...o, status: nextStatus } : o)));
    try {
      const res = await adminApi.put(`/orders/${order._id}`, { status: nextStatus });
      setOrders((prev) => prev.map((o) => (o._id === order._id ? res.data.order : o)));
      setSelectedOrder((prev) => (prev && prev._id === res.data.order._id ? res.data.order : prev));
      notify(`Order ${order.orderNumber} moved to ${nextStatus}.`);
      loadStats();
      loadProducts();
    } catch (err) {
      setOrders(snapshot);
      notify(apiErrorMessage(err, 'Could not update order status.'), 'error');
    }
  }

  function handleOrderUpdated(updated, isNew = false) {
    setOrders((prev) => {
      const exists = prev.some((o) => o._id === updated._id);
      return exists ? prev.map((o) => (o._id === updated._id ? updated : o)) : [updated, ...prev];
    });
    setSelectedOrder((prev) => (prev && prev._id === updated._id ? updated : prev));
    notify(isNew ? `Manual order ${updated.orderNumber} created!` : `Order ${updated.orderNumber} updated.`);
    loadStats();
    loadProducts();
  }

  function openProductModal(productOrNull) {
    setProductDraft(productOrNull);
    setProductModalOpen(true);
  }

  function handleProductSaved(savedProduct, isEdit) {
    setProducts((prev) => {
      const exists = prev.some((p) => p._id === savedProduct._id);
      const next = exists ? prev.map((p) => (p._id === savedProduct._id ? savedProduct : p)) : [savedProduct, ...prev];
      return [...next].sort((a, b) => (a.cardOrder || 0) - (b.cardOrder || 0));
    });
    setProductModalOpen(false);
    notify(isEdit ? `${savedProduct.name} updated.` : `${savedProduct.name} added to catalog.`);
    loadStats();
  }

  async function handleDeleteSubscriber(sub) {
    if (!window.confirm(`Remove ${sub.email} from newsletter subscribers?`)) return;
    try {
      await adminApi.delete(`/newsletter/${sub._id}`);
      setSubscribers((prev) => prev.filter((s) => s._id !== sub._id));
      notify('Subscriber removed.');
      loadStats();
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not remove subscriber.'), 'error');
    }
  }

  function exportSubscribersCsv() {
    const rows = [['Email', 'Subscribed At'], ...subscribers.map((s) => [s.email, s.createdAt])];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'big-man-shoes-subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleToggleMessage(m) {
    try {
      const res = await adminApi.put(`/messages/${m._id}`, { isRead: !m.isRead });
      setMessages((prev) => prev.map((x) => (x._id === m._id ? res.data.message : x)));
      loadStats();
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not update message.'), 'error');
    }
  }

  async function handleDeleteMessage(m) {
    if (!window.confirm('Delete this customer message?')) return;
    try {
      await adminApi.delete(`/messages/${m._id}`);
      setMessages((prev) => prev.filter((x) => x._id !== m._id));
      loadStats();
      notify('Message deleted.');
    } catch (err) {
      notify(apiErrorMessage(err, 'Could not delete message.'), 'error');
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPwdMsg(null);
    if (pwd.newPassword.length < 8) {
      setPwdMsg({ type: 'error', text: 'New password must be at least 8 characters long.' });
      return;
    }
    if (pwd.newPassword !== pwd.confirmPassword) {
      setPwdMsg({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    setPwdSaving(true);
    try {
      const res = await api.put(
        '/auth/password',
        { currentPassword: pwd.currentPassword, newPassword: pwd.newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPwdMsg({ type: 'success', text: res.data.message || 'Password updated successfully.' });
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwdMsg({ type: 'error', text: apiErrorMessage(err, 'Could not update password.') });
    } finally {
      setPwdSaving(false);
    }
  }

  const filteredSubscribers = useMemo(() => {
    const q = subscriberSearch.trim().toLowerCase();
    return q ? subscribers.filter((s) => s.email?.toLowerCase().includes(q)) : subscribers;
  }, [subscribers, subscriberSearch]);

  const filteredMessages = useMemo(
    () => (messageFilter === 'unread' ? messages.filter((m) => !m.isRead) : messages),
    [messages, messageFilter]
  );

  const overviewCards = [
    { label: 'Total Revenue', value: formatRs(stats?.revenue || 0), sub: 'All non-cancelled orders', color: 'text-primary' },
    { label: 'Today Sales', value: formatRs(stats?.todayRevenue || 0), sub: `${stats?.todayOrders || 0} orders today`, color: 'text-primary' },
    { label: 'Weekly Sales (7d)', value: formatRs(stats?.weekRevenue || 0), sub: 'Last 7 days revenue', color: 'text-primary' },
    { label: 'Monthly Sales', value: formatRs(stats?.monthRevenue || 0), sub: 'This calendar month', color: 'text-primary' },
    { label: 'Total Orders', value: stats?.totalOrders ?? 0, sub: `${stats?.deliveredOrders || 0} delivered`, color: 'text-on-surface' },
    { label: 'Pending Orders', value: stats?.pendingOrders ?? 0, sub: 'Awaiting confirmation', color: 'text-warning' },
    { label: 'Gift Orders', value: stats?.pendingGiftOrders ?? 0, sub: 'Orders including free gifts', color: 'text-primary' },
    { label: 'Low Stock Items', value: stats?.lowStockCount ?? 0, sub: `${stats?.totalProducts ?? 0} active products`, color: stats?.lowStockCount ? 'text-error' : 'text-on-surface' },
  ];

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <header className="bg-surface-container-lowest border-b border-outline-variant sticky top-0 z-30">
        <div className="max-w-[1520px] mx-auto px-gutter-md py-3 flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-3">
            <img src={settings.logoIcon || '/logo/logo-icon.png'} alt="Logo" className="h-10 w-10 object-contain rounded" />
            <div>
              <h1 className="font-headline text-headline-sm text-on-surface leading-tight">Admin Control Panel</h1>
              <p className="font-label text-label-sm text-on-surface-variant">{user?.email || settings.storeName}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded border border-outline-variant font-label text-label-sm text-on-surface hover:border-primary inline-flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">storefront</span>
              View Store
            </a>
            <Link
              to="/sale"
              target="_blank"
              className="px-3 py-2 rounded border border-outline-variant font-label text-label-sm text-on-surface hover:border-primary"
            >
              View Sale Page
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              data-testid="admin-logout-btn"
              className="px-3 py-2 rounded border border-red-200 text-error font-label text-label-sm hover:bg-red-50 inline-flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">logout</span>
              Logout
            </button>
          </div>
        </div>

        <nav aria-label="Admin sections" className="border-t border-outline-variant bg-surface-container-lowest">
          <div className="max-w-[1520px] mx-auto px-gutter-md py-2 flex items-center gap-1.5 overflow-x-auto">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`admin-tab-${t.id}`}
                onClick={() => setActiveTab(t.id)}
                className={`shrink-0 px-3 py-2 rounded font-label text-label-md inline-flex items-center gap-1.5 transition-colors ${
                  activeTab === t.id ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{t.icon}</span>
                {t.label}
                {t.id === 'messages' && stats?.unreadMessages > 0 && (
                  <span className={`px-1.5 rounded-full text-[10px] ${activeTab === 'messages' ? 'bg-white text-primary' : 'bg-primary text-on-primary'}`}>
                    {stats.unreadMessages}
                  </span>
                )}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <main className="flex-1 max-w-[1520px] w-full mx-auto px-gutter-md py-gutter-lg">
        {pageError && (
          <div className="mb-gutter-md bg-red-50 border border-red-200 text-error rounded p-3 font-body text-body-md">{pageError}</div>
        )}

        {activeTab === 'overview' && (
          <div className="space-y-gutter-lg" data-testid="admin-overview">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              {overviewCards.map((c) => (
                <div key={c.label} className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-md">
                  <p className="font-label text-label-sm text-on-surface-variant uppercase">{c.label}</p>
                  <p className={`font-label text-headline-md mt-2 tabular-nums ${c.color}`}>{c.value}</p>
                  <p className="font-body text-body-md text-on-surface-variant mt-1">{c.sub}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => openProductModal(null)} className="px-4 py-2.5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary">
                + Add Product
              </button>
              <button type="button" onClick={() => { setActiveTab('orders'); setManualOrderOpen(true); }} className="px-4 py-2.5 rounded border border-primary text-primary font-label text-label-md hover:bg-primary-container/30">
                + Manual Order
              </button>
              <button type="button" onClick={() => setActiveTab('sale')} className="px-4 py-2.5 rounded border border-outline-variant font-label text-label-md hover:border-primary">
                Promo Codes &amp; Timer
              </button>
              <button type="button" onClick={() => setActiveTab('analytics')} className="px-4 py-2.5 rounded border border-outline-variant font-label text-label-md hover:border-primary">
                View Sales Analytics
              </button>
              <button type="button" onClick={() => setActiveTab('logo')} className="px-4 py-2.5 rounded border border-outline-variant font-label text-label-md hover:border-primary">
                Change Logo &amp; Texts
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
              <section className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden">
                <div className="px-gutter-md py-3 border-b border-outline-variant flex items-center justify-between">
                  <h2 className="font-headline text-title-lg text-on-surface">Recent Orders</h2>
                  <button type="button" onClick={() => setActiveTab('orders')} className="font-label text-label-sm text-primary hover:underline">
                    Open Drag-and-Drop Board →
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="p-gutter-xl text-center font-body text-body-md text-on-surface-variant">No orders yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-body text-body-md">
                      <thead className="bg-surface-container-low border-b border-outline-variant font-label text-label-sm text-on-surface-variant">
                        <tr>
                          <th className="px-gutter-md py-2.5">Order</th>
                          <th className="px-gutter-md py-2.5">Customer</th>
                          <th className="px-gutter-md py-2.5">Total</th>
                          <th className="px-gutter-md py-2.5">Status</th>
                          <th className="px-gutter-md py-2.5"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-variant">
                        {orders.slice(0, 8).map((o) => (
                          <tr key={o._id}>
                            <td className="px-gutter-md py-3">
                              <p className="font-label text-label-md text-primary">{o.orderNumber}</p>
                              <p className="font-label text-label-sm text-on-surface-variant">{formatDate(o.createdAt)}</p>
                            </td>
                            <td className="px-gutter-md py-3">
                              <p className="font-semibold">{o.customer?.fullName}</p>
                              <p className="font-label text-label-sm text-on-surface-variant">{paymentMethodLabel(o.paymentMethod)}</p>
                            </td>
                            <td className="px-gutter-md py-3 font-label text-label-md">{formatRs(o.total)}</td>
                            <td className="px-gutter-md py-3">
                              <select
                                value={o.status}
                                onChange={(e) => quickUpdateOrderStatus(o, e.target.value)}
                                className={`rounded border px-2 py-1 font-label text-label-sm ${statusBadgeClass(o.status)}`}
                                aria-label={`Status for ${o.orderNumber}`}
                              >
                                {ORDER_STATUSES.map((s) => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-gutter-md py-3">
                              <button type="button" onClick={() => setSelectedOrder(o)} className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-secondary">
                                Details
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-md space-y-3">
                <h2 className="font-headline text-title-lg text-on-surface">Inventory Alerts</h2>
                <div className="flex flex-wrap gap-2">
                  <span className="bg-surface px-3 py-1.5 rounded border border-outline-variant font-label text-label-sm">{stats?.subscribersCount || 0} Subscribers</span>
                  <button type="button" onClick={() => setActiveTab('messages')} className="bg-surface px-3 py-1.5 rounded border border-outline-variant font-label text-label-sm hover:border-primary">
                    {stats?.unreadMessages || 0} Unread Messages
                  </button>
                </div>
                {stats?.lowStockProducts?.length ? (
                  <div className="space-y-2">
                    {stats.lowStockProducts.map((p) => (
                      <div key={p._id} className="flex items-center justify-between gap-2 p-2 rounded bg-surface border border-outline-variant">
                        <div className="min-w-0">
                          <p className="font-title text-body-md truncate">{p.name}</p>
                          <p className={`font-label text-label-sm ${p.stock === 0 ? 'text-error' : 'text-warning'}`}>{p.stock} pairs left</p>
                        </div>
                        <button type="button" onClick={() => openProductModal(p)} className="px-2.5 py-1 rounded border border-primary text-primary font-label text-label-sm">
                          Restock
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-md text-success bg-green-50 rounded p-3">All products have healthy stock levels (above 5 pairs).</p>
                )}
              </section>
            </div>
          </div>
        )}

        {activeTab === 'products' && (
          <ProductsPanel
            products={products}
            loading={false}
            onLocalReorder={(next) => setProducts(next)}
            onLocalProductUpdate={(updated) =>
              setProducts((prev) => prev.map((p) => (p._id === updated._id ? { ...p, ...updated } : p)))
            }
            onRefresh={loadProducts}
            onOpenModal={openProductModal}
            onDeleteProduct={handleDeleteProduct}
            notify={notify}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersBoard
            orders={orders}
            loading={loading && orders.length === 0}
            onStatusChange={quickUpdateOrderStatus}
            onOpenOrder={(o) => setSelectedOrder(o)}
            onNewManual={() => setManualOrderOpen(true)}
          />
        )}

        {activeTab === 'collections' && <CollectionsPanel products={products} notify={notify} />}

        {activeTab === 'sale' && (
          <SalePromoPanel
            products={products}
            onLocalProductUpdate={(updated) =>
              setProducts((prev) => prev.map((p) => (p._id === updated._id ? { ...p, ...updated } : p)))
            }
            notify={notify}
          />
        )}

        {activeTab === 'analytics' && <AnalyticsPanel />}

        {activeTab === 'logo' && <LogoTextsPanel notify={notify} />}

        {activeTab === 'subscribers' && (
          <div className="space-y-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">Newsletter Subscribers ({subscribers.length})</h2>
                <p className="font-body text-body-md text-on-surface-variant">Emails collected from the storefront footer subscription form.</p>
              </div>
              <button type="button" disabled={!subscribers.length} onClick={exportSubscribersCsv} className="px-4 py-2 rounded border border-primary text-primary font-label text-label-md hover:bg-primary hover:text-on-primary disabled:opacity-40">
                Export CSV
              </button>
            </div>
            <input value={subscriberSearch} onChange={(e) => setSubscriberSearch(e.target.value)} placeholder="Filter by email..." className={`${inputClass} w-full sm:max-w-md`} />
            <div className="bg-surface-container-lowest border border-outline-variant rounded overflow-x-auto">
              {filteredSubscribers.length === 0 ? (
                <p className="p-gutter-xl text-center font-body text-body-md text-on-surface-variant">No subscribers found.</p>
              ) : (
                <table className="w-full text-left font-body text-body-md">
                  <thead className="bg-surface-container-low border-b border-outline-variant font-label text-label-sm text-on-surface-variant">
                    <tr>
                      <th className="px-gutter-md py-3">Email Address</th>
                      <th className="px-gutter-md py-3">Subscribed On</th>
                      <th className="px-gutter-md py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {filteredSubscribers.map((s) => (
                      <tr key={s._id}>
                        <td className="px-gutter-md py-3">{s.email}</td>
                        <td className="px-gutter-md py-3 text-on-surface-variant">{formatDate(s.createdAt)}</td>
                        <td className="px-gutter-md py-3 text-right">
                          <button type="button" onClick={() => handleDeleteSubscriber(s)} className="font-label text-label-sm text-error hover:underline">Remove</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {activeTab === 'messages' && (
          <div className="space-y-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">Customer Messages</h2>
                <p className="font-body text-body-md text-on-surface-variant">Inquiries submitted through the Contact page.</p>
              </div>
              <div className="flex gap-1 bg-surface-container-lowest border border-outline-variant rounded p-1">
                {['all', 'unread'].map((f) => (
                  <button key={f} type="button" onClick={() => setMessageFilter(f)} className={`px-3 py-1.5 rounded font-label text-label-sm ${messageFilter === f ? 'bg-primary text-on-primary' : 'text-on-surface'}`}>
                    {f === 'all' ? `All (${messages.length})` : `Unread (${messages.filter((m) => !m.isRead).length})`}
                  </button>
                ))}
              </div>
            </div>
            {filteredMessages.length === 0 ? (
              <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-xl text-center font-body text-body-md text-on-surface-variant">No messages in this view.</div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
                {filteredMessages.map((m) => (
                  <article key={m._id} className={`bg-surface-container-lowest border rounded p-gutter-lg flex flex-col gap-gutter-sm ${!m.isRead ? 'border-primary ring-1 ring-primary/20' : 'border-outline-variant'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-title text-title-md text-on-surface">{m.subject || 'General Inquiry'}</h3>
                        <p className="font-body text-body-md text-on-surface-variant">
                          <strong>{m.name}</strong> · <a href={`mailto:${m.email}`} className="text-primary hover:underline">{m.email}</a>
                        </p>
                      </div>
                      <span className="font-label text-[11px] text-on-surface-variant whitespace-nowrap">{formatDate(m.createdAt)}</span>
                    </div>
                    <p className="font-body text-body-md bg-surface-container-low rounded p-3 whitespace-pre-line">{m.message}</p>
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => handleToggleMessage(m)} className="px-2.5 py-1.5 rounded border border-outline-variant font-label text-label-sm">
                        Mark as {m.isRead ? 'Unread' : 'Read'}
                      </button>
                      <button type="button" onClick={() => handleDeleteMessage(m)} className="px-2.5 py-1.5 rounded border border-red-200 font-label text-label-sm text-error hover:bg-red-50">
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'security' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">
            <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg">
              <h2 className="font-headline text-title-lg text-on-surface">Change Admin Password</h2>
              <p className="font-body text-body-md text-on-surface-variant mt-1 mb-gutter-md">Signed in as <strong>{user?.email}</strong>. Use at least 8 characters.</p>
              <form onSubmit={handlePasswordSubmit} className="space-y-3">
                <div>
                  <label className="block font-label text-label-sm mb-1">Current Password</label>
                  <input type="password" required autoComplete="current-password" value={pwd.currentPassword} onChange={(e) => setPwd((p) => ({ ...p, currentPassword: e.target.value }))} className={`${inputClass} w-full`} />
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">New Password</label>
                  <input type="password" required minLength={8} autoComplete="new-password" value={pwd.newPassword} onChange={(e) => setPwd((p) => ({ ...p, newPassword: e.target.value }))} className={`${inputClass} w-full`} />
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">Confirm New Password</label>
                  <input type="password" required minLength={8} autoComplete="new-password" value={pwd.confirmPassword} onChange={(e) => setPwd((p) => ({ ...p, confirmPassword: e.target.value }))} className={`${inputClass} w-full`} />
                </div>
                {pwdMsg && (
                  <div className={`p-3 rounded font-body text-body-md ${pwdMsg.type === 'success' ? 'bg-green-50 text-success border border-green-200' : 'bg-red-50 text-error border border-red-200'}`}>
                    {pwdMsg.text}
                  </div>
                )}
                <button type="submit" disabled={pwdSaving} className="px-gutter-lg py-2.5 rounded bg-primary text-on-primary font-body text-label-lg hover:bg-secondary disabled:opacity-50">
                  {pwdSaving ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </section>
          </div>
        )}
      </main>

      {productModalOpen && (
        <ProductFormModal product={productDraft} onClose={() => setProductModalOpen(false)} onSaved={handleProductSaved} />
      )}

      {selectedOrder && (
        <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrder(null)} onUpdated={handleOrderUpdated} />
      )}

      {manualOrderOpen && (
        <ManualOrderModal products={products} onClose={() => setManualOrderOpen(false)} onCreated={(order) => handleOrderUpdated(order, true)} />
      )}
    </div>
  );
}
