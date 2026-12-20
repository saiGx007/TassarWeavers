import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiHeart, FiLogIn, FiMenu, FiShoppingBag, FiUser, FiX } from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import { useFirebase } from '../context/FirebaseContext';
import { useToast } from '../context/ToastContext';
import { useWishlist } from '../context/WishlistContext';

const NAVIGATION_LINKS = [
  { name: 'Home', path: '/' },
  { name: 'Shop', path: '/shop' },
  { name: 'Process', path: '/process' },
  { name: 'Our Story', path: '/story' },
  { name: 'Custom Design', path: '/custom-design' },
  { name: 'Track Order', path: '/track-order' },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const location = useLocation();
  const { totalItemsCount, openDrawer } = useCart();
  const { wishlistItems } = useWishlist();
  const { user, signInWithGoogle, logout } = useFirebase();
  const { showToast } = useToast();

  const isActivePath = (path: string) => location.pathname === path;

  const handleQuickSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await signInWithGoogle();
      showToast('Signed in with Google', 'success');
      setIsOpen(false);
    } catch {
      showToast('Google Sign-In cancelled or blocked', 'error');
    } finally {
      setSigningIn(false);
    }
  };

  const firstName = user?.displayName?.split(' ')[0] || 'Account';

  return (
    <nav className="fixed top-0 left-0 right-0 bg-tassar-cream/95 backdrop-blur-md z-50 border-b border-tassar-earth/12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 lg:gap-6 h-14 lg:h-20">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            onClick={() => setIsOpen(false)}
            className="font-display text-base sm:text-lg lg:text-xl font-bold tracking-[0.14em] text-tassar-earth hover:text-tassar-madderRed transition-colors whitespace-nowrap shrink-0"
          >
            TASSAR<span className="text-tassar-deepGold font-light">WEAVERS</span>
          </Link>

          {/* Zone 2: Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-6">
            {NAVIGATION_LINKS.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`text-xs uppercase tracking-widest transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  isActivePath(link.path)
                    ? 'text-tassar-madderRed font-bold border-tassar-madderRed'
                    : 'text-tassar-earth font-semibold border-transparent hover:text-tassar-madderRed'
                }`}
              >
                {link.name}
              </Link>
            ))}
          </div>

          {/* Zone 3: Desktop Shopping & Google Auth Utilities */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <Link
              to="/wishlist"
              aria-label="Open Wishlist"
              className="relative min-w-[44px] min-h-[44px] flex items-center justify-center text-tassar-earth hover:text-tassar-madderRed transition-colors border border-tassar-raw/45 bg-white"
            >
              <FiHeart className="text-base" />
              {wishlistItems.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-tassar-earth text-tassar-cream text-[10px] font-mono tabular-nums font-bold w-5 h-5 rounded-full flex items-center justify-center border border-tassar-cream">
                  {wishlistItems.length}
                </span>
              )}
            </Link>

            {user ? (
              <Link
                to="/account"
                className={`min-h-[44px] px-3 py-2 border text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors whitespace-nowrap ${
                  isActivePath('/account')
                    ? 'border-tassar-madderRed text-tassar-madderRed bg-white'
                    : 'border-tassar-raw/45 text-tassar-earth bg-white hover:border-tassar-earth'
                }`}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={firstName}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover"
                  />
                ) : (
                  <FiUser className="text-sm" />
                )}
                <span className="max-w-[90px] truncate">{firstName}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleQuickSignIn}
                disabled={signingIn}
                className="min-h-[44px] px-3.5 py-2 border border-tassar-raw/60 bg-white text-xs font-bold uppercase tracking-wider text-tassar-earth hover:border-tassar-earth hover:text-tassar-madderRed transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <FiLogIn className="text-sm" />
                <span>{signingIn ? 'Signing in...' : 'Sign In'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open Shopping Bag Drawer"
              className="relative min-h-[44px] px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-tassar-cream bg-tassar-earth hover:bg-tassar-madderRed transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <FiShoppingBag className="text-sm" />
              <span>Bag</span>
              <span className="font-mono tabular-nums text-[11px] text-tassar-raw">
                ({totalItemsCount})
              </span>
            </button>
          </div>

          {/* Mobile Compact Controls (Wishlist + Account/Sign In + Menu Drawer) */}
          <div className="flex lg:hidden items-center gap-1 shrink-0">
            <Link
              to="/wishlist"
              aria-label="Open Wishlist"
              className="relative min-w-[44px] min-h-[44px] flex items-center justify-center text-tassar-earth"
            >
              <FiHeart className="text-lg" />
              {wishlistItems.length > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-tassar-earth text-tassar-cream text-[9px] font-mono tabular-nums font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {wishlistItems.length}
                </span>
              )}
            </Link>

            <Link
              to="/account"
              aria-label={user ? 'Open Account' : 'Sign In with Google'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-tassar-earth"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={firstName}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover border border-tassar-raw"
                />
              ) : (
                <FiUser className="text-lg" />
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-tassar-earth hover:text-tassar-madderRed focus:outline-none"
            >
              {isOpen ? <FiX className="text-xl" /> : <FiMenu className="text-xl" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isOpen && (
        <div className="lg:hidden bg-white border-b border-tassar-raw/40 shadow-md px-4 pt-2 pb-5 space-y-1">
          {NAVIGATION_LINKS.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setIsOpen(false)}
              className={`flex items-center min-h-[44px] px-3 text-xs tracking-widest uppercase font-bold text-left border-b border-tassar-cream ${
                isActivePath(link.path)
                  ? 'text-tassar-madderRed bg-tassar-cream/50'
                  : 'text-tassar-earth'
              }`}
            >
              {link.name}
            </Link>
          ))}

          <div className="pt-3 flex items-center justify-between gap-3">
            {user ? (
              <>
                <Link
                  to="/account"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 min-h-[44px] px-4 bg-tassar-cream border border-tassar-raw/60 text-xs font-bold uppercase tracking-wider text-tassar-earth flex items-center justify-center gap-2"
                >
                  <FiUser /> My Account
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    setIsOpen(false);
                    showToast('Signed out', 'info');
                  }}
                  className="min-h-[44px] px-4 border border-tassar-raw/60 text-xs font-bold uppercase tracking-wider text-tassar-madderRed"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleQuickSignIn}
                disabled={signingIn}
                className="w-full min-h-[44px] px-4 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2"
              >
                <FiLogIn />
                <span>{signingIn ? 'Connecting Google...' : 'Sign In with Google'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
