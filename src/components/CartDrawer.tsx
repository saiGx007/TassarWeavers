import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  FiArrowRight,
  FiImage,
  FiMinus,
  FiPlus,
  FiShield,
  FiShoppingBag,
  FiTrash2,
  FiX,
} from 'react-icons/fi';
import { useCart } from '../context/CartContext';

export default function CartDrawer() {
  const {
    cartItems,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeFromCart,
    getCartTotal,
    totalItemsCount,
  } = useCart();
  const location = useLocation();

  useEffect(() => {
    closeDrawer();
  }, [location.pathname, closeDrawer]);

  useEffect(() => {
    if (!isDrawerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeDrawer();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  const subtotal = getCartTotal();

  return (
    <div
      aria-hidden={!isDrawerOpen}
      className={`fixed inset-0 z-50 transition-opacity duration-200 ${
        isDrawerOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      {/* Backdrop */}
      <div
        onClick={closeDrawer}
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
      />

      {/* Slide-over drawer panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Bag"
        className={`absolute top-0 right-0 h-full w-full max-w-md bg-tassar-cream border-l border-tassar-raw/60 shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
          isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-tassar-raw/45 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FiShoppingBag className="text-tassar-madderRed text-lg" />
            <div>
              <h2 className="font-display text-lg font-bold text-tassar-earth leading-tight">
                Your Weave Bag
              </h2>
              <p className="text-[11px] font-mono tabular-nums uppercase tracking-wider text-neutral-500">
                {totalItemsCount} {totalItemsCount === 1 ? 'piece' : 'pieces'} selected
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close bag drawer"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-tassar-raw/45 text-tassar-earth hover:text-tassar-madderRed hover:border-tassar-earth transition-colors bg-tassar-cream/40"
          >
            <FiX className="text-lg" />
          </button>
        </div>

        {/* Complimentary insured dispatch note */}
        <div className="px-5 py-2.5 bg-tassar-raw/25 border-b border-tassar-raw/40 flex items-center gap-2 text-xs text-tassar-earth">
          <FiShield className="text-tassar-madderRed shrink-0" />
          <span className="font-medium">
            Complimentary insured India dispatch &amp; Silk Mark authenticity card included.
          </span>
        </div>

        {/* Item list */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {cartItems.length === 0 ? (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-4">
              <div className="w-12 h-12 bg-white border border-tassar-raw/50 flex items-center justify-center text-tassar-earth/50 mb-4">
                <FiShoppingBag className="text-xl" />
              </div>
              <h3 className="font-display text-xl font-bold text-tassar-earth mb-2">
                Your bag is empty
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed max-w-xs mb-6">
                Explore handspun Tassar silk sarees, unstitched cloth, and heritage shawls directly from our pit looms.
              </p>
              <Link
                to="/shop"
                onClick={closeDrawer}
                className="min-h-[44px] px-6 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors inline-flex items-center gap-2"
              >
                Explore Collection <FiArrowRight />
              </Link>
            </div>
          ) : (
            cartItems.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-tassar-raw/45 p-3.5 flex gap-3.5"
              >
                <Link
                  to={`/product/${item.id}`}
                  onClick={closeDrawer}
                  className="w-20 h-24 bg-tassar-cream border border-tassar-raw/35 shrink-0 overflow-hidden flex items-center justify-center"
                >
                  {item.images?.[0] ? (
                    <img
                      src={item.images[0]}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FiImage className="text-tassar-earth/35 text-xl" />
                  )}
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${item.id}`}
                        onClick={closeDrawer}
                        className="font-display text-sm font-bold text-tassar-earth hover:text-tassar-madderRed transition-colors line-clamp-1"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="text-neutral-400 hover:text-tassar-madderRed p-1 -mt-1 -mr-1 transition-colors"
                      >
                        <FiTrash2 className="text-sm" />
                      </button>
                    </div>
                    <p className="text-[11px] uppercase tracking-wider text-neutral-500 mt-0.5">
                      {item.category}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3">
                    <div className="inline-flex items-center border border-tassar-raw/60 bg-tassar-cream/40">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="w-9 h-9 flex items-center justify-center text-tassar-earth hover:bg-tassar-raw/40 transition-colors"
                      >
                        <FiMinus className="text-xs" />
                      </button>
                      <span className="w-8 text-center font-mono tabular-nums text-xs font-bold text-tassar-earth">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="w-9 h-9 flex items-center justify-center text-tassar-earth hover:bg-tassar-raw/40 transition-colors"
                      >
                        <FiPlus className="text-xs" />
                      </button>
                    </div>

                    <span className="font-mono tabular-nums text-sm font-bold text-neutral-900">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Checkout Actions */}
        {cartItems.length > 0 && (
          <div className="p-5 bg-white border-t border-tassar-raw/50 space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-neutral-500">
                Subtotal
              </span>
              <span className="font-mono tabular-nums text-xl font-bold text-neutral-900">
                ₹{subtotal.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="text-[11px] text-neutral-500">
              Handcrafted taxes &amp; shipping included · Order direct via checkout or WhatsApp
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={closeDrawer}
                className="min-h-[44px] px-4 border border-tassar-earth/40 text-xs font-bold uppercase tracking-widest text-tassar-earth hover:border-tassar-earth transition-colors"
              >
                Continue Shopping
              </button>
              <Link
                to="/cart"
                onClick={closeDrawer}
                className="min-h-[44px] px-4 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors flex items-center justify-center gap-2"
              >
                Checkout <FiArrowRight />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
