import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  FiArrowLeft,
  FiAward,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiHeart,
  FiImage,
  FiLogIn,
  FiRefreshCw,
  FiShield,
  FiShoppingBag,
  FiStar,
  FiTrash2,
  FiTruck,
  FiUser,
} from 'react-icons/fi';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { useFirebase } from '../context/FirebaseContext';
import { useToast } from '../context/ToastContext';
import { useWishlist } from '../context/WishlistContext';
import {
  createProductReview,
  deleteProductReview,
  fetchCatalog,
  fetchProductById,
  fetchProductReviews,
} from '../services/firestoreService';
import {
  getWeaverAttribution,
  type Product,
  type ProductReview,
} from '../types/domain';
import { getRecentlyViewedIds, recordRecentlyViewed } from '../utils/recentlyViewed';

const SILK_CARE_RULES = [
  {
    title: 'Dry Clean First, Gentle Cold Rinse Later',
    detail:
      'For the first two cleanings, opt for trusted dry cleaning. Afterward, hand-rinse gently in cold water with mild soapnut (reetha) or silk-safe wash—never wring or soak.',
  },
  {
    title: 'Dry Strictly in Shade',
    detail:
      'Natural madder and indigo botanical dyes deepen in character when dried away from harsh afternoon sunlight.',
  },
  {
    title: 'Wrap in Breathable Mulmul Cotton',
    detail:
      'Store folded inside unbleached muslin or cotton cloth—avoid plastic garment covers so raw wild Tassar fibers stay supple.',
  },
  {
    title: 'Low Steam on Reverse Side',
    detail:
      'Refold zari and temple borders every 3–4 months and press gently on low heat from the reverse side using a thin pressing cloth.',
  },
];

