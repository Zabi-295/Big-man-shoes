import React from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import PromoBar from './components/PromoBar';
import Header from './components/Header';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import Toast from './components/Toast';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import HomePage from './pages/HomePage';
import SalePage from './pages/SalePage';
import GiftsPage from './pages/GiftsPage';
import ShopPage from './pages/ShopPage';
import CollectionPage from './pages/CollectionPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderSuccessPage from './pages/OrderSuccessPage';
import TrackOrderPage from './pages/TrackOrderPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import NotFoundPage from './pages/NotFoundPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

function StoreLayout() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <PromoBar />
      {!isHome && <Header variant="sticky" />}
      <div className="flex-1">
        <Outlet />
      </div>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<StoreLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/sale" element={<SalePage />} />
          <Route path="/sales" element={<Navigate to="/sale" replace />} />
          <Route path="/gifts" element={<GiftsPage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/men" element={<ShopPage fixedAudience="men" key="men" />} />
          <Route path="/mens" element={<Navigate to="/men" replace />} />
          <Route path="/women" element={<ShopPage fixedAudience="women" key="women" />} />
          <Route path="/ladies" element={<Navigate to="/women" replace />} />
          <Route path="/kids" element={<ShopPage fixedAudience="kids" key="kids" />} />
          <Route path="/collection/:slug" element={<CollectionPage />} />
          <Route path="/product/:sku" element={<ProductDetailPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order-success/:orderNumber" element={<OrderSuccessPage />} />
          <Route path="/track-order" element={<TrackOrderPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminDashboardPage activeTab="overview" />
            </ProtectedRoute>
          }
        />
      </Routes>
      <CartDrawer />
      <Toast />
    </>
  );
}
