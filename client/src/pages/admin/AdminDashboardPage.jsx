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
  { id: 'overview', label: 'Home', icon: 'home' },
  { id: 'orders', label: 'Orders', icon: 'receipt_long' },
  { id: 'products', label: 'Products', icon: 'inventory_2' },
  { id: 'collections', label: 'Collections', icon: 'folder_special' },
  { id: 'sale', label: 'Sale & Promo', icon: 'sell' },
  { id: 'analytics', label: 'Analytics', icon: 'monitoring' },
  { id: 'subscribers', label: 'Subscribers', icon: 'campaign' },
  { id: 'messages', label: 'Messages', icon: 'mail' },
  { id: 'logo', label: 'Logo & Texts', icon: 'palette' },
  { id: 'security', label: 'Security', icon: 'lock' },
];

const NAV_GROUPS = [
  { label: 'Store', ids: ['overview', 'orders', 'products', 'collections', 'sale'] },
  { label: 'Insights', ids: ['analytics', 'subscribers', 'messages'] },
  { label: 'Settings', ids: ['logo', 'security'] },
];

const inputClass =
  'rounded border border-outline-variant bg-surface px-3 py-2 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary';

const PAGE_HEAD = 'text-[22px] font-semibold tracking-tight text-on-surface leading-tight';
const CARD = 'bg-white rounded-xl border border-black/5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]';