function formatReviewDate(ts: unknown): string {
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as { toDate: unknown }).toDate === 'function') {
    const date = (ts as { toDate: () => Date }).toDate();
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  return 'Recent';
}

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { user, isAdmin, signInWithGoogle } = useFirebase();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [silkCareOpen, setSilkCareOpen] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>([]);

  // Review composer state
  const [ratingInput, setRatingInput] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!id) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const [found, fetchedReviews, catalogRes] = await Promise.all([
        fetchProductById(id),
        fetchProductReviews(id),
        fetchCatalog(),
      ]);
      if (!active) return;

      setProduct(found);
      setReviews(fetchedReviews);
      setCatalog(catalogRes.products);
      setActiveImageIdx(0);

      if (found) {
        const updatedRecent = recordRecentlyViewed(found.id);
        setRecentIds(updatedRecent);
      } else {
        setRecentIds(getRecentlyViewedIds());
      }
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  const reviewStats = useMemo(() => {
    if (reviews.length === 0) return { avg: 0, count: 0 };
    const total = reviews.reduce((sum, item) => sum + item.rating, 0);
    return {
      avg: Number((total / reviews.length).toFixed(1)),
      count: reviews.length,
    };
  }, [reviews]);

  const relatedProducts = useMemo(() => {
    if (!product || catalog.length === 0) return [];
    const others = catalog.filter((item) => item.id !== product.id);
    const sameCat = others.filter((item) => item.category === product.category);
    const complementary = others.filter((item) => item.category !== product.category);
    return [...sameCat, ...complementary].slice(0, 3);
  }, [product, catalog]);

  const recentlyViewedProducts = useMemo(() => {
    if (!product || recentIds.length === 0 || catalog.length === 0) return [];
    const byId = new Map(catalog.map((item) => [item.id, item]));
    return recentIds
      .filter((itemId) => itemId !== product.id)
      .map((itemId) => byId.get(itemId))
      .filter((item): item is Product => Boolean(item))
      .slice(0, 6);
  }, [product, recentIds, catalog]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-tassar-cream">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-tassar-earth border-t-transparent animate-spin" />
          <p className="text-xs uppercase tracking-widest font-mono text-tassar-earth font-bold">
            Loading Artisan Creation...
          </p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-tassar-cream px-6 text-center">
        <h1 className="font-display text-3xl font-bold text-neutral-900 mb-2">
          Creation Not Found
        </h1>
        <p className="text-sm text-neutral-600 mb-6 max-w-sm">
          The product profile you are trying to view may have been archived or removed.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="min-h-[44px] bg-tassar-earth text-tassar-cream px-8 py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors"
        >
          Return to Marketplace
        </button>
      </div>
    );
  }

  const images = product.images || [];
  const saved = isInWishlist(product.id);
  const weaverInfo = getWeaverAttribution(product);

  const technicalSpecifications = [
    { label: 'Collection', value: product.category },
    { label: 'Material', value: '100% Pure Organic Hand-Reeled Wild Tassar Silk' },
    { label: 'Loom Type', value: 'Traditional Wooden Pit Loom' },
    { label: 'Dyeing Process', value: 'Natural Plant Extracts & Mineral Mordants' },
    {
      label: 'Dimensions',
      value:
        product.category === 'Sarees'
          ? '5.5 Meters + 80cm Integrated Blouse Piece'
          : 'Traditional Full Length Handwoven Cut',
    },
    { label: 'Yarn Density', value: '80s High-Count Twisted Structural Warp' },
  ];

  const handleAddToCart = () => {
    if (!product.inStock) return;
    addToCart(product);
    showToast(`Added "${product.name}" to your bag`, 'success');
  };

  const handleWishlistToggle = () => {
    const added = toggleWishlist(product);
    showToast(
      added ? `Saved "${product.name}" to your wishlist` : `Removed "${product.name}" from wishlist`,
      'info',
    );
  };

  const handleGoogleSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await signInWithGoogle();
      showToast('Signed in — you can now share a review', 'success');
    } catch {
      showToast('Google Sign-In was cancelled or blocked', 'error');
    } finally {
      setSigningIn(false);
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (reviewComment.trim().length < 5) {
      showToast('Please write a short comment (at least 5 characters)', 'error');
      return;
    }

    setSubmittingReview(true);
    try {
      const created = await createProductReview({
        productId: product.id,
        userId: user.uid,
        authorName: user.displayName || 'Handloom Patron',
        authorPhoto: user.photoURL || '',
        rating: ratingInput,
        title: reviewTitle,
        comment: reviewComment,
      });
      setReviews((prev) => [created, ...prev]);
      setReviewTitle('');
      setReviewComment('');
      setRatingInput(5);
      showToast('Thank you! Your review is live.', 'success');
    } catch {
      showToast('Unable to publish review right now. Check permissions.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await deleteProductReview(reviewId);
      setReviews((prev) => prev.filter((item) => item.id !== reviewId));
      showToast('Review removed', 'info');
    } catch {
      showToast('Could not remove review', 'error');
    }
  };

  return (
    <div className="pt-20 lg:pt-24 bg-tassar-cream min-h-screen pb-28 text-neutral-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 lg:mt-6">
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="group inline-flex min-h-[44px] items-center gap-2 text-xs font-bold uppercase tracking-widest text-tassar-earth hover:text-tassar-madderRed transition-colors mb-5 lg:mb-8"
        >
          <FiArrowLeft className="text-sm group-hover:-translate-x-1 transition-transform" />
          <span>Back to Catalog</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-14 items-start">
          {/* LEFT: GALLERY */}
          <div className="lg:col-span-7 space-y-3 lg:space-y-4 lg:sticky lg:top-28">
            <div className="w-full aspect-[4/5] max-h-[680px] bg-white border border-tassar-raw/40 relative overflow-hidden flex items-center justify-center">
              {images.length > 0 ? (
                <>
                  <img
                    src={images[activeImageIdx]}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveImageIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1))
                        }
                        aria-label="Previous image"
                        className="absolute left-3 w-10 h-10 rounded-full bg-black/55 text-white flex items-center justify-center"
                      >
                        <FiChevronLeft />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveImageIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1))
                        }
                        aria-label="Next image"
                        className="absolute right-3 w-10 h-10 rounded-full bg-black/55 text-white flex items-center justify-center"
                      >
                        <FiChevronRight />
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center gap-2 text-neutral-400">
                  <FiImage className="text-3xl" />
                  <span className="text-xs uppercase tracking-wider">No Media Available</span>
                </div>
              )}

              {!product.inStock && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-[2px] flex items-center justify-center">
                  <span className="border-2 border-tassar-madderRed text-tassar-madderRed px-6 py-2 text-xs font-bold tracking-widest uppercase">
                    Sold Out From Loom
                  </span>
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                {images.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-16 h-16 sm:w-20 sm:h-20 bg-white border transition-all overflow-hidden shrink-0 ${
                      activeImageIdx === idx
                        ? 'border-tassar-madderRed ring-2 ring-tassar-madderRed/15'
                        : 'border-tassar-raw/40 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} view ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: PURCHASE MODULE */}
          <div className="lg:col-span-5 space-y-6 text-left">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-tassar-madderRed">
                  <span>Authentic Weave</span>
                  <FiChevronRight />
                  <span className="text-tassar-earth">{product.category}</span>
                </div>

                {reviewStats.count > 0 && (
                  <a
                    href="#product-reviews"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-tassar-earth hover:text-tassar-madderRed tabular-nums"
                  >
                    <FiStar className="text-tassar-deepGold fill-current" />
                    <span>{reviewStats.avg.toFixed(1)}</span>
                    <span className="text-neutral-500">
                      ({reviewStats.count} {reviewStats.count === 1 ? 'review' : 'reviews'})
                    </span>
                  </a>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-neutral-900 leading-tight">
                {product.name}
              </h1>

              <div className="pt-1 flex flex-wrap items-baseline gap-3">
                <span className="font-mono tabular-nums text-2xl sm:text-3xl font-black text-neutral-900">
                  ₹{Number(product.price).toLocaleString('en-IN')}
                </span>
                <span className="text-xs text-emerald-700 font-semibold">
                  Inclusive of cluster weaver wages
                </span>
              </div>
            </div>

            <div className="bg-white border border-tassar-raw/50 p-4 sm:p-5 space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-widest text-tassar-earth border-b border-tassar-raw/25 pb-2">
                Artisan Heritage &amp; Narrative
              </h2>
              <p className="text-sm leading-relaxed text-neutral-800 whitespace-pre-line pt-1">
                {product.description ||
                  'Crafted by local cluster weavers utilizing traditional wild Tassar silk pit-loom techniques.'}
              </p>
            </div>

            {/* WEAVER ATTRIBUTION BLOCK */}
            <div className="bg-white border border-tassar-raw/50 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-tassar-raw/25 pb-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-tassar-madderRed">
                  <FiAward className="text-sm" />
                  <span>Woven By Artisan Lineage</span>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-neutral-500">
                  ~{weaverInfo.loomHours} Loom Hours
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                    Master Weaver
                  </span>
                  <span className="font-display text-sm font-bold text-tassar-earth">
                    {weaverInfo.weaverName}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                    Origin Cluster
                  </span>
                  <span className="font-medium text-neutral-900">
                    {weaverInfo.weaverCluster}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-tassar-earth">
                Product Specifications
              </h2>
              <div className="border border-tassar-raw/50 bg-white divide-y divide-tassar-raw/25">
                {technicalSpecifications.map((spec) => (
                  <div
                    key={spec.label}
                    className="grid grid-cols-1 sm:grid-cols-12 p-3.5 gap-1 sm:gap-4 items-center text-xs"
                  >
                    <div className="sm:col-span-4 font-bold text-tassar-earth uppercase tracking-wide">
                      {spec.label}
                    </div>
                    <div className="sm:col-span-8 text-neutral-900 font-medium">{spec.value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* SILK CARE & AUTHENTICITY ACCORDION */}
            <div className="bg-white border border-tassar-raw/50 overflow-hidden">
              <button
                type="button"
                onClick={() => setSilkCareOpen((prev) => !prev)}
                aria-expanded={silkCareOpen}
                className="w-full min-h-[48px] px-4 py-3.5 flex items-center justify-between gap-3 text-left"
              >
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-tassar-earth block">
                    Silk Care &amp; Authenticity Guide
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    Preserving wild Tassar fiber luster across decades
                  </span>
                </div>
                <FiChevronDown
                  className={`text-tassar-earth transition-transform duration-200 shrink-0 ${
                    silkCareOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {silkCareOpen && (
                <div className="px-4 pb-4 pt-2 border-t border-tassar-raw/25 bg-tassar-cream/25 space-y-3">
                  {SILK_CARE_RULES.map((rule) => (
                    <div key={rule.title} className="space-y-0.5">
                      <h3 className="text-xs font-bold text-tassar-earth">{rule.title}</h3>
                      <p className="text-xs text-neutral-700 leading-relaxed">{rule.detail}</p>
                    </div>
                  ))}
                  <p className="text-[11px] font-semibold text-tassar-madderRed pt-2 border-t border-tassar-raw/25">
                    Every parcel ships with a physical card signed by our cluster coordinator certifying 100% pure wild pit-loom silk.
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 bg-white border border-tassar-raw/40 p-3.5 text-center">
              <div className="flex flex-col items-center space-y-1 text-tassar-earth">
                <FiShield className="text-base text-tassar-deepGold" />
                <span className="text-[10px] font-bold uppercase tracking-wider">100% Handloom</span>
              </div>
              <div className="flex flex-col items-center space-y-1 text-tassar-earth">
                <FiTruck className="text-base text-tassar-deepGold" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Free Shipping</span>
              </div>
              <div className="flex flex-col items-center space-y-1 text-tassar-earth">
                <FiRefreshCw className="text-base text-tassar-deepGold" />
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Cluster Certified
                </span>
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!product.inStock}
                className={`flex-1 min-h-[48px] py-4 text-xs font-bold tracking-widest uppercase transition-colors flex items-center justify-center gap-3 ${
                  product.inStock
                    ? 'bg-tassar-earth text-tassar-cream hover:bg-tassar-madderRed'
                    : 'bg-neutral-100 text-neutral-400 border border-neutral-200 cursor-not-allowed'
                }`}
              >
                <FiShoppingBag className="text-sm" />
                <span>{product.inStock ? 'Add Artisan Piece to Bag' : 'Sold Out'}</span>
              </button>

              <button
                type="button"
                onClick={handleWishlistToggle}
                aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`min-w-[48px] min-h-[48px] p-4 border transition-colors ${
                  saved
                    ? 'bg-tassar-madderRed text-white border-tassar-madderRed'
                    : 'bg-white text-tassar-earth border-tassar-raw/60 hover:border-tassar-earth'
                }`}
              >
                <FiHeart className="text-base" />
              </button>
            </div>
          </div>
        </div>

        {/* CUSTOMER REVIEWS & RATINGS */}
        <section
          id="product-reviews"
          className="mt-16 pt-12 border-t border-tassar-raw/45 text-left"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Summary & Review Composer */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <span className="text-xs uppercase tracking-widest text-tassar-madderRed font-bold block">
                  Patron Feedback
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-tassar-earth mt-1">
                  Customer Reviews
                </h2>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex items-center gap-1 text-tassar-deepGold">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <FiStar
                        key={star}
                        className={`text-base ${
                          star <= Math.round(reviewStats.avg || 5)
                            ? 'fill-current'
                            : 'text-neutral-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono tabular-nums text-sm font-bold text-neutral-900">
                    {reviewStats.count > 0 ? `${reviewStats.avg.toFixed(1)} / 5` : 'No ratings yet'}
                  </span>
                  <span className="text-xs text-neutral-500">
                    · {reviewStats.count} {reviewStats.count === 1 ? 'review' : 'reviews'}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-tassar-raw/50 p-5 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-widest text-tassar-earth">
                  Share Your Impression
                </h3>

                {user ? (
                  <form onSubmit={handleReviewSubmit} className="space-y-4">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-600 block mb-2">
                        Rating
                      </span>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRatingInput(star)}
                            aria-label={`Rate ${star} stars`}
                            className="min-w-[40px] min-h-[40px] flex items-center justify-center border border-tassar-raw/45 bg-tassar-cream/40 hover:border-tassar-earth transition-colors"
                          >
                            <FiStar
                              className={`text-lg ${
                                star <= ratingInput
                                  ? 'text-tassar-deepGold fill-current'
                                  : 'text-neutral-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-600 block mb-1">
                        Headline (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={100}
                        value={reviewTitle}
                        onChange={(e) => setReviewTitle(e.target.value)}
                        placeholder="e.g. Extraordinary handloom luster"
                        className="w-full min-h-[44px] bg-tassar-cream/40 border border-tassar-raw/60 px-3 py-2 text-sm text-neutral-900 outline-none focus:border-tassar-earth"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-600 block mb-1">
                        Your Review
                      </label>
                      <textarea
                        rows={3}
                        required
                        maxLength={1000}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="How was the drape, texture, and shade in natural light?"
                        className="w-full bg-tassar-cream/40 border border-tassar-raw/60 p-3 text-sm text-neutral-900 outline-none focus:border-tassar-earth"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="w-full min-h-[44px] bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors disabled:opacity-60"
                    >
                      {submittingReview ? 'Publishing...' : 'Publish Review'}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-neutral-600 leading-relaxed">
                      Sign in with Google to leave an authentic rating and note for fellow patrons.
                    </p>
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={signingIn}
                      className="w-full min-h-[44px] px-4 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors flex items-center justify-center gap-2"
                    >
                      <FiLogIn />
                      <span>{signingIn ? 'Connecting...' : 'Sign in with Google'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Review Cards List */}
            <div className="lg:col-span-7 space-y-4">
              {reviews.length === 0 ? (
                <div className="bg-white border border-tassar-raw/45 p-8 text-center space-y-2">
                  <FiStar className="text-2xl text-tassar-deepGold mx-auto" />
                  <h3 className="font-display text-lg font-bold text-tassar-earth">
                    Be the First to Review This Weave
                  </h3>
                  <p className="text-xs text-neutral-600 max-w-md mx-auto">
                    Your perspective helps other patrons choose the right wild Tassar drape and shade.
                  </p>
                </div>
              ) : (
                reviews.map((rev) => {
                  const canDelete = Boolean(user && (user.uid === rev.userId || isAdmin));
                  return (
                    <article
                      key={rev.id}
                      className="bg-white border border-tassar-raw/45 p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {rev.authorPhoto ? (
                            <img
                              src={rev.authorPhoto}
                              alt={rev.authorName}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-full object-cover border border-tassar-raw shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-tassar-cream border border-tassar-raw flex items-center justify-center text-tassar-earth shrink-0">
                              <FiUser className="text-sm" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-neutral-900 truncate">
                              {rev.authorName}
                            </p>
                            <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                              <span>Verified Patron</span>
                              <span aria-hidden="true">·</span>
                              <span>{formatReviewDate(rev.createdAt)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="flex items-center gap-0.5 text-tassar-deepGold">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <FiStar
                                key={star}
                                className={`text-xs ${
                                  star <= rev.rating ? 'fill-current' : 'text-neutral-300'
                                }`}
                              />
                            ))}
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(rev.id)}
                              aria-label="Delete review"
                              className="text-neutral-400 hover:text-tassar-madderRed p-1 transition-colors"
                            >
                              <FiTrash2 className="text-sm" />
                            </button>
                          )}
                        </div>
                      </div>

                      {rev.title && (
                        <h4 className="font-display text-base font-bold text-tassar-earth">
                          {rev.title}
                        </h4>
                      )}
                      <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-line">
                        {rev.comment}
                      </p>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* PAIR IT WITH / SIMILAR HANDLOOM WEAVES */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-tassar-raw/45 text-left">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
              <div>
                <span className="text-xs uppercase tracking-widest text-tassar-madderRed font-bold block">
                  Curated Pairing
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-tassar-earth mt-1">
                  Pair It With &amp; Similar Weaves
                </h2>
              </div>
              <Link
                to="/shop"
                className="text-xs font-bold uppercase tracking-widest text-tassar-earth border-b border-tassar-earth pb-0.5 hover:text-tassar-madderRed hover:border-tassar-madderRed self-start sm:self-auto"
              >
                Explore Full Marketplace
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}

        {/* RECENTLY VIEWED STRIP */}
        {recentlyViewedProducts.length > 0 && (
          <section className="mt-14 pt-10 border-t border-tassar-raw/40 text-left">
            <div className="flex items-center gap-2 mb-5">
              <FiClock className="text-tassar-madderRed text-base" />
              <h2 className="font-display text-2xl font-bold text-tassar-earth">
                Recently Viewed
              </h2>
            </div>

            <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 no-scrollbar">
              {recentlyViewedProducts.map((item) => (
                <Link
                  key={item.id}
                  to={`/product/${item.id}`}
                  className="w-[68vw] sm:w-[250px] shrink-0 snap-start bg-white border border-tassar-raw/45 p-3 hover:border-tassar-earth transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/5] w-full bg-tassar-cream border border-tassar-raw/30 overflow-hidden mb-3">
                      {item.images?.[0] && (
                        <img
                          src={item.images[0]}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-tassar-earth/70">
                      {item.category}
                    </span>
                    <h3 className="font-display text-sm font-bold text-neutral-900 line-clamp-1 mt-0.5">
                      {item.name}
                    </h3>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-bold text-neutral-900 mt-2 block">
                    ₹{Number(item.price).toLocaleString('en-IN')}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* MOBILE STICKY PURCHASE FOOTER */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-tassar-raw/40 px-4 py-2.5 z-40 flex items-center justify-between gap-2.5">
        <div className="flex flex-col text-left shrink-0">
          <span className="text-[10px] uppercase font-bold text-tassar-earth tracking-wider">
            Price
          </span>
          <span className="font-mono tabular-nums text-base font-bold text-neutral-900">
            ₹{Number(product.price).toLocaleString('en-IN')}
          </span>
        </div>

        <button
          type="button"
          onClick={handleWishlistToggle}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          className={`min-w-[44px] min-h-[44px] flex items-center justify-center border transition-colors ${
            saved
              ? 'bg-tassar-madderRed text-white border-tassar-madderRed'
              : 'bg-white text-tassar-earth border-tassar-raw/60'
          }`}
        >
          <FiHeart className="text-base" />
        </button>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!product.inStock}
          className={`min-h-[44px] px-5 py-2.5 text-xs font-bold tracking-widest uppercase transition-colors flex items-center gap-2 grow justify-center ${
            product.inStock
              ? 'bg-tassar-earth text-tassar-cream active:bg-tassar-madderRed'
              : 'bg-neutral-100 text-neutral-400 border border-neutral-200 cursor-not-allowed'
          }`}
        >
          <FiShoppingBag />
          <span>{product.inStock ? 'Add to Bag' : 'Sold Out'}</span>
        </button>
      </div>
    </div>
  );
}
