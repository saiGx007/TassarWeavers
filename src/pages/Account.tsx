import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiBriefcase,
  FiCheck,
  FiCompass,
  FiEdit2,
  FiHeart,
  FiHome,
  FiLogOut,
  FiMapPin,
  FiMessageSquare,
  FiPackage,
  FiPlus,
  FiSettings,
  FiShield,
  FiShoppingBag,
  FiTrash2,
  FiUser,
} from 'react-icons/fi';
import AddressForm from '../components/AddressForm';
import { useFirebase } from '../context/FirebaseContext';
import { useToast } from '../context/ToastContext';
import { useWishlist } from '../context/WishlistContext';
import {
  createSavedAddress,
  deleteSavedAddress,
  fetchSavedAddresses,
  fetchUserCustomDesigns,
  fetchUserOrders,
  setDefaultSavedAddress,
  updateSavedAddress,
} from '../services/firestoreService';
import type {
  AddressType,
  CustomDesignRequest,
  Order,
  SavedAddress,
  ShippingDetails,
} from '../types/domain';

type AccountTab = 'orders' | 'addresses' | 'designs';

const ADMIN_WHATSAPP_NUMBER = '919505610080';

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

function AddressTypeIcon({ type }: { type: AddressType }) {
  if (type === 'Work') return <FiBriefcase className="text-xs shrink-0" aria-hidden="true" />;
  if (type === 'Other') return <FiMapPin className="text-xs shrink-0" aria-hidden="true" />;
  return <FiHome className="text-xs shrink-0" aria-hidden="true" />;
}

