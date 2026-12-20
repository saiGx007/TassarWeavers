import { Link, useLocation } from 'react-router-dom';
import { FiCompass, FiHome, FiSearch, FiShoppingBag, FiUser } from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import { useFirebase } from '../context/FirebaseContext';

export default function MobileBottomNav() {
  const location = useLocation();
  const { totalItemsCount } = useCart();
  const { user } = useFirebase();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <nav
      aria-label="Mobile Primary Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-tassar-cream/95 backdrop-blur-md border-t border-tassar-earth/15 grid grid-cols-5"
    >
      <Link
        to="/"
        className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
          isActive('/') ? 'text-tassar-madderRed font-bold' : 'text-tassar-earth/75'
        }`}
      >
        <FiHome className="text-lg" />
        <span className="text-[10px] tracking-wide">Home</span>
      </Link>

      <Link
        to="/shop"
        className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
          isActive('/shop') ? 'text-tassar-madderRed font-bold' : 'text-tassar-earth/75'
        }`}
      >
        <FiSearch className="text-lg" />
        <span className="text-[10px] tracking-wide">Shop</span>
      </Link>

      <Link
        to="/custom-design"
        className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
          isActive('/custom-design') ? 'text-tassar-madderRed font-bold' : 'text-tassar-earth/75'
        }`}
      >
        <FiCompass className="text-lg" />
        <span className="text-[10px] tracking-wide">Custom</span>
      </Link>

      <Link
        to="/cart"
        className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
          isActive('/cart') ? 'text-tassar-madderRed font-bold' : 'text-tassar-earth/75'
        }`}
      >
        <div className="relative">
          <FiShoppingBag className="text-lg" />
          {totalItemsCount > 0 && (
            <span className="absolute -top-1.5 -right-2.5 bg-tassar-madderRed text-white text-[9px] font-mono tabular-nums font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
              {totalItemsCount}
            </span>
          )}
        </div>
        <span className="text-[10px] tracking-wide">Bag</span>
      </Link>

      <Link
        to="/account"
        className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
          isActive('/account') ? 'text-tassar-madderRed font-bold' : 'text-tassar-earth/75'
        }`}
      >
        {user?.photoURL ? (
          <img
            src={user.photoURL}
            alt="Account"
            referrerPolicy="no-referrer"
            className={`w-5 h-5 rounded-full object-cover border ${
              isActive('/account') ? 'border-tassar-madderRed' : 'border-tassar-earth/40'
            }`}
          />
        ) : (
          <FiUser className="text-lg" />
        )}
        <span className="text-[10px] tracking-wide">{user ? 'Profile' : 'Sign In'}</span>
      </Link>
    </nav>
  );
}
