import { Link } from 'react-router-dom';
import { FiHeart, FiShoppingBag, FiTrash2 } from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useWishlist } from '../context/WishlistContext';
import type { Product } from '../types/domain';

export default function Wishlist() {
  const { wishlistItems, removeFromWishlist, clearWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const handleMoveToCart = (item: Product) => {
    if (!item.inStock) {
      showToast('This item is currently sold out.', 'info');
      return;
    }
    addToCart(item);
    removeFromWishlist(item.id);
    showToast(`Moved "${item.name}" to your shopping bag`, 'success');
  };

  return (
    <div className="pt-20 lg:pt-28 px-4 sm:px-6 max-w-6xl mx-auto min-h-screen bg-tassar-cream pb-24 text-tassar-earth">
      <div className="mb-8 lg:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-tassar-earth/25 pb-5 text-left">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] text-tassar-madderRed font-bold block">
            Saved Handloom Selects
          </span>
          <h1 className="text-3xl md:text-4xl font-display font-bold mt-1 text-neutral-900">
            Your Wishlist
          </h1>
        </div>
        {wishlistItems.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearWishlist();
              showToast('Cleared wishlist items', 'info');
            }}
            className="min-h-[40px] text-xs font-bold uppercase tracking-wider text-neutral-600 hover:text-tassar-madderRed transition-colors self-start sm:self-auto"
          >
            Clear All
          </button>
        )}
      </div>

      {wishlistItems.length === 0 ? (
        <div className="bg-white border border-tassar-raw/50 p-10 md:p-16 text-center max-w-xl mx-auto space-y-4">
          <FiHeart className="text-3xl text-tassar-deepGold mx-auto" />
          <h2 className="font-display text-xl font-bold text-neutral-900">
            No Saved Pieces Yet
          </h2>
          <p className="text-sm text-neutral-600">
            Tap the heart icon on any saree, shawl, or cloth piece in the marketplace to keep it here for later.
          </p>
          <Link
            to="/shop"
            className="inline-flex min-h-[44px] items-center justify-center bg-tassar-earth text-tassar-cream py-3 px-6 text-xs font-bold tracking-widest uppercase hover:bg-tassar-madderRed transition-colors"
          >
            Explore Marketplace
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {wishlistItems.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-tassar-raw/50 p-4 flex flex-col justify-between text-left"
            >
              <div>
                <Link
                  to={`/product/${item.id}`}
                  className="block w-full aspect-[4/3] bg-tassar-cream border border-tassar-raw/25 overflow-hidden mb-3"
                >
                  {item.images[0] ? (
                    <img
                      src={item.images[0]}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      decoding="async"
                      loading="lazy"
                      className="w-full h-full object-cover hover:scale-103 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-400">
                      <FiShoppingBag className="text-2xl" />
                    </div>
                  )}
                </Link>

                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider mb-1">
                  <span className="text-tassar-earth/75">{item.category}</span>
                  <span className={item.inStock ? 'text-emerald-700' : 'text-tassar-madderRed'}>
                    {item.inStock ? 'In Stock' : 'Sold Out'}
                  </span>
                </div>

                <Link to={`/product/${item.id}`}>
                  <h2 className="font-display text-lg font-bold text-neutral-900 hover:text-tassar-madderRed transition-colors line-clamp-1">
                    {item.name}
                  </h2>
                </Link>
                <p className="font-mono tabular-nums text-base font-bold text-neutral-900 mt-1">
                  ₹{Number(item.price).toLocaleString('en-IN')}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-4 mt-4 border-t border-tassar-raw/25">
                <button
                  type="button"
                  onClick={() => handleMoveToCart(item)}
                  disabled={!item.inStock}
                  className={`flex-1 min-h-[44px] py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                    item.inStock
                      ? 'bg-tassar-earth text-tassar-cream hover:bg-tassar-madderRed'
                      : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
                  }`}
                >
                  {item.inStock ? 'Move to Bag' : 'Sold Out'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    removeFromWishlist(item.id);
                    showToast(`Removed "${item.name}" from wishlist`, 'info');
                  }}
                  aria-label="Remove from wishlist"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-tassar-raw/50 text-neutral-700 hover:text-tassar-madderRed hover:border-tassar-madderRed transition-colors"
                >
                  <FiTrash2 className="text-sm" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
