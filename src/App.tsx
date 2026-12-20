import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import CartDrawer from './components/CartDrawer';
import ErrorBoundary from './components/ErrorBoundary';
import Footer from './components/Footer';
import MobileBottomNav from './components/MobileBottomNav';
import Navbar from './components/Navbar';
import { CartProvider } from './context/CartContext';
import { FirebaseProvider } from './context/FirebaseContext';
import { ToastProvider } from './context/ToastContext';
import { WishlistProvider } from './context/WishlistContext';

// Keep Home eager so the landing page paints immediately; code-split all other routes
import Home from './pages/Home';
const Shop = lazy(() => import('./pages/Shop'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Process = lazy(() => import('./pages/Process'));
const OurStory = lazy(() => import('./pages/OurStory'));
const CustomDesign = lazy(() => import('./pages/CustomDesign'));
const TrackOrder = lazy(() => import('./pages/TrackOrder'));
const Wishlist = lazy(() => import('./pages/Wishlist'));
const Cart = lazy(() => import('./pages/Cart'));
const Account = lazy(() => import('./pages/Account'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const NotFound = lazy(() => import('./pages/NotFound'));

function RouteLoader() {
  return (
    <div className="min-h-[55vh] flex items-center justify-center px-6 py-24">
      <div className="text-center space-y-2">
        <div className="w-6 h-6 border-2 border-tassar-raw border-t-tassar-earth rounded-full animate-spin mx-auto" />
        <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-tassar-earth/70">
          Loading
        </p>
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
}

function LayoutWrapper() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isProductDetailRoute = location.pathname.startsWith('/product/');
  const showMobileBottomNav = !isAdminRoute && !isProductDetailRoute;

  return (
    <div
      className={`min-h-screen flex flex-col bg-tassar-cream text-tassar-earth selection:bg-tassar-raw selection:text-tassar-earth ${
        showMobileBottomNav ? 'pb-14 lg:pb-0' : ''
      }`}
    >
      <ScrollToTop />
      {!isAdminRoute && <Navbar />}

      <div className="flex-1">
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:id" element={<ProductDetail />} />
            <Route path="/process" element={<Process />} />
            <Route path="/story" element={<OurStory />} />
            <Route path="/custom-design" element={<CustomDesign />} />
            <Route path="/track-order" element={<TrackOrder />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/account" element={<Account />} />
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>

      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <CartDrawer />}
      {showMobileBottomNav && <MobileBottomNav />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <ToastProvider>
          <CartProvider>
            <WishlistProvider>
              <Router>
                <LayoutWrapper />
              </Router>
            </WishlistProvider>
          </CartProvider>
        </ToastProvider>
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