export default function AdminDashboardPage() {
  const { user, token, logout } = useAuth();
  const { notify } = useCart();
  const { settings } = useStore();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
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
      setPageError('');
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
    if (activeTab === 'overview') loadStats();
    if (activeTab === 'products') loadProducts();
    if (activeTab === 'orders') loadOrders();
    if (activeTab === 'subscribers') loadSubscribers();
    if (activeTab === 'messages') loadMessages();
  }, [activeTab, loadStats, loadProducts, loadOrders, loadSubscribers, loadMessages]);

  function handleLogout() {
    logout();
    navigate('/admin/login', { replace: true });
  }

  function goToTab(id) {
    setActiveTab(id);
    setSidebarOpen(false);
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

  async function exportSubscribersCsv() {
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
    { label: 'Total Revenue', value: formatRs(stats?.revenue || 0), sub: 'All non-cancelled orders', icon: 'payments', color: 'text-primary' },
    { label: 'Today Sales', value: formatRs(stats?.todayRevenue || 0), sub: `${stats?.todayOrders || 0} orders today`, icon: 'today', color: 'text-primary' },
    { label: 'Weekly Sales (7d)', value: formatRs(stats?.weekRevenue || 0), sub: 'Last 7 days revenue', icon: 'trending_up', color: 'text-primary' },
    { label: 'Monthly Sales', value: formatRs(stats?.monthRevenue || 0), sub: 'This calendar month', icon: 'calendar_month', color: 'text-primary' },
    { label: 'Total Orders', value: stats?.totalOrders ?? 0, sub: `${stats?.deliveredOrders || 0} delivered`, icon: 'receipt_long', color: 'text-on-surface' },
    { label: 'Pending Orders', value: stats?.pendingOrders ?? 0, sub: 'Awaiting confirmation', icon: 'pending_actions', color: 'text-warning' },
    { label: 'Gift Orders', value: stats?.pendingGiftOrders ?? 0, sub: 'Orders including free gifts', icon: 'redeem', color: 'text-primary' },
    { label: 'Low Stock Items', value: stats?.lowStockCount ?? 0, sub: `${stats?.totalProducts ?? 0} active products`, icon: 'inventory_2', color: stats?.lowStockCount ? 'text-error' : 'text-on-surface' },
  ];

  const activeTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];
  const userInitial = (user?.email || 'A').trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#f1f2f4] text-on-surface flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-[60] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Shopify-style dark sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-[70] w-64 bg-[#1a1f1d] text-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 lg:z-auto ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-4 flex items-center gap-2.5 border-b border-white/10">
          <img
            src={settings.logoIcon || '/logo/logo-icon.png'}
            alt="Logo"
            className="h-9 w-9 object-contain rounded-lg bg-white p-0.5 shrink-0"
          />
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate leading-tight">{settings.storeName || 'Big Man Shoes'}</p>
            <p className="text-[11px] text-white/50 tracking-wide">Admin</p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="ml-auto lg:hidden w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10"
            aria-label="Close menu"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-1.5 text-[11px] font-medium uppercase tracking-wider text-white/40">{group.label}</p>
              <div className="space-y-0.5">
                {group.ids.map((id) => {
                  const t = TABS.find((x) => x.id === id);
                  if (!t) return null;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => goToTab(t.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        activeTab === t.id
                          ? 'bg-white/15 text-white'
                          : 'text-white/70 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{t.icon}</span>
                      <span className="flex-1 text-left truncate">{t.label}</span>
                      {t.id === 'messages' && stats?.unreadMessages > 0 && (
                        <span className="px-1.5 min-w-[20px] text-center rounded-full text-[10px] font-semibold bg-primary text-on-primary">
                          {stats.unreadMessages}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-xs font-semibold uppercase shrink-0">
              {userInitial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-white/85 truncate">{user?.email || 'Admin'}</p>
              <p className="text-[10px] text-white/45">Store owner</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            data-testid="admin-logout-btn"
            className="mt-1 w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            Log out
          </button>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-40 h-16 bg-white border-b border-black/5 flex items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-black/5"
            aria-label="Open menu"
          >
            <span className="material-symbols-outlined text-[22px]">menu</span>
          </button>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-black/40 font-medium leading-none">Admin</p>
            <h1 className="text-[15px] font-semibold leading-tight truncate mt-0.5">{activeTabMeta.label}</h1>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-black/10 text-[13px] font-medium text-on-surface hover:bg-black/5"
            >
              <span className="material-symbols-outlined text-[18px]">storefront</span>
              View store
            </a>
            <Link
              to="/sale"
              target="_blank"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-black/10 text-[13px] font-medium text-on-surface hover:bg-black/5"
            >
              <span className="material-symbols-outlined text-[18px]">local_offer</span>
              Sale page
            </Link>
            <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center text-xs font-semibold">
              {userInitial}
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1640px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
          {pageError && (
            <div className="mb-4 bg-red-50 border border-red-200 text-error rounded-lg p-3 font-body text-body-md flex items-center justify-between gap-3">
              <span>{pageError}</span>
              <button type="button" onClick={() => setPageError('')} className="text-error/70 hover:text-error" aria-label="Dismiss error">
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="space-y-5" data-testid="admin-overview">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className={PAGE_HEAD}>Home</h2>
                  <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                    Welcome back{user?.name ? `, ${user.name}` : ''}. Here is what is happening in your store today.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openProductModal(null)}
                    className="px-4 py-2 rounded-lg bg-primary text-on-primary text-[13px] font-semibold hover:bg-secondary inline-flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                    Add product
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('orders');
                      setManualOrderOpen(true);
                    }}
                    className="px-4 py-2 rounded-lg border border-outline-variant bg-white text-[13px] font-semibold hover:border-primary inline-flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[18px]">add_shopping_cart</span>
                    Create order
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {overviewCards.map((c) => (
                  <div key={c.label} className={`${CARD} p-4`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-label text-[11px] text-on-surface-variant uppercase tracking-wide">{c.label}</p>
                      <span className="material-symbols-outlined text-[20px] text-on-surface-variant/60">{c.icon}</span>
                    </div>
                    <p className={`font-label text-[22px] font-bold mt-2 tabular-nums ${c.color}`}>{c.value}</p>
                    <p className="font-body text-body-md text-on-surface-variant mt-1">{c.sub}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setActiveTab('sale')} className="px-3 py-1.5 rounded-lg bg-white border border-black/5 text-[13px] font-medium hover:border-primary">
                  Promo codes &amp; timer
                </button>
                <button type="button" onClick={() => setActiveTab('analytics')} className="px-3 py-1.5 rounded-lg bg-white border border-black/5 text-[13px] font-medium hover:border-primary">
                  Sales analytics
                </button>
                <button type="button" onClick={() => setActiveTab('logo')} className="px-3 py-1.5 rounded-lg bg-white border border-black/5 text-[13px] font-medium hover:border-primary">
                  Change logo &amp; texts
                </button>
                <button type="button" onClick={() => setActiveTab('collections')} className="px-3 py-1.5 rounded-lg bg-white border border-black/5 text-[13px] font-medium hover:border-primary">
                  Manage collections
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <section className={`lg:col-span-8 ${CARD} overflow-hidden`}>
                  <div className="px-4 py-3 border-b border-black/5 flex items-center justify-between">
                    <h3 className="font-semibold text-[15px] text-on-surface">Recent orders</h3>
                    <button type="button" onClick={() => setActiveTab('orders')} className="text-[13px] font-medium text-primary hover:underline">
                      View all orders
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <p className="p-6 text-center font-body text-body-md text-on-surface-variant">No orders yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left font-body text-body-md">
                        <thead className="bg-surface-container-low border-b border-black/5 font-label text-label-sm text-on-surface-variant">
                          <tr>
                            <th className="px-4 py-2.5">Order</th>
                            <th className="px-4 py-2.5">Customer</th>
                            <th className="px-4 py-2.5">Total</th>
                            <th className="px-4 py-2.5">Status</th>
                            <th className="px-4 py-2.5"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/5">
                          {orders.slice(0, 8).map((o) => (
                            <tr key={o._id} className="hover:bg-black/[0.02]">
                              <td className="px-4 py-3">
                                <p className="font-label text-label-md text-primary">{o.orderNumber}</p>
                                <p className="font-label text-label-sm text-on-surface-variant">{formatDate(o.createdAt)}</p>
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-semibold">{o.customer?.fullName}</p>
                                <p className="font-label text-label-sm text-on-surface-variant">{paymentMethodLabel(o.paymentMethod)}</p>
                              </td>
                              <td className="px-4 py-3 font-label text-label-md">{formatRs(o.total)}</td>
                              <td className="px-4 py-3">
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
                              <td className="px-4 py-3">
                                <button type="button" onClick={() => setSelectedOrder(o)} className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-label text-label-sm hover:bg-secondary">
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

                <section className={`lg:col-span-4 ${CARD} p-4 space-y-3`}>
                  <h3 className="font-semibold text-[15px] text-on-surface">Inventory alerts</h3>
                  <div className="flex flex-wrap gap-2">
                    <span className="bg-surface-container-low px-3 py-1.5 rounded-lg border border-black/5 font-label text-label-sm">
                      {stats?.subscribersCount || 0} Subscribers
                    </span>
                    <button type="button" onClick={() => setActiveTab('messages')} className="bg-surface-container-low px-3 py-1.5 rounded-lg border border-black/5 font-label text-label-sm hover:border-primary">
                      {stats?.unreadMessages || 0} Unread Messages
                    </button>
                  </div>
                  {stats?.lowStockProducts?.length ? (
                    <div className="space-y-2">
                      {stats.lowStockProducts.map((p) => (
                        <div key={p._id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-surface-container-low border border-black/5">
                          <div className="min-w-0">
                            <p className="font-title text-body-md truncate">{p.name}</p>
                            <p className={`font-label text-label-sm ${p.stock === 0 ? 'text-error' : 'text-warning'}`}>{p.stock} pairs left</p>
                          </div>
                          <button type="button" onClick={() => openProductModal(p)} className="px-2.5 py-1 rounded-lg border border-primary text-primary font-label text-label-sm hover:bg-primary hover:text-on-primary">
                            Restock
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="font-body text-body-md bg-green-50 text-success rounded-lg p-3">All products have healthy stock levels (above 5 pairs).</p>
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
            <div className="space-y-5" data-testid="subscribers-panel">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className={PAGE_HEAD}>Subscribers</h2>
                  <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                    Emails collected from the storefront footer subscription form ({subscribers.length} total).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!subscribers.length}
                  onClick={exportSubscribersCsv}
                  className="px-4 py-2 rounded-lg border border-primary text-primary font-label text-label-md hover:bg-primary hover:text-on-primary disabled:opacity-40 inline-flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  Export CSV
                </button>
              </div>
              <input
                value={subscriberSearch}
                onChange={(e) => setSubscriberSearch(e.target.value)}
                placeholder="Filter by email..."
                className={`${inputClass} w-full sm:max-w-md`}
              />
              <div className={`${CARD} overflow-x-auto`}>
                {filteredSubscribers.length === 0 ? (
                  <p className="p-6 text-center font-body text-body-md text-on-surface-variant">No subscribers found.</p>
                ) : (
                  <table className="w-full text-left font-body text-body-md">
                    <thead className="bg-surface-container-low border-b border-black/5 font-label text-label-sm text-on-surface-variant">
                      <tr>
                        <th className="px-4 py-3">Email Address</th>
                        <th className="px-4 py-3">Subscribed On</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/5">
                      {filteredSubscribers.map((s) => (
                        <tr key={s._id} className="hover:bg-black/[0.02]">
                          <td className="px-4 py-3">{s.email}</td>
                          <td className="px-4 py-3 text-on-surface-variant">{formatDate(s.createdAt)}</td>
                          <td className="px-4 py-3 text-right">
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
            <div className="space-y-5" data-testid="messages-panel">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className={PAGE_HEAD}>Messages</h2>
                  <p className="font-body text-body-md text-on-surface-variant mt-0.5">Inquiries submitted through the Contact page.</p>
                </div>
                <div className="flex items-center gap-1 bg-white border border-black/5 rounded-lg p-1">
                  {['all', 'unread'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setMessageFilter(f)}
                      className={`px-3 py-1.5 rounded-md font-label text-label-sm transition-colors ${messageFilter === f ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-black/5'}`}
                    >
                      {f === 'all' ? `All (${messages.length})` : `Unread (${messages.filter((m) => !m.isRead).length})`}
                    </button>
                  ))}
                </div>
              </div>
              {filteredMessages.length === 0 ? (
                <div className={`${CARD} p-6 text-center font-body text-body-md text-on-surface-variant`}>No messages in this view.</div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {filteredMessages.map((m) => (
                    <article key={m._id} className={`${CARD} p-4 flex flex-col gap-2.5 ${!m.isRead ? 'ring-1 ring-primary/30' : ''}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-title text-title-md text-on-surface">{m.subject || 'General Inquiry'}</h3>
                          <p className="font-body text-body-md text-on-surface-variant">
                            <strong>{m.name}</strong> · <a href={`mailto:${m.email}`} className="text-primary hover:underline">{m.email}</a>
                          </p>
                        </div>
                        <span className="font-label text-[11px] text-on-surface-variant whitespace-nowrap">{formatDate(m.createdAt)}</span>
                      </div>
                      <p className="font-body text-body-md bg-surface-container-low rounded-lg p-3 whitespace-pre-line">{m.message}</p>
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => handleToggleMessage(m)} className="px-3 py-1.5 rounded-lg border border-outline-variant font-label text-label-sm hover:border-primary">
                          Mark as {m.isRead ? 'Unread' : 'Read'}
                        </button>
                        <button type="button" onClick={() => handleDeleteMessage(m)} className="px-3 py-1.5 rounded-lg border border-red-200 font-label text-label-sm text-error hover:bg-red-50">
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
            <div className="space-y-5" data-testid="security-panel">
              <div>
                <h2 className={PAGE_HEAD}>Security</h2>
                <p className="font-body text-body-md text-on-surface-variant mt-0.5">Manage your admin account password.</p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <section className={`${CARD} p-6`}>
                  <h3 className="font-semibold text-[15px] text-on-surface">Change admin password</h3>
                  <p className="font-body text-body-md text-on-surface-variant mt-1 mb-4">
                    Signed in as <strong>{user?.email}</strong>. Use at least 8 characters.
                  </p>
                  <form onSubmit={handlePasswordSubmit} className="space-y-4">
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
                      <div className={`p-3 rounded-lg font-body text-body-md ${pwdMsg.type === 'success' ? 'bg-green-50 text-success border border-green-200' : 'bg-red-50 text-error border border-red-200'}`}>
                        {pwdMsg.text}
                      </div>
                    )}
                    <button type="submit" disabled={pwdSaving} className="w-full px-4 py-2.5 rounded-lg bg-primary text-on-primary font-body text-label-lg hover:bg-secondary disabled:opacity-50">
                      {pwdSaving ? 'Updating...' : 'Update Password'}
                    </button>
                  </form>
                </section>
              </div>
            </div>
          )}
        </main>
      </div>

      {productModalOpen && (
        <ProductFormModal
          product={productDraft}
          onClose={() => setProductModalOpen(false)}
          onSaved={handleProductSaved}
        />
      )}

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdated={handleOrderUpdated}
        />
      )}

      {manualOrderOpen && (
        <ManualOrderModal
          products={products}
          onClose={() => setManualOrderOpen(false)}
          onCreated={(order) => handleOrderUpdated(order, true)}
        />
      )}
    </div>
  );
}
