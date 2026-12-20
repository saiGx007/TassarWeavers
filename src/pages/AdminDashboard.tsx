import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { Link } from 'react-router-dom';
import {
  FiArrowLeft,
  FiArrowUp,
  FiBox,
  FiCheck,
  FiCheckCircle,
  FiCompass,
  FiCopy,
  FiDatabase,
  FiEdit2,
  FiHome,
  FiImage,
  FiList,
  FiLock,
  FiLogOut,
  FiMail,
  FiMenu,
  FiMessageSquare,
  FiPhone,
  FiPlusCircle,
  FiRefreshCw,
  FiSearch,
  FiShoppingBag,
  FiStar,
  FiTag,
  FiTrash2,
  FiTrendingUp,
  FiUploadCloud,
  FiX,
  FiXCircle,
} from 'react-icons/fi';
import { useFirebase } from '../context/FirebaseContext';
import { useToast } from '../context/ToastContext';
import { DEFAULT_HOME_LAYOUT } from '../data/defaultCatalog';
import {
  createProduct,
  deleteCustomDesign,
  deleteOrderRecord,
  deleteProduct,
  deleteProductReview,
  fetchAllCustomDesigns,
  fetchAllOrders,
  fetchAllReviews,
  fetchCatalog,
  fetchEmailRelayStatus,
  fetchHomeLayout,
  saveHomeLayout,
  seedInitialCatalogAndLayout,
  toggleProductStock,
  updateCustomDesignStatus,
  updateOrderStatus,
  updateProduct,
} from '../services/firestoreService';
import {
  CUSTOM_DESIGN_STATUSES,
  ORDER_STATUSES,
  PRODUCT_CATEGORIES,
  type CustomDesignRequest,
  type CustomDesignStatus,
  type HomeLayout,
  type Order,
  type OrderStatus,
  type Product,
  type ProductCategory,
  type ProductReview,
} from '../types/domain';
import { compressImageToDataUrl } from '../utils/imageCompression';

type AdminTab = 'overview' | 'manage' | 'homeLayout' | 'orders' | 'designs' | 'reviews';

const TAB_META: Array<{
  id: AdminTab;
  label: string;
  shortLabel: string;
  heading: string;
  subtitle: string;
}> = [
  {
    id: 'overview',
    label: 'Overview',
    shortLabel: 'Overview',
    heading: 'Operations Overview',
    subtitle: 'Store KPIs, catalog sync status, and automated order email alerts.',
  },
  {
    id: 'manage',
    label: 'Products',
    shortLabel: 'Products',
    heading: 'Manage Products',
    subtitle: 'Search, edit prices, update images, toggle stock, and publish new weaves.',
  },
  {
    id: 'orders',
    label: 'Client Orders',
    shortLabel: 'Orders',
    heading: 'Client Orders',
    subtitle: 'Review full delivery addresses, update fulfillment progress, and contact buyers.',
  },
  {
    id: 'designs',
    label: 'Custom Designs',
    shortLabel: 'Designs',
    heading: 'Bespoke Design Requests',
    subtitle: 'Track custom weave inquiries from initial sketch through loom completion.',
  },
  {
    id: 'homeLayout',
    label: 'Home Layout',
    shortLabel: 'Home',
    heading: 'Home Page Customizer',
    subtitle: 'Edit curated collection titles, arrival banners, and featured cover cards.',
  },
  {
    id: 'reviews',
    label: 'Reviews',
    shortLabel: 'Reviews',
    heading: 'Customer Reviews',
    subtitle: 'Moderate verified patron ratings and feedback across products.',
  },
];

function getTabIcon(tab: AdminTab) {
  switch (tab) {
    case 'overview':
      return <FiTrendingUp aria-hidden="true" className="shrink-0" />;
    case 'manage':
      return <FiList aria-hidden="true" className="shrink-0" />;
    case 'homeLayout':
      return <FiHome aria-hidden="true" className="shrink-0" />;
    case 'orders':
      return <FiShoppingBag aria-hidden="true" className="shrink-0" />;
    case 'designs':
      return <FiCompass aria-hidden="true" className="shrink-0" />;
    case 'reviews':
      return <FiStar aria-hidden="true" className="shrink-0" />;
  }
}

