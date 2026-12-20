import { useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiChevronLeft, FiChevronRight, FiHeart, FiImage, FiStar } from 'react-icons/fi';
import type { Product } from '../types/domain';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';

interface ProductCardProps {
  product: Product;
  highlighted?: boolean;
  ratingSummary?: { avg: number; count: number };
}

export default function ProductCard({
  product,
  highlighted = false,
  ratingSummary,
}: ProductCardProps) {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [slideIdx, setSlideIdx] = useState(0);
  const [imageError, setImageError] = useState(false);

  const images = product.images || [];
  const hasValidImage = images.length > 0 && !imageError;
  const saved = isInWishlist(product.id);

  const handlePrevSlide = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setSlideIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNextSlide = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setSlideIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleWishlistClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const added = toggleWishlist(product);
    showToast(
      added ? `Saved "${product.name}" to your wishlist` : `Removed "${product.name}" from wishlist`,
      'info',
    );
  };

  const handleAddClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!product.inStock) return;
    addToCart(product);
    showToast(`Added "${product.name}" to your bag`, 'success');
  };

  return (
    <article
      id={`product-node-${product.id}`}
      onClick={() => navigate(`/product/${product.id}`)}
      className={`bg-white p-3.5 sm:p-4 flex flex-col justify-between relative group transition-shadow duration-200 border cursor-pointer hover:shadow-md ${
        highlighted
          ? 'border-tassar-madderRed ring-2 ring-tassar-madderRed/25 shadow-lg'
          : 'border-tassar-raw/50'
      }`}
    >
      <div>
        <div className="w-full aspect-[4/5] bg-tassar-cream border border-tassar-raw/25 relative overflow-hidden flex items-center justify-center mb-3.5">
          {hasValidImage ? (
            <>
              <img
                src={images[slideIdx]}
                alt={product.name}
                referrerPolicy="no-referrer"
                decoding="async"
                loading="lazy"
                onError={() => setImageError(true)}
                className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
              />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    aria-label="Previous product image"
                    className="absolute left-2 w-8 h-8 flex items-center justify-center rounded-full bg-black/60 text-white lg:opacity-0 lg:group-hover:opacity-100 transition-opacity z-10 text-xs"
                  >
                    <FiChevronLeft />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSlide}
                    aria-label="Next product image"
                    className="absolute right-2 w-8 h-8 flex items-center justify-center rounded-full bg-black/60 text-white lg:opacity-0 lg:group-hover:opacity-100 transition-opacity z-10 text-xs"
                  >
                    <FiChevronRight />
                  </button>

                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-black/45 px-2 py-1 rounded-full">
                    {images.map((_, idx) => (
                      <span
                        key={idx}
                        className={`w-1.5 h-1.5 rounded-full ${
                          idx === slideIdx ? 'bg-white' : 'bg-white/45'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-tassar-earth/45 gap-1.5 px-4 text-center">
              <FiImage className="text-2xl" />
              <span className="text-[11px] font-medium">{product.category}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleWishlistClick}
            aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
            className={`absolute top-2 right-2 z-10 min-w-[40px] min-h-[40px] flex items-center justify-center border transition-colors ${
              saved
                ? 'bg-tassar-madderRed text-white border-tassar-madderRed'
                : 'bg-white/95 text-tassar-earth border-tassar-raw/50 hover:text-tassar-madderRed'
            }`}
          >
            <FiHeart className="text-sm" />
          </button>
        </div>

        {/* Unboxed clean metadata row */}
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider mb-1.5">
          <span className="text-tassar-earth/75 truncate">{product.category}</span>
          <span className="text-tassar-earth/40" aria-hidden="true">
            ·
          </span>
          <span
            className={`shrink-0 ${
              product.inStock ? 'text-emerald-700' : 'text-tassar-madderRed'
            }`}
          >
            {product.inStock ? 'In Stock' : 'Sold Out'}
          </span>
        </div>

        <div className="text-left space-y-1.5 mb-4">
          <h3 className="font-display text-base md:text-lg font-semibold text-neutral-900 leading-snug line-clamp-1">
            {product.name}
          </h3>
          <p className="text-xs md:text-sm text-neutral-600 line-clamp-2 leading-relaxed min-h-[2.5rem]">
            {product.description}
          </p>
        </div>
      </div>

      <div className="space-y-3 pt-2 border-t border-tassar-raw/25">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-mono tabular-nums text-base md:text-lg font-bold text-neutral-900">
            ₹{Number(product.price).toLocaleString('en-IN')}
          </span>
          {ratingSummary && ratingSummary.count > 0 ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-tassar-earth tabular-nums">
              <FiStar className="text-tassar-deepGold fill-current text-xs" />
              <span>{ratingSummary.avg.toFixed(1)}</span>
              <span className="text-neutral-400">({ratingSummary.count})</span>
            </span>
          ) : (
            <span className="text-[11px] text-neutral-500">Free Shipping</span>
          )}
        </div>

        <button
          type="button"
          onClick={handleAddClick}
          disabled={!product.inStock}
          className={`w-full min-h-[44px] py-2.5 text-xs font-bold tracking-widest uppercase transition-colors whitespace-nowrap ${
            product.inStock
              ? 'bg-tassar-earth text-tassar-cream hover:bg-tassar-madderRed'
              : 'bg-neutral-100 text-neutral-400 border border-neutral-200 cursor-not-allowed'
          }`}
        >
          {product.inStock ? 'Add to Cart' : 'Sold Out'}
        </button>
      </div>
    </article>
  );
}