export default function Account() {
  const { user, authReady, isAdmin, signInWithGoogle, logout } = useFirebase();
  const { wishlistItems } = useWishlist();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AccountTab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [designs, setDesigns] = useState<CustomDesignRequest[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  // Address Book Editor state
  const [addressFormMode, setAddressFormMode] = useState<'closed' | 'add' | 'edit'>('closed');
  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const [confirmDeleteAddrId, setConfirmDeleteAddrId] = useState<string | null>(null);

  const loadUserRecords = useCallback(async () => {
    if (!user) {
      setOrders([]);
      setDesigns([]);
      setAddresses([]);
      return;
    }
    setLoadingHistory(true);
    try {
      const [userOrders, userDesigns, userAddresses] = await Promise.all([
        fetchUserOrders(user.uid),
        fetchUserCustomDesigns(user.uid),
        fetchSavedAddresses(user.uid),
      ]);
      setOrders(userOrders);
      setDesigns(userDesigns);
      setAddresses(userAddresses);
    } catch (err) {
      console.error('Failed loading user history:', err);
    } finally {
      setLoadingHistory(false);
    }
  }, [user]);

  useEffect(() => {
    void loadUserRecords();
  }, [loadUserRecords]);

  const handleGoogleSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await signInWithGoogle();
      showToast('Signed in with Google', 'success');
    } catch {
      showToast('Google Sign-In was cancelled or blocked', 'error');
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      showToast('Signed out of your account', 'info');
    } catch {
      showToast('Unable to sign out right now', 'error');
    }
  };

  const handleSaveAddress = async (
    details: ShippingDetails,
    options: { saveToBook: boolean; isDefault: boolean },
  ) => {
    if (!user) return;
    setSavingAddress(true);
    try {
      if (addressFormMode === 'edit' && editingAddress) {
        await updateSavedAddress(user.uid, editingAddress.id, details, options.isDefault);
        showToast('Address updated', 'success');
      } else {
        await createSavedAddress(user.uid, details, options.isDefault);
        showToast('New address saved', 'success');
      }
      setEditingAddress(null);
      setAddressFormMode('closed');
      await loadUserRecords();
    } catch {
      showToast('Failed to save address', 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleSetDefault = async (addressId: string) => {
    if (!user) return;
    try {
      await setDefaultSavedAddress(user.uid, addressId);
      showToast('Default delivery address updated', 'success');
      await loadUserRecords();
    } catch {
      showToast('Could not update default address', 'error');
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!user) return;
    if (confirmDeleteAddrId !== addressId) {
      setConfirmDeleteAddrId(addressId);
      return;
    }
    try {
      await deleteSavedAddress(user.uid, addressId);
      setConfirmDeleteAddrId(null);
      showToast('Address removed', 'info');
      await loadUserRecords();
    } catch {
      showToast('Could not remove address', 'error');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center bg-tassar-cream px-4 pt-20">
        <p className="text-xs font-mono uppercase tracking-widest text-tassar-earth">
          Checking session...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="pt-20 lg:pt-28 px-4 sm:px-6 max-w-2xl mx-auto min-h-[82vh] pb-20 text-tassar-earth flex items-center">
        <div className="w-full bg-white border border-tassar-raw/50 p-6 sm:p-10 text-left space-y-6">
          <div className="space-y-2 border-b border-tassar-raw/30 pb-5">
            <span className="text-xs uppercase tracking-[0.2em] text-tassar-madderRed font-bold block">
              Patron Account
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-neutral-900">
              Sign In to TassarWeavers
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Continue with Google to keep all your handloom order receipts, saved delivery addresses, and bespoke weaving requests organized in one place.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-tassar-cream/45 border border-tassar-raw/40 p-3.5 space-y-1">
              <FiPackage className="text-tassar-madderRed text-base" aria-hidden="true" />
              <p className="font-bold text-neutral-900">Saved Orders</p>
              <p className="text-neutral-600">Instant access to every loom order &amp; status.</p>
            </div>
            <div className="bg-tassar-cream/45 border border-tassar-raw/40 p-3.5 space-y-1">
              <FiMapPin className="text-tassar-madderRed text-base" aria-hidden="true" />
              <p className="font-bold text-neutral-900">Multiple Addresses</p>
              <p className="text-neutral-600">Switch between Home, Work, or gift locations.</p>
            </div>
            <div className="bg-tassar-cream/45 border border-tassar-raw/40 p-3.5 space-y-1">
              <FiShield className="text-tassar-madderRed text-base" aria-hidden="true" />
              <p className="font-bold text-neutral-900">Faster Checkout</p>
              <p className="text-neutral-600">Pick a saved address in a single tap.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="w-full min-h-[48px] bg-tassar-earth text-tassar-cream py-3.5 px-6 text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors flex items-center justify-center gap-3 disabled:bg-neutral-400"
          >
            <span className="bg-white p-1 flex items-center justify-center">
              <GoogleMark />
            </span>
            <span>{signingIn ? 'Connecting Google...' : 'Continue with Google'}</span>
          </button>

          <div className="pt-2 border-t border-tassar-raw/30 flex flex-wrap items-center justify-between gap-3 text-xs">
            <Link
              to="/track-order"
              className="font-bold uppercase tracking-wider text-tassar-earth hover:text-tassar-madderRed py-2"
            >
              Track Order as Guest
            </Link>
            <Link
              to="/wishlist"
              className="font-bold uppercase tracking-wider text-tassar-madderRed hover:text-tassar-earth py-2 inline-flex items-center gap-1.5"
            >
              <FiHeart aria-hidden="true" /> Wishlist ({wishlistItems.length})
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const avatarInitial = (user.displayName || user.email || 'T').charAt(0).toUpperCase();

  return (
    <div className="pt-20 lg:pt-28 px-4 sm:px-6 max-w-6xl mx-auto min-h-screen bg-tassar-cream pb-24 text-tassar-earth">
      {/* PROFILE HEADER */}
      <div className="bg-white border border-tassar-raw/50 p-5 sm:p-7 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 text-left">
        <div className="flex items-center gap-4">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Customer avatar'}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover border border-tassar-raw/60 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-tassar-earth text-tassar-cream flex items-center justify-center font-display text-xl font-bold shrink-0">
              {avatarInitial}
            </div>
          )}

          <div className="min-w-0">
            <span className="text-[11px] uppercase tracking-[0.2em] text-tassar-madderRed font-bold block">
              Verified Google Account
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-900 truncate">
              {user.displayName || 'Handloom Patron'}
            </h1>
            <p className="text-xs font-mono text-neutral-600 truncate mt-0.5">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <Link
              to="/admin/dashboard"
              className="min-h-[44px] px-4 py-2.5 bg-tassar-deepGold/15 border border-tassar-deepGold text-tassar-earth text-xs font-bold uppercase tracking-wider hover:bg-tassar-deepGold hover:text-white transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <FiSettings aria-hidden="true" />
              <span>Admin Console</span>
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[44px] px-4 py-2.5 border border-tassar-raw text-tassar-earth text-xs font-bold uppercase tracking-wider hover:border-tassar-madderRed hover:text-tassar-madderRed transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <FiLogOut aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* STATS BAR */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6 text-left">
        <div className="bg-white border border-tassar-raw/50 p-4">
          <span className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold block">
            Orders
          </span>
          <span className="font-mono tabular-nums text-2xl font-bold text-neutral-900 mt-1 block">
            {orders.length}
          </span>
        </div>
        <div className="bg-white border border-tassar-raw/50 p-4">
          <span className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold block">
            Addresses
          </span>
          <span className="font-mono tabular-nums text-2xl font-bold text-neutral-900 mt-1 block">
            {addresses.length}
          </span>
        </div>
        <div className="bg-white border border-tassar-raw/50 p-4">
          <span className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold block">
            Bespoke
          </span>
          <span className="font-mono tabular-nums text-2xl font-bold text-neutral-900 mt-1 block">
            {designs.length}
          </span>
        </div>
        <Link
          to="/wishlist"
          className="bg-white border border-tassar-raw/50 p-4 hover:border-tassar-earth transition-colors block"
        >
          <span className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold block">
            Wishlist
          </span>
          <span className="font-mono tabular-nums text-2xl font-bold text-tassar-madderRed mt-1 block">
            {wishlistItems.length}
          </span>
        </Link>
      </div>

      {/* TABS */}
      <div
        role="tablist"
        aria-label="Account sections"
        className="flex overflow-x-auto no-scrollbar border border-tassar-raw/50 bg-white p-1 gap-1 mb-6"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'orders'}
          onClick={() => setActiveTab('orders')}
          className={`flex-1 min-w-[140px] min-h-[44px] px-4 py-2.5 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
            activeTab === 'orders'
              ? 'bg-tassar-earth text-tassar-cream'
              : 'text-neutral-700 hover:bg-tassar-cream/40'
          }`}
        >
          <FiShoppingBag aria-hidden="true" />
          <span>Orders ({orders.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'addresses'}
          onClick={() => setActiveTab('addresses')}
          className={`flex-1 min-w-[155px] min-h-[44px] px-4 py-2.5 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
            activeTab === 'addresses'
              ? 'bg-tassar-earth text-tassar-cream'
              : 'text-neutral-700 hover:bg-tassar-cream/40'
          }`}
        >
          <FiMapPin aria-hidden="true" />
          <span>Addresses ({addresses.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'designs'}
          onClick={() => setActiveTab('designs')}
          className={`flex-1 min-w-[145px] min-h-[44px] px-4 py-2.5 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
            activeTab === 'designs'
              ? 'bg-tassar-earth text-tassar-cream'
              : 'text-neutral-700 hover:bg-tassar-cream/40'
          }`}
        >
          <FiCompass aria-hidden="true" />
          <span>Bespoke ({designs.length})</span>
        </button>
      </div>

      {/* CONTENT */}
      {loadingHistory ? (
        <div className="bg-white border border-tassar-raw/50 p-10 text-center">
          <p className="text-xs font-mono uppercase tracking-widest text-neutral-500">
            Loading your handloom history...
          </p>
        </div>
      ) : activeTab === 'orders' ? (
        orders.length === 0 ? (
          <div className="bg-white border border-tassar-raw/50 p-10 sm:p-14 text-center space-y-4">
            <FiUser className="text-3xl text-tassar-deepGold mx-auto" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-neutral-900">
              No Orders Linked Yet
            </h2>
            <p className="text-sm text-neutral-600 max-w-md mx-auto">
              Any orders you place while signed in appear here automatically with live loom progress.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <Link
                to="/shop"
                className="min-h-[44px] px-6 py-3 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors inline-flex items-center gap-2"
              >
                <span>Explore Silk Marketplace</span>
                <FiArrowRight aria-hidden="true" />
              </Link>
              <Link
                to="/track-order"
                className="min-h-[44px] px-6 py-3 border border-tassar-raw text-tassar-earth text-xs font-bold uppercase tracking-widest hover:border-tassar-earth transition-colors inline-flex items-center"
              >
                Track Guest Order
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-left">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-tassar-raw/50 p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-tassar-raw/25 pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-neutral-900 text-base">
                        #{order.orderCode}
                      </span>
                      <span className="text-neutral-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-bold uppercase tracking-wider text-tassar-madderRed">
                        {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 mt-1">
                      Delivering to {order.customerName} ({order.customerPhone})
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <span className="font-mono tabular-nums text-lg font-bold text-neutral-900">
                      ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                    </span>
                    <Link
                      to={`/track-order?code=${order.orderCode}`}
                      className="min-h-[40px] px-4 py-2 bg-tassar-cream border border-tassar-raw text-tassar-earth text-xs font-bold uppercase tracking-wider hover:border-tassar-earth transition-colors inline-flex items-center gap-1.5"
                    >
                      <span>Track</span>
                      <FiArrowRight aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${order.id}-${item.productId}-${idx}`}
                      className="flex items-center justify-between gap-3 text-neutral-800"
                    >
                      <span className="truncate font-medium">
                        {item.quantity} × {item.name}
                      </span>
                      <span className="font-mono tabular-nums shrink-0 font-semibold">
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-tassar-raw/20 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-neutral-500 max-w-md">{order.customerAddress}</span>
                  <a
                    href={`https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(
                      `Hello TassarWeavers, checking on my Order #${order.orderCode} (${order.status}).`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-tassar-earth hover:text-tassar-madderRed inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <FiMessageSquare aria-hidden="true" /> Support via WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>
        )
      ) : activeTab === 'addresses' ? (
        <div className="space-y-5 text-left">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-neutral-900">
                Your Delivery Address Book
              </h2>
              <p className="text-xs text-neutral-600 mt-0.5">
                Save Home, Work, or family addresses and switch between them at checkout anytime.
              </p>
            </div>
            {addressFormMode === 'closed' && (
              <button
                type="button"
                onClick={() => {
                  setEditingAddress(null);
                  setAddressFormMode('add');
                }}
                className="min-h-[44px] px-5 py-2.5 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap self-start sm:self-auto"
              >
                <FiPlus aria-hidden="true" /> Add New Address
              </button>
            )}
          </div>

          {addressFormMode !== 'closed' && (
            <div className="bg-white border border-tassar-earth/50 p-5 sm:p-6">
              <h3 className="font-display text-base font-bold text-neutral-900 border-b border-tassar-raw/30 pb-2.5 mb-4">
                {addressFormMode === 'edit' ? 'Edit Saved Address' : 'Add New Delivery Address'}
              </h3>
              <AddressForm
                key={editingAddress?.id ?? 'new-address-book'}
                initialValue={
                  editingAddress
                    ? editingAddress
                    : { recipientName: user.displayName || '' }
                }
                defaultIsDefault={editingAddress ? editingAddress.isDefault : addresses.length === 0}
                showDefaultToggle
                submitLabel={addressFormMode === 'edit' ? 'Update Address' : 'Save Address'}
                submitting={savingAddress}
                onCancel={() => {
                  setEditingAddress(null);
                  setAddressFormMode('closed');
                }}
                onSubmit={handleSaveAddress}
              />
            </div>
          )}

          {addresses.length === 0 && addressFormMode === 'closed' ? (
            <div className="bg-white border border-tassar-raw/50 p-10 sm:p-14 text-center space-y-4">
              <FiMapPin className="text-3xl text-tassar-deepGold mx-auto" aria-hidden="true" />
              <h3 className="font-display text-xl font-bold text-neutral-900">
                No Saved Addresses Yet
              </h3>
              <p className="text-sm text-neutral-600 max-w-md mx-auto">
                Add your home, office, or family delivery locations for quick one-tap checkout.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingAddress(null);
                  setAddressFormMode('add');
                }}
                className="min-h-[44px] px-6 py-3 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors inline-flex items-center gap-2"
              >
                <FiPlus aria-hidden="true" /> Add Your First Address
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {addresses.map((addr) => (
                <article
                  key={addr.id}
                  className={`bg-white border p-5 flex flex-col justify-between gap-4 ${
                    addr.isDefault ? 'border-tassar-earth' : 'border-tassar-raw/55'
                  }`}
                >
                  <div className="space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-tassar-raw/25">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-tassar-madderRed">
                          <AddressTypeIcon type={addr.addressType} />
                          {addr.addressType}
                        </span>
                        {addr.isDefault && (
                          <span className="font-semibold text-tassar-earth">
                            · Default Address
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-neutral-500">{addr.pincode}</span>
                    </div>

                    <h3 className="font-display text-base font-bold text-neutral-900 pt-1">
                      {addr.recipientName}
                    </h3>
                    <p className="text-neutral-800 leading-relaxed">
                      {addr.houseNo}, {addr.streetArea}
                      {addr.landmark ? `, Near ${addr.landmark}` : ''}
                    </p>
                    <p className="text-neutral-800">
                      {addr.city}, {addr.state} -{' '}
                      <span className="font-mono font-bold">{addr.pincode}</span>
                    </p>
                    <p className="text-neutral-600 font-mono">
                      Phone: {addr.phone}
                      {addr.alternatePhone ? ` · Alt: ${addr.alternatePhone}` : ''}
                    </p>
                    {addr.deliveryNotes && (
                      <p className="text-neutral-600 italic">Note: {addr.deliveryNotes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-tassar-raw/25">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr.id)}
                        className="min-h-[40px] px-3 py-1.5 bg-tassar-cream border border-tassar-raw text-tassar-earth text-[11px] font-bold uppercase tracking-wider hover:border-tassar-earth transition-colors inline-flex items-center gap-1"
                      >
                        <FiCheck aria-hidden="true" /> Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAddress(addr);
                        setAddressFormMode('edit');
                      }}
                      className="min-h-[40px] px-3 py-1.5 border border-tassar-raw text-neutral-800 text-[11px] font-bold uppercase tracking-wider hover:border-tassar-earth transition-colors inline-flex items-center gap-1"
                    >
                      <FiEdit2 aria-hidden="true" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className={`min-h-[40px] px-3 py-1.5 border text-[11px] font-bold uppercase tracking-wider transition-colors inline-flex items-center gap-1 ml-auto ${
                        confirmDeleteAddrId === addr.id
                          ? 'bg-tassar-madderRed text-white border-tassar-madderRed'
                          : 'border-tassar-raw text-neutral-700 hover:text-tassar-madderRed hover:border-tassar-madderRed'
                      }`}
                    >
                      <FiTrash2 aria-hidden="true" />
                      <span>{confirmDeleteAddrId === addr.id ? 'Confirm?' : 'Delete'}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : designs.length === 0 ? (
        <div className="bg-white border border-tassar-raw/50 p-10 sm:p-14 text-center space-y-4">
          <FiCompass className="text-3xl text-tassar-deepGold mx-auto" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-neutral-900">
            No Custom Design Requests Yet
          </h2>
          <p className="text-sm text-neutral-600 max-w-md mx-auto">
            Collaborate directly with our cluster master weavers on custom colors, zari motifs, or heirloom yardage.
          </p>
          <Link
            to="/custom-design"
            className="min-h-[44px] px-6 py-3 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors inline-flex items-center gap-2"
          >
            <span>Start Custom Proposal</span>
            <FiArrowRight aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
          {designs.map((req) => (
            <div
              key={req.id}
              className="bg-white border border-tassar-raw/50 p-5 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-tassar-raw/25 pb-3">
                  <span className="font-mono font-bold text-neutral-900">#{req.requestCode}</span>
                  <span className="text-xs font-bold uppercase tracking-wider text-tassar-madderRed">
                    {req.status}
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  {req.referenceImage && (
                    <img
                      src={req.referenceImage}
                      alt={`Sketch for ${req.requestCode}`}
                      className="w-16 h-16 object-cover border border-tassar-raw/40 shrink-0"
                    />
                  )}
                  <div className="space-y-1 text-xs min-w-0">
                    <p className="font-semibold text-neutral-900">{req.colors}</p>
                    <p className="text-neutral-600 line-clamp-3 leading-relaxed">{req.description}</p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-tassar-raw/20 flex items-center justify-between text-xs">
                <span className="font-mono tabular-nums font-bold text-neutral-900">
                  Budget: ₹{Number(req.budget).toLocaleString('en-IN')}
                </span>
                <span className="text-neutral-500">Target: {req.deliveryDate}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