function cleanPhoneForWa(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export default function AdminDashboard() {
  const formId = useId();
  const { user, authReady, isAdmin, checkingAdmin, signInWithGoogle, logout } = useFirebase();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAddFormMobile, setShowAddFormMobile] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [usingFallbackCatalog, setUsingFallbackCatalog] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [designs, setDesigns] = useState<CustomDesignRequest[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [homeLayout, setHomeLayout] = useState<HomeLayout>(DEFAULT_HOME_LAYOUT);
  const [emailRelay, setEmailRelay] = useState<{
    configured: boolean;
    recipientHint: string | null;
    senderHint: string | null;
  }>({ configured: false, recipientHint: null, senderHint: null });
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Filters & search
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<ProductCategory | 'All'>('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [designStatusFilter, setDesignStatusFilter] = useState<CustomDesignStatus | 'All'>('All');

  // Add Product State
  const [isSubmittingProduct, setIsSubmittingProduct] = useState(false);
  const [newProduct, setNewProduct] = useState<{
    name: string;
    price: string;
    category: ProductCategory;
    description: string;
    images: string[];
    weaverName: string;
    weaverCluster: string;
    loomHours: string;
  }>({
    name: '',
    price: '',
    category: 'Sarees',
    description: '',
    images: [],
    weaverName: '',
    weaverCluster: '',
    loomHours: '',
  });

  // Edit Product State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<{
    name: string;
    price: string;
    category: ProductCategory;
    description: string;
    images: string[];
    inStock: boolean;
    weaverName: string;
    weaverCluster: string;
    loomHours: string;
  }>({
    name: '',
    price: '',
    category: 'Sarees',
    description: '',
    images: [],
    inStock: true,
    weaverName: '',
    weaverCluster: '',
    loomHours: '',
  });

  // Home Layout State
  const [savingHeaders, setSavingHeaders] = useState(false);
  const [isSubmittingArrival, setIsSubmittingArrival] = useState(false);
  const [isSubmittingCurated, setIsSubmittingCurated] = useState(false);
  const [newArrivalInput, setNewArrivalInput] = useState({
    name: '',
    targetProductId: '',
    image: '',
  });
  const [newCuratedInput, setNewCuratedInput] = useState<{
    name: string;
    targetCategory: ProductCategory;
    image: string;
  }>({
    name: '',
    targetCategory: 'Sarees',
    image: '',
  });

  // Delete confirm guard & modal preview
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewSketchUrl, setPreviewSketchUrl] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const [catalogRes, layoutRes, liveOrders, liveDesigns, liveReviews, relayStatus] =
        await Promise.all([
          fetchCatalog(),
          fetchHomeLayout(),
          fetchAllOrders(),
          fetchAllCustomDesigns(),
          fetchAllReviews(),
          fetchEmailRelayStatus(),
        ]);
      setProducts(catalogRes.products);
      setUsingFallbackCatalog(catalogRes.fromFallback);
      setHomeLayout(layoutRes.layout);
      setOrders(liveOrders);
      setDesigns(liveDesigns);
      setReviews(liveReviews);
      setEmailRelay(relayStatus);
    } catch (err) {
      console.error('Failed loading dashboard data:', err);
      showToast('Error loading Firestore records', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadDashboardData();
    }
  }, [authReady, isAdmin, loadDashboardData]);

  // Keyboard Escape closes modal & mobile sidebar drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewSketchUrl(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = productCategoryFilter === 'All' || p.category === productCategoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      );
    });
  }, [products, productSearch, productCategoryFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus = orderStatusFilter === 'All' || o.status === orderStatusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.customerAddress.toLowerCase().includes(q) ||
        (o.shippingDetails?.pincode || '').includes(q) ||
        (o.shippingDetails?.city || '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredDesigns = useMemo(() => {
    return designs.filter(
      (d) => designStatusFilter === 'All' || d.status === designStatusFilter,
    );
  }, [designs, designStatusFilter]);

  const handleGoogleLogin = async () => {
    try {
      await signInWithGoogle();
    } catch {
      showToast('Google Sign-In cancelled or failed', 'error');
    }
  };

  const handleSeedCatalog = async () => {
    if (seeding) return;
    setSeeding(true);
    try {
      const count = await seedInitialCatalogAndLayout();
      if (count > 0) {
        showToast(`Synced ${count} heritage products to Firestore`, 'success');
      } else {
        showToast('Catalog already contains live Firestore products', 'info');
      }
      await loadDashboardData();
    } catch {
      showToast('Failed to sync catalog', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleNewProductImages = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 5);
    if (files.length === 0) return;
    try {
      const compressed = await Promise.all(
        files.map((file) => compressImageToDataUrl(file, 850, 160_000)),
      );
      setNewProduct((prev) => ({
        ...prev,
        images: [...prev.images, ...compressed].slice(0, 5),
      }));
      showToast(`${compressed.length} photo(s) prepared`, 'info');
    } catch {
      showToast('Unable to compress one or more images', 'error');
    }
  };

  const handleAddProductSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanPrice = Number(newProduct.price);
    if (!newProduct.name.trim() || Number.isNaN(cleanPrice) || cleanPrice <= 0) {
      showToast('Enter a valid product name and positive price', 'error');
      return;
    }

    setIsSubmittingProduct(true);
    const parsedHours = Number(newProduct.loomHours);
    try {
      await createProduct({
        name: newProduct.name,
        price: cleanPrice,
        category: newProduct.category,
        description: newProduct.description,
        images: newProduct.images,
        weaverName: newProduct.weaverName || undefined,
        weaverCluster: newProduct.weaverCluster || undefined,
        loomHours: parsedHours >= 1 ? parsedHours : undefined,
      });
      setNewProduct({
        name: '',
        price: '',
        category: 'Sarees',
        description: '',
        images: [],
        weaverName: '',
        weaverCluster: '',
        loomHours: '',
      });
      setShowAddFormMobile(false);
      showToast('Product published to Firestore', 'success');
      await loadDashboardData();
    } catch {
      showToast('Failed to publish product', 'error');
    } finally {
      setIsSubmittingProduct(false);
    }
  };

  const startEditingClick = (product: Product) => {
    setEditingId(product.id);
    setEditFormData({
      name: product.name,
      price: String(product.price),
      category: product.category,
      description: product.description || '',
      images: [...product.images],
      inStock: product.inStock,
      weaverName: product.weaverName || '',
      weaverCluster: product.weaverCluster || '',
      loomHours: product.loomHours ? String(product.loomHours) : '',
    });
  };

  const handleEditImagesUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const remaining = Math.max(0, 5 - editFormData.images.length);
    if (remaining === 0) {
      showToast('Maximum 5 images allowed per product', 'info');
      return;
    }
    try {
      const compressed = await Promise.all(
        files.slice(0, remaining).map((file) => compressImageToDataUrl(file, 850, 160_000)),
      );
      setEditFormData((prev) => ({
        ...prev,
        images: [...prev.images, ...compressed].slice(0, 5),
      }));
    } catch {
      showToast('Could not compress selected image(s)', 'error');
    }
  };

  const handleRemoveEditImage = (idx: number) => {
    setEditFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  };

  const handlePromoteEditImage = (idx: number) => {
    if (idx === 0) return;
    setEditFormData((prev) => {
      const next = [...prev.images];
      const [picked] = next.splice(idx, 1);
      next.unshift(picked);
      return { ...prev, images: next };
    });
  };

  const handleSaveEditSubmit = async (productId: string) => {
    const cleanPrice = Number(editFormData.price);
    if (!editFormData.name.trim() || Number.isNaN(cleanPrice) || cleanPrice <= 0) {
      showToast('Enter a valid title and price', 'error');
      return;
    }
    const parsedHours = Number(editFormData.loomHours);
    try {
      await updateProduct(productId, {
        name: editFormData.name,
        price: cleanPrice,
        category: editFormData.category,
        description: editFormData.description,
        images: editFormData.images,
        inStock: editFormData.inStock,
        weaverName: editFormData.weaverName || undefined,
        weaverCluster: editFormData.weaverCluster || undefined,
        loomHours: parsedHours >= 1 ? parsedHours : undefined,
      });
      setEditingId(null);
      showToast('Product updated', 'success');
      await loadDashboardData();
    } catch {
      showToast('Failed to update product', 'error');
    }
  };

  const handleToggleStock = async (product: Product) => {
    try {
      await toggleProductStock(product.id, !product.inStock);
      showToast(
        `"${product.name}" marked ${!product.inStock ? 'In Stock' : 'Sold Out'}`,
        'info',
      );
      await loadDashboardData();
    } catch {
      showToast('Failed to update stock status', 'error');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (confirmDeleteId !== productId) {
      setConfirmDeleteId(productId);
      return;
    }
    try {
      await deleteProduct(productId);
      setConfirmDeleteId(null);
      showToast('Product removed from catalog', 'info');
      await loadDashboardData();
    } catch {
      showToast('Failed to delete product', 'error');
    }
  };

  const handleSaveLayoutHeaders = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingHeaders(true);
    try {
      await saveHomeLayout(homeLayout);
      showToast('Home section headings saved', 'success');
      await loadDashboardData();
    } catch {
      showToast('Failed to save home headings', 'error');
    } finally {
      setSavingHeaders(false);
    }
  };

  const handleSlotImageUpload = async (file: File, onDone: (dataUrl: string) => void) => {
    try {
      const compressed = await compressImageToDataUrl(file, 900, 160_000);
      onDone(compressed);
    } catch {
      showToast('Unable to compress cover image', 'error');
    }
  };

  const handleAddArrivalSlot = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newArrivalInput.name.trim() || isSubmittingArrival) return;
    setIsSubmittingArrival(true);
    try {
      const nextLayout: HomeLayout = {
        ...homeLayout,
        newArrivalSlots: [
          ...homeLayout.newArrivalSlots,
          {
            id: Date.now(),
            name: newArrivalInput.name.trim(),
            targetProductId: newArrivalInput.targetProductId,
            image: newArrivalInput.image,
          },
        ],
      };
      await saveHomeLayout(nextLayout);
      setNewArrivalInput({ name: '', targetProductId: '', image: '' });
      showToast('Added card to New Arrivals', 'success');
      await loadDashboardData();
    } catch {
      showToast('Failed to update New Arrivals', 'error');
    } finally {
      setIsSubmittingArrival(false);
    }
  };

  const handleRemoveArrivalSlot = async (slotId: number) => {
    try {
      const nextLayout: HomeLayout = {
        ...homeLayout,
        newArrivalSlots: homeLayout.newArrivalSlots.filter((s) => s.id !== slotId),
      };
      await saveHomeLayout(nextLayout);
      showToast('Removed New Arrival card', 'info');
      await loadDashboardData();
    } catch {
      showToast('Failed to remove card', 'error');
    }
  };

  const handleAddCuratedSlot = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newCuratedInput.name.trim() || isSubmittingCurated) return;
    setIsSubmittingCurated(true);
    try {
      const nextLayout: HomeLayout = {
        ...homeLayout,
        curatedSlots: [
          ...homeLayout.curatedSlots,
          {
            id: Date.now(),
            name: newCuratedInput.name.trim(),
            targetCategory: newCuratedInput.targetCategory,
            image: newCuratedInput.image,
          },
        ],
      };
      await saveHomeLayout(nextLayout);
      setNewCuratedInput({ name: '', targetCategory: 'Sarees', image: '' });
      showToast('Added Curated Collection card', 'success');
      await loadDashboardData();
    } catch {
      showToast('Failed to update Curated Collections', 'error');
    } finally {
      setIsSubmittingCurated(false);
    }
  };

  const handleRemoveCuratedSlot = async (slotId: number) => {
    try {
      const nextLayout: HomeLayout = {
        ...homeLayout,
        curatedSlots: homeLayout.curatedSlots.filter((s) => s.id !== slotId),
      };
      await saveHomeLayout(nextLayout);
      showToast('Removed Curated Collection card', 'info');
      await loadDashboardData();
    } catch {
      showToast('Failed to remove card', 'error');
    }
  };

  const handleOrderStatusChange = async (orderCode: string, status: OrderStatus) => {
    try {
      await updateOrderStatus(orderCode, status);
      showToast(`Order #${orderCode} updated to ${status}`, 'success');
      await loadDashboardData();
    } catch {
      showToast('Failed to update order status', 'error');
    }
  };

  const handleDeleteOrder = async (orderCode: string) => {
    if (confirmDeleteId !== orderCode) {
      setConfirmDeleteId(orderCode);
      return;
    }
    try {
      await deleteOrderRecord(orderCode);
      setConfirmDeleteId(null);
      showToast(`Order #${orderCode} deleted`, 'info');
      await loadDashboardData();
    } catch {
      showToast('Failed to delete order', 'error');
    }
  };

  const handleCopyAddress = async (order: Order) => {
    const text = `${order.customerName}\n${order.customerPhone}\n${order.customerAddress}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copied shipping details for #${order.orderCode}`, 'success');
    } catch {
      showToast('Could not copy automatically', 'info');
    }
  };

  const handleDesignStatusChange = async (requestCode: string, status: CustomDesignStatus) => {
    try {
      await updateCustomDesignStatus(requestCode, status);
      showToast(`Proposal #${requestCode} marked ${status}`, 'success');
      await loadDashboardData();
    } catch {
      showToast('Failed to update proposal status', 'error');
    }
  };

  const handleDeleteDesign = async (requestCode: string) => {
    if (confirmDeleteId !== requestCode) {
      setConfirmDeleteId(requestCode);
      return;
    }
    try {
      await deleteCustomDesign(requestCode);
      setConfirmDeleteId(null);
      showToast(`Proposal #${requestCode} deleted`, 'info');
      await loadDashboardData();
    } catch {
      showToast('Failed to delete proposal', 'error');
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (confirmDeleteId !== reviewId) {
      setConfirmDeleteId(reviewId);
      return;
    }
    try {
      await deleteProductReview(reviewId);
      setConfirmDeleteId(null);
      showToast('Review removed', 'info');
      await loadDashboardData();
    } catch {
      showToast('Failed to remove review', 'error');
    }
  };

  if (!authReady || checkingAdmin) {
    return (
      <div className="min-h-screen bg-tassar-cream flex items-center justify-center px-4">
        <p className="text-xs font-mono uppercase tracking-widest text-tassar-earth" role="status">
          Verifying administrator session...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-tassar-cream flex flex-col justify-center items-center px-4">
        <div className="bg-white border border-tassar-raw/60 p-7 sm:p-9 max-w-md w-full text-left space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-tassar-earth text-tassar-cream rounded-full flex items-center justify-center text-xl mx-auto">
              <FiLock aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-bold text-neutral-900 pt-1">
              Admin Suite Sign In
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Sign in with your verified Google administrator account to manage catalog products, orders, home banners, and bespoke weave requests.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full min-h-[48px] bg-tassar-earth text-tassar-cream py-3.5 text-xs font-bold tracking-widest uppercase hover:bg-tassar-madderRed transition-colors focus-visible:ring-2 focus-visible:ring-tassar-earth focus-visible:outline-none"
          >
            Sign In With Google
          </button>

          <div className="border-t border-tassar-raw/30 pt-4 text-center">
            <Link
              to="/shop"
              className="text-xs font-bold tracking-wider uppercase text-neutral-700 hover:text-neutral-900 inline-flex items-center gap-2 min-h-[40px]"
            >
              <FiArrowLeft aria-hidden="true" /> Return to Storefront
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-tassar-cream flex flex-col justify-center items-center px-4">
        <div className="bg-white border border-tassar-raw/60 p-7 sm:p-8 max-w-md w-full text-left space-y-5">
          <h1 className="font-display text-2xl font-bold text-tassar-madderRed">
            Access Restricted
          </h1>
          <p className="text-sm text-neutral-700 leading-relaxed">
            Signed in as <strong className="font-mono break-all">{user.email}</strong>, which is not listed as a cluster administrator.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={logout}
              className="min-h-[44px] px-5 py-2.5 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-wider hover:bg-tassar-madderRed transition-colors"
            >
              Sign Out
            </button>
            <Link
              to="/"
              className="min-h-[44px] px-5 py-2.5 border border-tassar-raw text-tassar-earth text-xs font-bold uppercase tracking-wider hover:border-tassar-earth transition-colors inline-flex items-center"
            >
              Return Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const totalRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const openOrdersCount = orders.filter((o) => o.status !== 'Delivered').length;
  const openDesignsCount = designs.filter((d) => d.status !== 'Completed').length;
  const activeMeta = TAB_META.find((t) => t.id === activeTab) || TAB_META[0];

  const getTabCount = (id: AdminTab): number | null => {
    switch (id) {
      case 'manage':
        return products.length;
      case 'orders':
        return orders.length;
      case 'designs':
        return designs.length;
      case 'reviews':
        return reviews.length;
      default:
        return null;
    }
  };

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setConfirmDeleteId(null);
  };

  const inputClass =
    'w-full min-h-[44px] bg-tassar-cream/30 border border-tassar-raw/70 px-3 py-2 text-sm text-neutral-900 outline-none focus:bg-white focus:border-tassar-earth focus-visible:ring-2 focus-visible:ring-tassar-earth/20';

  return (
    <div className="min-h-screen bg-tassar-cream text-tassar-earth flex flex-col lg:flex-row">
      {/* Skip Link for Keyboard Accessibility */}
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-tassar-earth focus:text-white focus:px-4 focus:py-2 focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>

      {/* DESKTOP SIDEBAR */}
      <aside
        aria-label="Admin navigation sidebar"
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-tassar-raw/50 lg:sticky lg:top-0 lg:h-screen"
      >
        <div className="p-5 border-b border-tassar-raw/35">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-[0.12em] text-tassar-earth block whitespace-nowrap"
          >
            TASSAR<span className="text-tassar-deepGold font-light">WEAVERS</span>
          </Link>
          <span className="text-[11px] font-mono text-neutral-500 block mt-1 truncate">
            Admin Console
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" role="tablist" aria-orientation="vertical">
          {TAB_META.map((tab) => {
            const count = getTabCount(tab.id);
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectTab(tab.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center justify-between gap-2 transition-colors focus-visible:ring-2 focus-visible:ring-tassar-earth focus-visible:outline-none ${
                  active
                    ? 'bg-tassar-earth text-tassar-cream'
                    : 'text-neutral-800 hover:bg-tassar-cream/70'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  {getTabIcon(tab.id)}
                  <span>{tab.label}</span>
                </span>
                {count !== null && (
                  <span
                    className={`font-mono tabular-nums text-[11px] ${
                      active ? 'text-tassar-raw' : 'text-neutral-500'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-tassar-raw/35 space-y-2.5">
          <p className="text-[11px] font-mono text-neutral-500 truncate" title={user.email || ''}>
            {user.email}
          </p>
          <Link
            to="/"
            className="w-full min-h-[40px] px-3 py-2 border border-tassar-raw/60 text-neutral-900 text-xs font-bold uppercase tracking-wider hover:border-tassar-earth transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <FiArrowLeft aria-hidden="true" /> Live Storefront
          </Link>
          <button
            type="button"
            onClick={logout}
            className="w-full min-h-[40px] px-3 py-2 bg-tassar-madderRed text-white text-xs font-bold uppercase tracking-wider hover:bg-tassar-earth transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <FiLogOut aria-hidden="true" /> Sign Out
          </button>
        </div>
      </aside>

      {/* MOBILE STICKY HEADER (compact, <= 56px) */}
      <header className="lg:hidden sticky top-0 z-40 h-14 bg-white border-b border-tassar-raw/50 px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open admin menu"
            aria-expanded={mobileMenuOpen}
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center text-tassar-earth"
          >
            <FiMenu className="text-xl" aria-hidden="true" />
          </button>
          <span className="font-display text-base font-bold text-neutral-900 truncate">
            {activeMeta.heading}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => void loadDashboardData()}
            aria-label="Refresh dashboard data"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-tassar-earth"
          >
            <FiRefreshCw className={`text-base ${loadingData ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
          <Link
            to="/"
            aria-label="View live storefront"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-tassar-earth"
          >
            <FiArrowLeft className="text-base" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* MOBILE SLIDE-OUT MENU DRAWER */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Admin mobile menu"
            className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col justify-between border-r border-tassar-raw/50 z-10"
          >
            <div>
              <div className="h-14 px-4 border-b border-tassar-raw/35 flex items-center justify-between">
                <span className="font-display text-base font-bold tracking-wider text-tassar-earth">
                  Admin Console
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close admin menu"
                  className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-neutral-700"
                >
                  <FiX className="text-lg" aria-hidden="true" />
                </button>
              </div>
              <nav className="p-3 space-y-1">
                {TAB_META.map((tab) => {
                  const count = getTabCount(tab.id);
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => selectTab(tab.id)}
                      className={`w-full min-h-[48px] px-3.5 text-xs font-bold uppercase tracking-wider flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-tassar-earth text-tassar-cream'
                          : 'text-neutral-800 hover:bg-tassar-cream/60'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        {getTabIcon(tab.id)}
                        <span>{tab.label}</span>
                      </span>
                      {count !== null && (
                        <span className="font-mono tabular-nums text-[11px] opacity-80">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="p-4 border-t border-tassar-raw/35 space-y-2.5">
              <p className="text-[11px] font-mono text-neutral-500 truncate">{user.email}</p>
              <Link
                to="/"
                className="w-full min-h-[44px] border border-tassar-raw text-neutral-900 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <FiArrowLeft aria-hidden="true" /> View Live Site
              </Link>
              <button
                type="button"
                onClick={logout}
                className="w-full min-h-[44px] bg-tassar-madderRed text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <FiLogOut aria-hidden="true" /> Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* MAIN CONTENT VIEWPORT */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* DESKTOP CONTEXTUAL HEADER */}
        <header className="hidden lg:flex items-center justify-between gap-6 px-8 py-5 bg-white border-b border-tassar-raw/45">
          <div className="text-left min-w-0">
            <h1 className="font-display text-2xl font-bold text-neutral-900 truncate">
              {activeMeta.heading}
            </h1>
            <p className="text-xs text-neutral-600 mt-0.5">{activeMeta.subtitle}</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void loadDashboardData()}
              disabled={loadingData}
              className="min-h-[40px] px-4 border border-tassar-raw bg-tassar-cream/40 text-neutral-900 text-xs font-bold uppercase tracking-wider hover:border-tassar-earth transition-colors inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
            >
              <FiRefreshCw className={loadingData ? 'animate-spin' : ''} aria-hidden="true" />
              <span>{loadingData ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
        </header>

        {/* MOBILE QUICK TAB STRIP (Scrollable, zero wrap, >= 44px touch targets) */}
        <div
          role="tablist"
          aria-label="Admin sections"
          className="lg:hidden flex overflow-x-auto no-scrollbar bg-white border-b border-tassar-raw/40 px-2 py-1.5 gap-1"
        >
          {TAB_META.map((tab) => {
            const active = activeTab === tab.id;
            const count = getTabCount(tab.id);
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectTab(tab.id)}
                className={`min-h-[44px] px-3.5 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-tassar-earth text-tassar-cream'
                    : 'text-neutral-700 hover:bg-tassar-cream/50'
                }`}
              >
                {getTabIcon(tab.id)}
                <span>{tab.shortLabel}</span>
                {count !== null && (
                  <span className="font-mono tabular-nums opacity-75">({count})</span>
                )}
              </button>
            );
          })}
        </div>

        <main
          id="admin-main-content"
          aria-live="polite"
          className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto pb-20 space-y-6 text-left"
        >
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {usingFallbackCatalog && (
                <div className="bg-white border border-tassar-deepGold p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-neutral-900">
                      Sync Complete Weaver Catalog to Firestore
                    </h2>
                    <p className="text-xs text-neutral-600 mt-1">
                      All 34 handloom sarees and 5 cropped cloth weaves are live on the storefront. Sync missing entries into Firestore in one click to edit prices and inventory.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSeedCatalog}
                    disabled={seeding}
                    className="min-h-[44px] px-5 py-2.5 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors flex items-center justify-center gap-2 shrink-0 disabled:bg-neutral-400 whitespace-nowrap"
                  >
                    <FiDatabase aria-hidden="true" />
                    <span>{seeding ? 'Syncing...' : 'Sync Catalog'}</span>
                  </button>
                </div>
              )}

              {/* Order Email Notification Status Card */}
              <div className="bg-white border border-tassar-raw/55 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-tassar-cream border border-tassar-raw/50 flex items-center justify-center text-tassar-earth shrink-0">
                    <FiMail aria-hidden="true" className="text-lg" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-neutral-900">
                        Automated Order Email Alerts
                      </h2>
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider ${
                          emailRelay.configured ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        · {emailRelay.configured ? 'Active' : 'Setup Pending'}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 mt-0.5 leading-relaxed">
                      {emailRelay.configured
                        ? `Orders automatically email ${emailRelay.recipientHint || 'admin'} from store sender ${emailRelay.senderHint || 'configured SMTP'} (never from customer email).`
                        : `Orders save to Firestore immediately. To auto-email ${emailRelay.recipientHint || 'admin'} from your own store sender, add SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and SMTP_FROM in Settings → Secrets.`}
                    </p>
                  </div>
                </div>
              </div>

              {/* KPI GRID */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                <div className="bg-tassar-earth text-tassar-cream p-4 sm:p-5 border border-tassar-earth">
                  <span className="text-[11px] font-mono tracking-wider uppercase text-tassar-raw">
                    Catalog Pieces
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-white mt-2 font-mono tabular-nums flex items-center gap-2">
                    <FiBox aria-hidden="true" className="text-xl" /> {products.length}
                  </p>
                  <span className="text-[11px] text-tassar-raw/90 mt-1 block">
                    {products.filter((p) => p.inStock).length} in stock
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => selectTab('orders')}
                  className="bg-white border border-tassar-raw/55 p-4 sm:p-5 text-left hover:border-tassar-earth transition-colors"
                >
                  <span className="text-[11px] font-mono tracking-wider uppercase text-neutral-500">
                    Open Orders
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-tassar-madderRed mt-2 font-mono tabular-nums">
                    {openOrdersCount}
                  </p>
                  <span className="text-[11px] text-neutral-600 mt-1 block">
                    {orders.length} total recorded
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => selectTab('designs')}
                  className="bg-white border border-tassar-raw/55 p-4 sm:p-5 text-left hover:border-tassar-earth transition-colors"
                >
                  <span className="text-[11px] font-mono tracking-wider uppercase text-neutral-500">
                    Custom Queue
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-neutral-900 mt-2 font-mono tabular-nums">
                    {openDesignsCount}
                  </p>
                  <span className="text-[11px] text-neutral-600 mt-1 block">
                    {designs.length} commissions
                  </span>
                </button>

                <div className="bg-white border border-tassar-raw/55 p-4 sm:p-5">
                  <span className="text-[11px] font-mono tracking-wider uppercase text-neutral-500">
                    Order Volume
                  </span>
                  <p className="text-xl sm:text-2xl font-bold text-neutral-900 mt-2 font-mono tabular-nums truncate">
                    ₹{totalRevenue.toLocaleString('en-IN')}
                  </p>
                  <span className="text-[11px] text-neutral-600 mt-1 block">
                    Across saved orders
                  </span>
                </div>
              </div>

              {/* Recent Orders Snapshot */}
              <div className="bg-white border border-tassar-raw/55 p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-tassar-raw/30 pb-2.5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
                    Recent Orders
                  </h2>
                  <button
                    type="button"
                    onClick={() => selectTab('orders')}
                    className="text-xs font-bold uppercase tracking-wider text-tassar-madderRed hover:underline"
                  >
                    Manage All ({orders.length})
                  </button>
                </div>

                {orders.length === 0 ? (
                  <p className="text-xs text-neutral-500 py-3">
                    No customer orders recorded yet. New orders will appear here and trigger admin email alerts.
                  </p>
                ) : (
                  <div className="divide-y divide-tassar-raw/25">
                    {orders.slice(0, 5).map((order) => (
                      <div
                        key={order.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-neutral-900">
                            #{order.orderCode}
                          </span>
                          <span className="text-neutral-400 mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-semibold text-neutral-900">
                            {order.customerName}
                          </span>
                          <span className="text-neutral-400 mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-tassar-madderRed font-bold uppercase">
                            {order.status}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums font-bold text-neutral-900 shrink-0">
                          ₹{order.totalAmount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Inventory Breakdown */}
              <div className="bg-white border border-tassar-raw/55 p-4 sm:p-6">
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-900 mb-4">
                  Inventory Breakdown by Category
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  {PRODUCT_CATEGORIES.map((category) => {
                    const catItems = products.filter((p) => p.category === category);
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => {
                          setProductCategoryFilter(category);
                          selectTab('manage');
                        }}
                        className="border border-tassar-raw/45 bg-tassar-cream/35 p-4 text-left hover:border-tassar-earth transition-colors"
                      >
                        <span className="text-xs font-semibold text-neutral-700 block">
                          {category}
                        </span>
                        <span className="font-mono tabular-nums text-2xl font-bold text-neutral-900 mt-1 block">
                          {catItems.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* MANAGE SHOP TAB */}
          {activeTab === 'manage' && (
            <div className="space-y-5">
              {/* Mobile Toggle to Add Product */}
              <div className="lg:hidden">
                <button
                  type="button"
                  onClick={() => setShowAddFormMobile((prev) => !prev)}
                  className="w-full min-h-[48px] px-4 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2"
                >
                  {showAddFormMobile ? <FiX aria-hidden="true" /> : <FiPlusCircle aria-hidden="true" />}
                  <span>{showAddFormMobile ? 'Hide Add Product Form' : 'Publish New Product'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleAddProductSubmit}
                  className={`lg:col-span-4 bg-white border border-tassar-raw/55 p-5 space-y-4 ${
                    showAddFormMobile ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <div className="flex items-center gap-2 text-neutral-900 font-bold pb-2 border-b border-tassar-raw/30">
                    <FiPlusCircle className="text-tassar-deepGold" aria-hidden="true" />
                    <h2 className="font-display text-base uppercase tracking-wider">
                      Publish Product
                    </h2>
                  </div>

                  <div>
                    <label
                      htmlFor={`${formId}-title`}
                      className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800 mb-1"
                    >
                      Product Title *
                    </label>
                    <input
                      id={`${formId}-title`}
                      type="text"
                      value={newProduct.name}
                      onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                      placeholder="e.g., Madder Border Tassar Saree"
                      className={inputClass}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor={`${formId}-price`}
                        className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800 mb-1"
                      >
                        Price (₹) *
                      </label>
                      <input
                        id={`${formId}-price`}
                        type="number"
                        min={1}
                        value={newProduct.price}
                        onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                        className={`${inputClass} font-mono tabular-nums`}
                        required
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${formId}-cat`}
                        className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800 mb-1"
                      >
                        Category
                      </label>
                      <select
                        id={`${formId}-cat`}
                        value={newProduct.category}
                        onChange={(e) =>
                          setNewProduct({
                            ...newProduct,
                            category: e.target.value as ProductCategory,
                          })
                        }
                        className={`${inputClass} text-xs font-bold cursor-pointer`}
                      >
                        {PRODUCT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`${formId}-desc`}
                      className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800 mb-1"
                    >
                      Fabric Specifications *
                    </label>
                    <textarea
                      id={`${formId}-desc`}
                      rows={3}
                      value={newProduct.description}
                      onChange={(e) =>
                        setNewProduct({ ...newProduct, description: e.target.value })
                      }
                      className={`${inputClass} resize-none`}
                      placeholder="Describe weave count, natural dyes, length..."
                      required
                    />
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-tassar-raw/25">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-tassar-madderRed">
                      Weaver Attribution (Optional)
                    </span>
                    <input
                      type="text"
                      aria-label="Master weaver name"
                      value={newProduct.weaverName}
                      onChange={(e) =>
                        setNewProduct({ ...newProduct, weaverName: e.target.value })
                      }
                      placeholder="Master Weaver Name"
                      className={inputClass}
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        aria-label="Artisan village cluster"
                        value={newProduct.weaverCluster}
                        onChange={(e) =>
                          setNewProduct({ ...newProduct, weaverCluster: e.target.value })
                        }
                        placeholder="Cluster"
                        className={`col-span-2 ${inputClass}`}
                      />
                      <input
                        type="number"
                        min={1}
                        max={500}
                        aria-label="Loom hours"
                        value={newProduct.loomHours}
                        onChange={(e) =>
                          setNewProduct({ ...newProduct, loomHours: e.target.value })
                        }
                        placeholder="Hours"
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800 mb-1">
                      Product Photos (Up to 5)
                    </span>
                    <label className="w-full bg-tassar-cream/25 border border-dashed border-tassar-raw/70 p-4 text-center flex flex-col items-center gap-1 cursor-pointer hover:bg-white transition-colors">
                      <FiUploadCloud className="text-lg text-tassar-deepGold" aria-hidden="true" />
                      <span className="text-xs font-medium text-neutral-900">
                        {newProduct.images.length > 0
                          ? `${newProduct.images.length}/5 Photos Ready`
                          : 'Choose up to 5 photos'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleNewProductImages}
                        className="sr-only"
                      />
                    </label>

                    {newProduct.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {newProduct.images.map((img, idx) => (
                          <div key={idx} className="relative w-14 h-14 border border-tassar-raw/50">
                            <img src={img} alt="" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() =>
                                setNewProduct((prev) => ({
                                  ...prev,
                                  images: prev.images.filter((_, i) => i !== idx),
                                }))
                              }
                              aria-label={`Remove uploaded photo ${idx + 1}`}
                              className="absolute -top-1.5 -right-1.5 bg-tassar-madderRed text-white rounded-full p-1 text-[10px]"
                            >
                              <FiX aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingProduct}
                    className="w-full min-h-[48px] bg-tassar-earth text-tassar-cream py-3 text-xs font-bold tracking-widest uppercase hover:bg-tassar-madderRed transition-colors disabled:bg-neutral-400"
                  >
                    {isSubmittingProduct ? 'Publishing...' : 'Publish Live'}
                  </button>
                </form>

                {/* PRODUCT LIST & SEARCH */}
                <div className="lg:col-span-8 bg-white border border-tassar-raw/55 p-4 sm:p-5 space-y-4">
                  <div className="space-y-3">
                    <div className="relative">
                      <FiSearch
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 text-sm"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Search products by title, category, or weave details..."
                        aria-label="Search inventory products"
                        className="w-full min-h-[44px] pl-10 pr-4 bg-tassar-cream/30 border border-tassar-raw/65 text-sm text-neutral-900 outline-none focus:bg-white focus:border-tassar-earth"
                      />
                    </div>
                    <div className="flex overflow-x-auto no-scrollbar gap-1.5 pb-1">
                      {(['All', ...PRODUCT_CATEGORIES] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setProductCategoryFilter(cat)}
                          className={`min-h-[38px] px-3 text-[11px] font-bold uppercase tracking-wider shrink-0 border transition-colors whitespace-nowrap ${
                            productCategoryFilter === cat
                              ? 'bg-tassar-earth text-tassar-cream border-tassar-earth'
                              : 'bg-white text-neutral-700 border-tassar-raw/60 hover:border-tassar-earth'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {loadingData ? (
                    <p className="text-xs font-mono text-neutral-500 p-6">
                      Refreshing inventory...
                    </p>
                  ) : filteredProducts.length === 0 ? (
                    <div className="p-8 text-center text-sm text-neutral-600 border border-tassar-raw/30">
                      No products match your search or category filter.
                    </div>
                  ) : (
                    <>
                      {/* MOBILE CARD LIST */}
                      <div className="md:hidden space-y-3">
                        {filteredProducts.map((product) => {
                          const isEditing = editingId === product.id;
                          return (
                            <div
                              key={`mobile-${product.id}`}
                              className="border border-tassar-raw/50 bg-tassar-cream/20 p-3.5 space-y-3"
                            >
                              {isEditing ? (
                                <div className="space-y-2.5">
                                  <input
                                    type="text"
                                    aria-label="Edit product title"
                                    value={editFormData.name}
                                    onChange={(e) =>
                                      setEditFormData({ ...editFormData, name: e.target.value })
                                    }
                                    className="bg-white border border-tassar-earth p-2.5 font-bold text-neutral-900 text-sm w-full outline-none min-h-[44px]"
                                  />
                                  <div className="grid grid-cols-2 gap-2">
                                    <input
                                      type="number"
                                      min={1}
                                      aria-label="Edit product price"
                                      value={editFormData.price}
                                      onChange={(e) =>
                                        setEditFormData({ ...editFormData, price: e.target.value })
                                      }
                                      className="bg-white border border-tassar-earth p-2.5 font-mono font-bold text-neutral-900 text-sm outline-none min-h-[44px]"
                                    />
                                    <select
                                      aria-label="Edit product category"
                                      value={editFormData.category}
                                      onChange={(e) =>
                                        setEditFormData({
                                          ...editFormData,
                                          category: e.target.value as ProductCategory,
                                        })
                                      }
                                      className="bg-white border border-tassar-earth p-2.5 text-xs font-bold text-neutral-900 outline-none min-h-[44px]"
                                    >
                                      {PRODUCT_CATEGORIES.map((c) => (
                                        <option key={c} value={c}>
                                          {c}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <textarea
                                    aria-label="Edit product description"
                                    value={editFormData.description}
                                    onChange={(e) =>
                                      setEditFormData({
                                        ...editFormData,
                                        description: e.target.value,
                                      })
                                    }
                                    className="bg-white border border-tassar-earth p-2.5 text-neutral-900 text-xs w-full outline-none resize-none"
                                    rows={3}
                                  />
                                  <div className="flex flex-wrap gap-2">
                                    {editFormData.images.map((imgUrl, idx) => (
                                      <div
                                        key={`mob-img-${idx}-${imgUrl.slice(0, 14)}`}
                                        className="relative w-14 h-14 border border-tassar-raw/60 bg-white"
                                      >
                                        <img
                                          src={imgUrl}
                                          alt=""
                                          className="w-full h-full object-cover"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveEditImage(idx)}
                                          aria-label={`Remove image ${idx + 1}`}
                                          className="absolute -top-1.5 -right-1.5 bg-tassar-madderRed text-white rounded-full p-1 text-[10px]"
                                        >
                                          <FiX aria-hidden="true" />
                                        </button>
                                      </div>
                                    ))}
                                    {editFormData.images.length < 5 && (
                                      <label className="w-14 h-14 border border-dashed border-tassar-earth/60 flex items-center justify-center cursor-pointer bg-white text-tassar-earth">
                                        <FiUploadCloud aria-hidden="true" />
                                        <input
                                          type="file"
                                          accept="image/*"
                                          multiple
                                          onChange={handleEditImagesUpload}
                                          className="sr-only"
                                        />
                                      </label>
                                    )}
                                  </div>
                                  <div className="flex items-center justify-between gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditFormData({
                                          ...editFormData,
                                          inStock: !editFormData.inStock,
                                        })
                                      }
                                      className={`min-h-[44px] px-3 text-[11px] font-bold uppercase border ${
                                        editFormData.inStock
                                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                          : 'bg-rose-50 text-rose-800 border-rose-300'
                                      }`}
                                    >
                                      {editFormData.inStock ? 'In Stock' : 'Sold Out'}
                                    </button>
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleSaveEditSubmit(product.id)}
                                        className="min-h-[44px] px-4 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase"
                                      >
                                        Save
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingId(null)}
                                        className="min-h-[44px] px-3 border border-neutral-300 bg-white text-xs font-bold uppercase"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="flex items-center gap-3">
                                    <div className="w-14 h-14 bg-white border border-tassar-raw/40 shrink-0 flex items-center justify-center overflow-hidden">
                                      {product.images[0] ? (
                                        <img
                                          src={product.images[0]}
                                          alt={product.name}
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <FiImage className="text-neutral-400" aria-hidden="true" />
                                      )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <span className="font-bold text-neutral-900 text-sm block truncate">
                                        {product.name}
                                      </span>
                                      <div className="flex items-center gap-2 text-xs mt-0.5">
                                        <span className="text-neutral-600">{product.category}</span>
                                        <span className="text-neutral-300" aria-hidden="true">
                                          ·
                                        </span>
                                        <span className="font-mono tabular-nums font-bold text-neutral-900">
                                          ₹{Number(product.price).toLocaleString('en-IN')}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-tassar-raw/25">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleStock(product)}
                                      className={`min-h-[40px] px-3 text-[11px] font-bold uppercase border inline-flex items-center gap-1.5 ${
                                        product.inStock
                                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                          : 'bg-rose-50 text-rose-800 border-rose-300'
                                      }`}
                                    >
                                      {product.inStock ? (
                                        <>
                                          <FiCheckCircle aria-hidden="true" /> In Stock
                                        </>
                                      ) : (
                                        <>
                                          <FiXCircle aria-hidden="true" /> Sold Out
                                        </>
                                      )}
                                    </button>

                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => startEditingClick(product)}
                                        aria-label={`Edit ${product.name}`}
                                        className="min-w-[44px] min-h-[40px] flex items-center justify-center bg-white border border-tassar-raw/60 text-neutral-800"
                                      >
                                        <FiEdit2 aria-hidden="true" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteProduct(product.id)}
                                        aria-label={`Delete ${product.name}`}
                                        className={`min-w-[44px] min-h-[40px] px-2.5 flex items-center justify-center text-xs font-bold border ${
                                          confirmDeleteId === product.id
                                            ? 'bg-tassar-madderRed text-white border-tassar-madderRed'
                                            : 'bg-white border-tassar-raw/60 text-neutral-800'
                                        }`}
                                      >
                                        {confirmDeleteId === product.id ? (
                                          'Confirm?'
                                        ) : (
                                          <FiTrash2 aria-hidden="true" />
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* DESKTOP INVENTORY TABLE */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-tassar-raw/45 text-[11px] font-mono tracking-wider uppercase text-neutral-700 font-bold bg-tassar-cream/50">
                              <th scope="col" className="p-3">
                                Product
                              </th>
                              <th scope="col" className="p-3">
                                Category
                              </th>
                              <th scope="col" className="p-3 text-right">
                                Price
                              </th>
                              <th scope="col" className="p-3 text-center">
                                Stock
                              </th>
                              <th scope="col" className="p-3 text-right">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-tassar-raw/25 text-xs">
                            {filteredProducts.map((product) => {
                              const isEditing = editingId === product.id;
                              return (
                                <tr key={product.id} className="hover:bg-tassar-cream/20 align-top">
                                  <td className="p-3 space-y-2">
                                    {isEditing ? (
                                      <div className="space-y-2 max-w-sm">
                                        <input
                                          type="text"
                                          aria-label="Edit product title"
                                          value={editFormData.name}
                                          onChange={(e) =>
                                            setEditFormData({
                                              ...editFormData,
                                              name: e.target.value,
                                            })
                                          }
                                          className="bg-tassar-cream/40 border border-tassar-earth p-2 font-bold text-neutral-900 text-xs w-full outline-none"
                                        />
                                        <textarea
                                          aria-label="Edit product description"
                                          value={editFormData.description}
                                          onChange={(e) =>
                                            setEditFormData({
                                              ...editFormData,
                                              description: e.target.value,
                                            })
                                          }
                                          className="bg-tassar-cream/40 border border-tassar-earth p-2 text-neutral-900 text-xs w-full outline-none resize-none"
                                          rows={3}
                                        />
                                        <div className="flex flex-wrap gap-2 pt-1">
                                          {editFormData.images.map((imgUrl, idx) => (
                                            <div
                                              key={`${idx}-${imgUrl.slice(0, 18)}`}
                                              className="relative w-12 h-12 border border-tassar-raw/60 bg-tassar-cream"
                                            >
                                              <img
                                                src={imgUrl}
                                                alt=""
                                                className="w-full h-full object-cover"
                                              />
                                              <button
                                                type="button"
                                                onClick={() => handleRemoveEditImage(idx)}
                                                aria-label={`Remove image ${idx + 1}`}
                                                className="absolute -top-1.5 -right-1.5 bg-tassar-madderRed text-white rounded-full p-0.5 text-[10px]"
                                              >
                                                <FiX aria-hidden="true" />
                                              </button>
                                              {idx > 0 && (
                                                <button
                                                  type="button"
                                                  onClick={() => handlePromoteEditImage(idx)}
                                                  title="Make primary cover"
                                                  aria-label={`Make image ${idx + 1} primary cover`}
                                                  className="absolute bottom-0.5 left-0.5 bg-black/75 text-white p-0.5 text-[10px]"
                                                >
                                                  <FiArrowUp aria-hidden="true" />
                                                </button>
                                              )}
                                            </div>
                                          ))}
                                          {editFormData.images.length < 5 && (
                                            <label className="w-12 h-12 border border-dashed border-tassar-earth/60 flex items-center justify-center cursor-pointer hover:bg-tassar-cream/40 text-tassar-earth">
                                              <FiUploadCloud aria-hidden="true" />
                                              <input
                                                type="file"
                                                accept="image/*"
                                                multiple
                                                onChange={handleEditImagesUpload}
                                                className="sr-only"
                                              />
                                            </label>
                                          )}
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-3">
                                        <div className="w-11 h-11 bg-tassar-cream border border-tassar-raw/40 shrink-0 flex items-center justify-center overflow-hidden">
                                          {product.images[0] ? (
                                            <img
                                              src={product.images[0]}
                                              alt={product.name}
                                              className="w-full h-full object-cover"
                                            />
                                          ) : (
                                            <FiImage
                                              className="text-neutral-400"
                                              aria-hidden="true"
                                            />
                                          )}
                                        </div>
                                        <div className="min-w-0">
                                          <span className="font-bold text-neutral-900 block max-w-[210px] truncate">
                                            {product.name}
                                          </span>
                                          <span className="text-[11px] text-neutral-600 block max-w-[210px] truncate">
                                            {product.images.length} photo(s) · {product.description}
                                          </span>
                                        </div>
                                      </div>
                                    )}
                                  </td>

                                  <td className="p-3">
                                    {isEditing ? (
                                      <select
                                        aria-label="Edit category"
                                        value={editFormData.category}
                                        onChange={(e) =>
                                          setEditFormData({
                                            ...editFormData,
                                            category: e.target.value as ProductCategory,
                                          })
                                        }
                                        className="bg-tassar-cream/40 border border-tassar-earth p-1.5 text-xs font-bold text-neutral-900 outline-none"
                                      >
                                        {PRODUCT_CATEGORIES.map((c) => (
                                          <option key={c} value={c}>
                                            {c}
                                          </option>
                                        ))}
                                      </select>
                                    ) : (
                                      <span className="text-xs font-semibold text-tassar-earth whitespace-nowrap">
                                        {product.category}
                                      </span>
                                    )}
                                  </td>

                                  <td className="p-3 text-right font-mono tabular-nums whitespace-nowrap">
                                    {isEditing ? (
                                      <input
                                        type="number"
                                        min={1}
                                        aria-label="Edit price"
                                        value={editFormData.price}
                                        onChange={(e) =>
                                          setEditFormData({
                                            ...editFormData,
                                            price: e.target.value,
                                          })
                                        }
                                        className="bg-tassar-cream/40 border border-tassar-earth p-1.5 font-bold text-neutral-900 text-xs w-20 text-right outline-none"
                                      />
                                    ) : (
                                      <span className="font-bold text-neutral-900">
                                        ₹{Number(product.price).toLocaleString('en-IN')}
                                      </span>
                                    )}
                                  </td>

                                  <td className="p-3 text-center">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        isEditing
                                          ? setEditFormData({
                                              ...editFormData,
                                              inStock: !editFormData.inStock,
                                            })
                                          : handleToggleStock(product)
                                      }
                                      className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide inline-flex items-center gap-1 border whitespace-nowrap ${
                                        (isEditing ? editFormData.inStock : product.inStock)
                                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                          : 'bg-rose-50 text-rose-800 border-rose-300'
                                      }`}
                                    >
                                      {(isEditing ? editFormData.inStock : product.inStock) ? (
                                        <>
                                          <FiCheckCircle aria-hidden="true" /> In
                                        </>
                                      ) : (
                                        <>
                                          <FiXCircle aria-hidden="true" /> Out
                                        </>
                                      )}
                                    </button>
                                  </td>

                                  <td className="p-3 text-right">
                                    <div className="flex items-center justify-end gap-1.5">
                                      {isEditing ? (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => handleSaveEditSubmit(product.id)}
                                            aria-label={`Save edits for ${product.name}`}
                                            className="p-2 text-emerald-800 border border-emerald-300 hover:bg-emerald-50"
                                          >
                                            <FiCheck aria-hidden="true" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setEditingId(null)}
                                            aria-label="Cancel edits"
                                            className="p-2 text-neutral-700 border border-neutral-300 hover:bg-neutral-50"
                                          >
                                            <FiX aria-hidden="true" />
                                          </button>
                                        </>
                                      ) : (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => startEditingClick(product)}
                                            aria-label={`Edit ${product.name}`}
                                            className="p-2 text-neutral-800 hover:text-tassar-deepGold"
                                          >
                                            <FiEdit2 aria-hidden="true" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteProduct(product.id)}
                                            aria-label={`Delete ${product.name}`}
                                            className={`px-2 py-1.5 text-[11px] font-bold transition-colors ${
                                              confirmDeleteId === product.id
                                                ? 'bg-tassar-madderRed text-white'
                                                : 'text-neutral-800 hover:text-tassar-madderRed'
                                            }`}
                                          >
                                            {confirmDeleteId === product.id ? (
                                              'Confirm?'
                                            ) : (
                                              <FiTrash2 aria-hidden="true" />
                                            )}
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* HOME CUSTOMIZER TAB */}
          {activeTab === 'homeLayout' && (
            <div className="space-y-8">
              <form
                onSubmit={handleSaveLayoutHeaders}
                className="bg-white border border-tassar-raw/55 p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-tassar-raw/30 pb-3">
                  <h2 className="font-display text-lg font-bold text-neutral-900">
                    Home Section Titles &amp; Subtitles
                  </h2>
                  <button
                    type="submit"
                    disabled={savingHeaders}
                    className="min-h-[44px] px-5 py-2.5 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors disabled:bg-neutral-400"
                  >
                    {savingHeaders ? 'Saving...' : 'Save Headings'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor={`${formId}-cur-kicker`}
                        className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1"
                      >
                        Curated Collections Kicker
                      </label>
                      <input
                        id={`${formId}-cur-kicker`}
                        type="text"
                        value={homeLayout.curatedTitle}
                        onChange={(e) =>
                          setHomeLayout({ ...homeLayout, curatedTitle: e.target.value })
                        }
                        className={inputClass}
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`${formId}-cur-sub`}
                        className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1"
                      >
                        Curated Collections Headline
                      </label>
                      <input
                        id={`${formId}-cur-sub`}
                        type="text"
                        value={homeLayout.curatedSubtitle}
                        onChange={(e) =>
                          setHomeLayout({ ...homeLayout, curatedSubtitle: e.target.value })
                        }
                        className={inputClass}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor={`${formId}-new-kicker`}
                        className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1"
                      >
                        New Arrivals Kicker
                      </label>
                      <input
                        id={`${formId}-new-kicker`}
                        type="text"
                        value={homeLayout.newArrivalsTitle}
                        onChange={(e) =>
                          setHomeLayout({ ...homeLayout, newArrivalsTitle: e.target.value })
                        }
                        className={inputClass}
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`${formId}-new-sub`}
                        className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1"
                      >
                        New Arrivals Headline
                      </label>
                      <input
                        id={`${formId}-new-sub`}
                        type="text"
                        value={homeLayout.newArrivalsSubtitle}
                        onChange={(e) =>
                          setHomeLayout({ ...homeLayout, newArrivalsSubtitle: e.target.value })
                        }
                        className={inputClass}
                        required
                      />
                    </div>
                  </div>
                </div>
              </form>

              {/* NEW ARRIVALS SLOTS */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleAddArrivalSlot}
                  className="lg:col-span-4 bg-white border border-tassar-raw/55 p-5 space-y-4"
                >
                  <div className="flex items-center gap-2 border-b border-tassar-raw/30 pb-2 text-neutral-900 font-bold">
                    <FiPlusCircle className="text-tassar-madderRed" aria-hidden="true" />
                    <h3 className="font-display uppercase tracking-wider text-sm">
                      Add New Arrival Card
                    </h3>
                  </div>
                  <input
                    type="text"
                    aria-label="New arrival card title"
                    value={newArrivalInput.name}
                    onChange={(e) =>
                      setNewArrivalInput({ ...newArrivalInput, name: e.target.value })
                    }
                    placeholder="Card Title (e.g., Silk Amber Drape)"
                    className={inputClass}
                    required
                  />
                  <select
                    aria-label="Linked product for new arrival card"
                    value={newArrivalInput.targetProductId}
                    onChange={(e) =>
                      setNewArrivalInput({ ...newArrivalInput, targetProductId: e.target.value })
                    }
                    className={`${inputClass} cursor-pointer`}
                    required
                  >
                    <option value="">Select linked product</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <label className="w-full min-h-[48px] bg-tassar-cream/25 border border-dashed border-tassar-raw/70 p-3 flex items-center justify-center gap-2 text-xs font-medium text-neutral-900 cursor-pointer">
                    <FiUploadCloud className="text-tassar-deepGold" aria-hidden="true" />
                    <span>{newArrivalInput.image ? 'Cover Selected' : 'Upload Cover Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          void handleSlotImageUpload(file, (url) =>
                            setNewArrivalInput((prev) => ({ ...prev, image: url })),
                          );
                        }
                      }}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={isSubmittingArrival}
                    className="w-full min-h-[44px] bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors"
                  >
                    {isSubmittingArrival ? 'Saving...' : 'Add to New Arrivals'}
                  </button>
                </form>

                <div className="lg:col-span-8 bg-white border border-tassar-raw/55 p-5">
                  <h3 className="text-xs uppercase font-mono font-bold tracking-wider mb-4 border-b border-tassar-raw/30 pb-2 text-neutral-900 flex items-center gap-2">
                    <FiList aria-hidden="true" /> Active New Arrivals (
                    {homeLayout.newArrivalSlots.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {homeLayout.newArrivalSlots.map((slot) => (
                      <div
                        key={slot.id}
                        className="flex items-center gap-3 bg-tassar-cream/30 border border-tassar-raw/45 p-3 justify-between"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 bg-white border border-tassar-raw/40 overflow-hidden shrink-0 flex items-center justify-center">
                            {slot.image ? (
                              <img src={slot.image} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <FiImage className="text-neutral-300" aria-hidden="true" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-neutral-900 text-xs truncate">
                              {slot.name}
                            </h4>
                            <span className="text-[11px] font-mono block text-neutral-500 truncate">
                              {slot.targetProductId}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveArrivalSlot(slot.id)}
                          aria-label={`Remove ${slot.name} from New Arrivals`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-700 hover:text-tassar-madderRed shrink-0"
                        >
                          <FiTrash2 aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* CURATED SLOTS */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleAddCuratedSlot}
                  className="lg:col-span-4 bg-white border border-tassar-raw/55 p-5 space-y-4"
                >
                  <div className="flex items-center gap-2 border-b border-tassar-raw/30 pb-2 text-neutral-900 font-bold">
                    <FiPlusCircle className="text-tassar-deepGold" aria-hidden="true" />
                    <h3 className="font-display uppercase tracking-wider text-sm">
                      Add Curated Card
                    </h3>
                  </div>
                  <input
                    type="text"
                    aria-label="Curated card title"
                    value={newCuratedInput.name}
                    onChange={(e) =>
                      setNewCuratedInput({ ...newCuratedInput, name: e.target.value })
                    }
                    placeholder="Card Title (e.g., Festive Silk Sarees)"
                    className={inputClass}
                    required
                  />
                  <select
                    aria-label="Target category for curated card"
                    value={newCuratedInput.targetCategory}
                    onChange={(e) =>
                      setNewCuratedInput({
                        ...newCuratedInput,
                        targetCategory: e.target.value as ProductCategory,
                      })
                    }
                    className={`${inputClass} cursor-pointer`}
                    required
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <label className="w-full min-h-[48px] bg-tassar-cream/25 border border-dashed border-tassar-raw/70 p-3 flex items-center justify-center gap-2 text-xs font-medium text-neutral-900 cursor-pointer">
                    <FiUploadCloud className="text-tassar-deepGold" aria-hidden="true" />
                    <span>{newCuratedInput.image ? 'Cover Selected' : 'Upload Cover Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          void handleSlotImageUpload(file, (url) =>
                            setNewCuratedInput((prev) => ({ ...prev, image: url })),
                          );
                        }
                      }}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={isSubmittingCurated}
                    className="w-full min-h-[44px] bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors"
                  >
                    {isSubmittingCurated ? 'Saving...' : 'Add Curated Card'}
                  </button>
                </form>

                <div className="lg:col-span-8 bg-white border border-tassar-raw/55 p-5">
                  <h3 className="text-xs uppercase font-mono font-bold tracking-wider mb-4 border-b border-tassar-raw/30 pb-2 text-neutral-900 flex items-center gap-2">
                    <FiTag aria-hidden="true" /> Active Curated Cards (
                    {homeLayout.curatedSlots.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {homeLayout.curatedSlots.map((slot) => (
                      <div
                        key={slot.id}
                        className="flex items-center gap-3 bg-tassar-cream/30 border border-tassar-raw/45 p-3 justify-between"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 bg-white border border-tassar-raw/40 overflow-hidden shrink-0 flex items-center justify-center">
                            {slot.image ? (
                              <img src={slot.image} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <FiImage className="text-neutral-300" aria-hidden="true" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-neutral-900 text-xs truncate">
                              {slot.name}
                            </h4>
                            <span className="text-[11px] font-mono block text-tassar-earth/80 uppercase">
                              {slot.targetCategory}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveCuratedSlot(slot.id)}
                          aria-label={`Remove ${slot.name} from Curated Cards`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-700 hover:text-tassar-madderRed shrink-0"
                        >
                          <FiTrash2 aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CLIENT ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="bg-white border border-tassar-raw/55 p-4 space-y-3">
                <div className="relative">
                  <FiSearch
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 text-sm"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search by order ID, buyer name, phone, city, or PIN code..."
                    aria-label="Search client orders"
                    className="w-full min-h-[44px] pl-10 pr-4 bg-tassar-cream/30 border border-tassar-raw/65 text-sm text-neutral-900 outline-none focus:bg-white focus:border-tassar-earth"
                  />
                </div>
                <div className="flex overflow-x-auto no-scrollbar gap-1.5">
                  {(['All', ...ORDER_STATUSES] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setOrderStatusFilter(status)}
                      className={`min-h-[38px] px-3 text-[11px] font-bold uppercase tracking-wider shrink-0 border transition-colors whitespace-nowrap ${
                        orderStatusFilter === status
                          ? 'bg-tassar-earth text-tassar-cream border-tassar-earth'
                          : 'bg-white text-neutral-700 border-tassar-raw/60 hover:border-tassar-earth'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="bg-white border border-tassar-raw/55 p-10 text-center text-sm text-neutral-600">
                  {orders.length === 0
                    ? 'No customer orders have been logged yet.'
                    : 'No orders match your current search or status filter.'}
                </div>
              ) : (
                filteredOrders.map((order) => {
                  const sd = order.shippingDetails;
                  const waHref = `https://wa.me/${cleanPhoneForWa(
                    order.customerPhone,
                  )}?text=${encodeURIComponent(
                    `Hello ${order.customerName}, thank you for ordering from TassarWeavers! Update for Order #${order.orderCode}: Status is currently ${order.status}.`,
                  )}`;

                  return (
                    <article
                      key={order.id}
                      className="bg-white border border-tassar-raw/55 p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-tassar-raw/30 pb-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono font-bold bg-tassar-earth text-tassar-cream px-2.5 py-1">
                            #{order.orderCode}
                          </span>
                          <span className="text-xs font-bold uppercase tracking-wider text-tassar-madderRed">
                            {order.status}
                          </span>
                          {sd && (
                            <span className="text-[11px] text-neutral-600">
                              · {sd.addressType} Delivery
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3">
                          <span className="font-mono tabular-nums text-lg font-bold text-neutral-900">
                            ₹{order.totalAmount.toLocaleString('en-IN')}
                          </span>
                          <select
                            value={order.status}
                            onChange={(e) =>
                              handleOrderStatusChange(
                                order.orderCode,
                                e.target.value as OrderStatus,
                              )
                            }
                            aria-label={`Update status for order ${order.orderCode}`}
                            className="min-h-[40px] bg-tassar-cream/40 border border-tassar-raw/75 px-3 text-xs font-bold uppercase text-neutral-900 outline-none cursor-pointer"
                          >
                            {ORDER_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
                        {/* Delivery Address Block */}
                        <div className="lg:col-span-6 space-y-1">
                          <h3 className="font-display text-base font-bold text-neutral-900">
                            {order.customerName}
                          </h3>
                          <p className="font-mono text-neutral-800">
                            {order.customerPhone}
                            {sd?.alternatePhone ? ` · Alt: ${sd.alternatePhone}` : ''}
                          </p>
                          {sd ? (
                            <div className="text-neutral-700 leading-relaxed pt-1 space-y-0.5">
                              <p>
                                {sd.houseNo}, {sd.streetArea}
                              </p>
                              {sd.landmark && <p>Landmark: {sd.landmark}</p>}
                              <p>
                                {sd.city}, {sd.state} -{' '}
                                <strong className="font-mono">{sd.pincode}</strong>
                              </p>
                              {sd.deliveryNotes && (
                                <p className="italic text-neutral-600">Note: {sd.deliveryNotes}</p>
                              )}
                            </div>
                          ) : (
                            <p className="text-neutral-700 leading-relaxed pt-1">
                              {order.customerAddress}
                            </p>
                          )}
                        </div>

                        {/* Items Block */}
                        <div className="lg:col-span-6 divide-y divide-tassar-raw/20 bg-tassar-cream/25 border border-tassar-raw/35 p-3">
                          {order.items.map((item, index) => (
                            <div
                              key={`${item.productId}-${index}`}
                              className="py-1.5 flex justify-between items-center gap-3 text-neutral-900"
                            >
                              <span className="truncate">
                                {item.name} <strong>×{item.quantity}</strong>
                              </span>
                              <span className="font-mono tabular-nums text-neutral-800 shrink-0 font-semibold">
                                ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-tassar-raw/25">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`tel:${order.customerPhone}`}
                            className="min-h-[40px] px-3 border border-tassar-raw text-neutral-900 text-[11px] font-bold uppercase tracking-wider hover:border-tassar-earth inline-flex items-center gap-1.5"
                          >
                            <FiPhone aria-hidden="true" /> Call
                          </a>
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] px-3 border border-tassar-raw text-tassar-earth text-[11px] font-bold uppercase tracking-wider hover:border-tassar-earth inline-flex items-center gap-1.5"
                          >
                            <FiMessageSquare aria-hidden="true" /> WhatsApp
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyAddress(order)}
                            className="min-h-[40px] px-3 border border-tassar-raw text-neutral-800 text-[11px] font-bold uppercase tracking-wider hover:border-tassar-earth inline-flex items-center gap-1.5"
                          >
                            <FiCopy aria-hidden="true" /> Copy Address
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(order.orderCode)}
                          aria-label={`Delete order ${order.orderCode}`}
                          className={`min-h-[40px] px-3 text-[11px] font-bold uppercase border transition-colors inline-flex items-center gap-1.5 ${
                            confirmDeleteId === order.orderCode
                              ? 'bg-tassar-madderRed text-white border-tassar-madderRed'
                              : 'text-neutral-700 border-tassar-raw/60 hover:text-tassar-madderRed'
                          }`}
                        >
                          <FiTrash2 aria-hidden="true" />
                          <span>
                            {confirmDeleteId === order.orderCode ? 'Confirm Delete?' : 'Delete'}
                          </span>
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* CUSTOM DESIGNS TAB */}
          {activeTab === 'designs' && (
            <div className="space-y-4">
              <div className="flex overflow-x-auto no-scrollbar gap-1.5 bg-white border border-tassar-raw/55 p-3">
                {(['All', ...CUSTOM_DESIGN_STATUSES] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setDesignStatusFilter(status)}
                    className={`min-h-[38px] px-3 text-[11px] font-bold uppercase tracking-wider shrink-0 border transition-colors whitespace-nowrap ${
                      designStatusFilter === status
                        ? 'bg-tassar-earth text-tassar-cream border-tassar-earth'
                        : 'bg-white text-neutral-700 border-tassar-raw/60 hover:border-tassar-earth'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              {filteredDesigns.length === 0 ? (
                <div className="bg-white border border-tassar-raw/55 p-10 text-center text-sm text-neutral-600">
                  No custom weaving proposals match this filter.
                </div>
              ) : (
                filteredDesigns.map((design) => (
                  <article
                    key={design.id}
                    className="bg-white border border-tassar-raw/55 p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
                  >
                    <div className="lg:col-span-4 space-y-1">
                      <span className="text-xs font-mono font-bold bg-tassar-earth text-tassar-cream px-2 py-0.5 inline-block">
                        #{design.requestCode}
                      </span>
                      <h3 className="font-display text-base font-bold text-neutral-900 pt-1">
                        {design.customerName}
                      </h3>
                      <p className="text-xs font-mono text-neutral-800">{design.customerPhone}</p>
                      <p className="text-xs text-neutral-600">
                        Target: <strong>{design.deliveryDate}</strong> · Budget:{' '}
                        <strong className="font-mono tabular-nums">
                          ₹{design.budget.toLocaleString('en-IN')}
                        </strong>
                      </p>
                    </div>

                    <div className="lg:col-span-5 space-y-2 text-xs">
                      <p className="text-neutral-900">
                        <strong>Colors:</strong> {design.colors}
                      </p>
                      <p className="text-neutral-700 leading-relaxed whitespace-pre-line">
                        {design.description}
                      </p>
                      {design.referenceImage && (
                        <button
                          type="button"
                          onClick={() => setPreviewSketchUrl(design.referenceImage)}
                          className="min-h-[36px] inline-flex items-center gap-2 text-tassar-madderRed font-bold uppercase tracking-wider hover:underline pt-1"
                        >
                          <FiImage aria-hidden="true" /> View Reference Sketch
                        </button>
                      )}
                    </div>

                    <div className="lg:col-span-3 flex flex-wrap items-center justify-between lg:justify-end gap-2.5">
                      <select
                        value={design.status}
                        onChange={(e) =>
                          handleDesignStatusChange(
                            design.requestCode,
                            e.target.value as CustomDesignStatus,
                          )
                        }
                        aria-label={`Custom design ${design.requestCode} status`}
                        className="min-h-[40px] bg-tassar-cream/40 border border-tassar-raw/75 px-3 text-xs font-bold uppercase text-neutral-900 outline-none cursor-pointer"
                      >
                        {CUSTOM_DESIGN_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => handleDeleteDesign(design.requestCode)}
                        aria-label={`Delete custom design ${design.requestCode}`}
                        className={`min-h-[40px] px-3 text-xs font-bold border transition-colors ${
                          confirmDeleteId === design.requestCode
                            ? 'bg-tassar-madderRed text-white border-tassar-madderRed'
                            : 'text-neutral-700 border-tassar-raw/60 hover:text-tassar-madderRed'
                        }`}
                      >
                        {confirmDeleteId === design.requestCode ? (
                          'Delete?'
                        ) : (
                          <FiTrash2 aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {/* REVIEWS TAB */}
          {activeTab === 'reviews' && (
            <div className="space-y-4">
              {reviews.length === 0 ? (
                <div className="bg-white border border-tassar-raw/55 p-10 text-center text-sm text-neutral-600">
                  No patron reviews have been submitted yet.
                </div>
              ) : (
                reviews.map((rev) => {
                  const linkedProduct = products.find((p) => p.id === rev.productId);
                  return (
                    <article
                      key={rev.id}
                      className="bg-white border border-tassar-raw/55 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-neutral-900">{rev.authorName}</span>
                          <span className="text-neutral-400" aria-hidden="true">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-tassar-deepGold font-bold font-mono tabular-nums">
                            <FiStar className="fill-current" aria-hidden="true" /> {rev.rating}/5
                          </span>
                          <span className="text-neutral-400" aria-hidden="true">
                            ·
                          </span>
                          <Link
                            to={`/product/${rev.productId}`}
                            className="text-tassar-madderRed font-semibold hover:underline truncate"
                          >
                            {linkedProduct ? linkedProduct.name : rev.productId}
                          </Link>
                        </div>
                        {rev.title && (
                          <h3 className="font-display text-sm font-bold text-tassar-earth">
                            {rev.title}
                          </h3>
                        )}
                        <p className="text-xs text-neutral-700 leading-relaxed whitespace-pre-line">
                          {rev.comment}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev.id)}
                        aria-label={`Delete review by ${rev.authorName}`}
                        className={`min-h-[40px] px-3 py-1.5 text-xs font-bold border transition-colors shrink-0 ${
                          confirmDeleteId === rev.id
                            ? 'bg-tassar-madderRed text-white border-tassar-madderRed'
                            : 'text-neutral-700 border-tassar-raw/60 hover:text-tassar-madderRed'
                        }`}
                      >
                        {confirmDeleteId === rev.id ? (
                          'Confirm?'
                        ) : (
                          <FiTrash2 aria-hidden="true" />
                        )}
                      </button>
                    </article>
                  );
                })
              )}
            </div>
          )}
        </main>
      </div>

      {/* REFERENCE SKETCH PREVIEW MODAL */}
      {previewSketchUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Customer reference sketch preview"
          onClick={() => setPreviewSketchUrl(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-tassar-raw max-w-2xl w-full p-4 space-y-3"
          >
            <div className="flex justify-between items-center border-b border-tassar-raw/30 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-900">
                Customer Reference Sketch
              </span>
              <button
                type="button"
                onClick={() => setPreviewSketchUrl(null)}
                aria-label="Close sketch preview"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-700 hover:text-neutral-900"
              >
                <FiX aria-hidden="true" />
              </button>
            </div>
            <img
              src={previewSketchUrl}
              alt="Customer reference sketch"
              className="w-full max-h-[70vh] object-contain bg-tassar-cream"
            />
          </div>
        </div>
      )}
    </div>
  );
}
