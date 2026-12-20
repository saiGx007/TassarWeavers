import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiBriefcase,
  FiCheck,
  FiCheckCircle,
  FiCopy,
  FiEdit2,
  FiHome,
  FiLogIn,
  FiMail,
  FiMapPin,
  FiMessageSquare,
  FiMinus,
  FiPlus,
  FiShoppingBag,
  FiTrash2,
} from 'react-icons/fi';
import AddressForm from '../components/AddressForm';
import { useCart } from '../context/CartContext';
import { useFirebase } from '../context/FirebaseContext';
import { useToast } from '../context/ToastContext';
import {
  createOrderWithTracking,
  createSavedAddress,
  fetchSavedAddresses,
  notifyAdminOrderEmail,
  updateSavedAddress,
  type EmailRelayResult,
} from '../services/firestoreService';
import {
  formatShippingAddress,
  type AddressType,
  type Order,
  type SavedAddress,
  type ShippingDetails,
} from '../types/domain';

const ADMIN_WHATSAPP_NUMBER = '919505610080';

function buildWhatsAppInvoiceText(order: Order): string {
  const itemsText = order.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name}\n   Qty: ${item.quantity} x ₹${item.price.toLocaleString('en-IN')} = ₹${(
          item.price * item.quantity
        ).toLocaleString('en-IN')}`,
    )
    .join('\n');

  const addressLines = order.shippingDetails
    ? [
        `Type: ${order.shippingDetails.addressType}`,
        `Name: ${order.shippingDetails.recipientName}`,
        `Phone: ${order.shippingDetails.phone}${
          order.shippingDetails.alternatePhone ? ` (Alt: ${order.shippingDetails.alternatePhone})` : ''
        }`,
        `Address: ${order.shippingDetails.houseNo}, ${order.shippingDetails.streetArea}`,
        order.shippingDetails.landmark ? `Landmark: ${order.shippingDetails.landmark}` : '',
        `City/State/PIN: ${order.shippingDetails.city}, ${order.shippingDetails.state} - ${order.shippingDetails.pincode}`,
        order.shippingDetails.deliveryNotes ? `Notes: ${order.shippingDetails.deliveryNotes}` : '',
      ].filter(Boolean)
    : [
        `Name: ${order.customerName}`,
        `Phone: ${order.customerPhone}`,
        `Address: ${order.customerAddress}`,
      ];

  return [
    'TASSARWEAVERS - HANDLOOM ORDER INVOICE',
    '====================================',
    `Order ID: #${order.orderCode}`,
    `Status: ${order.status}`,
    '',
    'Delivery Details:',
    ...addressLines,
    '',
    'Items Ordered:',
    itemsText,
    '',
    'Delivery: FREE (Cluster Direct)',
    `Grand Total: ₹${order.totalAmount.toLocaleString('en-IN')}`,
    '====================================',
    'Please confirm loom allocation and dispatch schedule.',
  ].join('\n');
}

function AddressTypeIcon({ type }: { type: AddressType }) {
  if (type === 'Work') return <FiBriefcase className="text-xs shrink-0" aria-hidden="true" />;
  if (type === 'Other') return <FiMapPin className="text-xs shrink-0" aria-hidden="true" />;
  return <FiHome className="text-xs shrink-0" aria-hidden="true" />;
}

export default function Cart() {
  const { cartItems, updateQuantity, removeFromCart, getCartTotal, clearCart } = useCart();
  const { user, signInWithGoogle } = useFirebase();
  const { showToast } = useToast();

  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [emailStatus, setEmailStatus] = useState<EmailRelayResult | null>(null);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  // Saved addresses state (for signed-in shoppers)
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [addressFormMode, setAddressFormMode] = useState<'closed' | 'add' | 'edit'>('closed');
  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const loadAddresses = useCallback(async () => {
    if (!user) {
      setSavedAddresses([]);
      setSelectedAddressId(null);
      return;
    }
    setLoadingAddresses(true);
    try {
      const list = await fetchSavedAddresses(user.uid);
      setSavedAddresses(list);
      if (list.length > 0) {
        const defaultItem = list.find((a) => a.isDefault) || list[0];
        setSelectedAddressId((prev) =>
          prev && list.some((a) => a.id === prev) ? prev : defaultItem.id,
        );
        setAddressFormMode('closed');
      } else {
        setSelectedAddressId(null);
        setAddressFormMode('add');
      }
    } catch {
      setSavedAddresses([]);
    } finally {
      setLoadingAddresses(false);
    }
  }, [user]);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  const handleOptionalSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await signInWithGoogle();
      showToast('Signed in — you can now save multiple delivery addresses', 'success');
    } catch {
      showToast('Google Sign-In was cancelled', 'info');
    } finally {
      setSigningIn(false);
    }
  };

  const placeOrderWithDetails = async (details: ShippingDetails) => {
    if (cartItems.length === 0 || isPlacingOrder) return;
    setIsPlacingOrder(true);
    setCheckoutError(null);

    try {
      const formattedAddress = formatShippingAddress(details);
      const savedOrder = await createOrderWithTracking({
        userId: user?.uid ?? null,
        customerName: details.recipientName,
        customerPhone: details.phone,
        customerAddress: formattedAddress,
        shippingDetails: details,
        items: cartItems,
        totalAmount: getCartTotal(),
      });

      // Automatically notify admin email via server-side sender (never from customer email)
      const relayResult = await notifyAdminOrderEmail(savedOrder);
      setEmailStatus(relayResult);
      setCompletedOrder(savedOrder);
      clearCart();
      showToast(`Order #${savedOrder.orderCode} confirmed`, 'success');
    } catch (err) {
      console.error('Order submission error:', err);
      setCheckoutError('Unable to record your order right now. Please try again.');
      showToast('Failed to place order. Please try again.', 'error');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handlePlaceOrderFromSaved = async () => {
    const selected = savedAddresses.find((addr) => addr.id === selectedAddressId);
    if (!selected) {
      setCheckoutError('Please select a delivery address or add a new one.');
      return;
    }
    await placeOrderWithDetails({
      recipientName: selected.recipientName,
      phone: selected.phone,
      alternatePhone: selected.alternatePhone,
      houseNo: selected.houseNo,
      streetArea: selected.streetArea,
      landmark: selected.landmark,
      city: selected.city,
      state: selected.state,
      pincode: selected.pincode,
      addressType: selected.addressType,
      deliveryNotes: selected.deliveryNotes,
    });
  };

  const handleSaveAddressFromCheckout = async (
    details: ShippingDetails,
    options: { saveToBook: boolean; isDefault: boolean },
  ) => {
    // Guest flow places order immediately with the full extended address
    if (!user) {
      await placeOrderWithDetails(details);
      return;
    }

    // Signed-in user editing an existing saved address
    if (addressFormMode === 'edit' && editingAddress) {
      setSavingAddress(true);
      try {
        await updateSavedAddress(user.uid, editingAddress.id, details, options.isDefault);
        await loadAddresses();
        setSelectedAddressId(editingAddress.id);
        setEditingAddress(null);
        setAddressFormMode('closed');
        showToast('Delivery address updated', 'success');
      } catch {
        showToast('Could not update address', 'error');
      } finally {
        setSavingAddress(false);
      }
      return;
    }

    // Signed-in user adding a new address (or checking out one-time without saving)
    if (options.saveToBook) {
      setSavingAddress(true);
      try {
        const created = await createSavedAddress(user.uid, details, options.isDefault);
        await loadAddresses();
        setSelectedAddressId(created.id);
        setAddressFormMode('closed');
        showToast('Address saved to your account', 'success');
      } catch {
        showToast('Could not save address to account', 'error');
      } finally {
        setSavingAddress(false);
      }
    } else {
      await placeOrderWithDetails(details);
    }
  };

  if (completedOrder) {
    const invoiceText = buildWhatsAppInvoiceText(completedOrder);
    const whatsappHref = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(invoiceText)}`;

    const handleCopyInvoice = async () => {
      try {
        await navigator.clipboard.writeText(invoiceText);
        showToast('Invoice copied to clipboard', 'success');
      } catch {
        showToast('Could not copy automatically. Please select and copy.', 'info');
      }
    };

    const sd = completedOrder.shippingDetails;

    return (
      <div className="pt-20 lg:pt-28 px-4 sm:px-6 max-w-3xl mx-auto min-h-screen pb-24 text-tassar-earth">
        <div className="bg-white border border-tassar-raw/50 p-5 sm:p-10 text-left space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-tassar-raw/30 pb-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-tassar-earth text-tassar-cream flex items-center justify-center text-xl shrink-0">
                <FiCheckCircle aria-hidden="true" />
              </div>
              <div>
                <span className="text-xs uppercase tracking-widest text-tassar-madderRed font-bold block">
                  Order Confirmed
                </span>
                <h1 className="font-display text-2xl md:text-3xl font-bold text-neutral-900">
                  Receipt #{completedOrder.orderCode}
                </h1>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <span className="text-[11px] uppercase tracking-wider text-neutral-500 block">
                Current Status
              </span>
              <span className="font-mono text-sm font-bold text-tassar-madderRed">
                {completedOrder.status}
              </span>
            </div>
          </div>

          {emailStatus && (
            <div
              className={`border p-3.5 flex items-start gap-2.5 text-xs ${
                emailStatus.sent
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                  : 'bg-tassar-cream/60 border-tassar-raw/60 text-neutral-800'
              }`}
            >
              <FiMail className="text-base shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {emailStatus.sent
                  ? 'Our weaving team has been automatically notified by email about your order.'
                  : 'Your order is safely logged in our store system. You can also share the invoice on WhatsApp for faster confirmation.'}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-tassar-cream/40 border border-tassar-raw/40 p-4 text-xs">
            <div>
              <span className="font-bold uppercase tracking-wider text-neutral-500 block mb-1">
                Recipient
              </span>
              <p className="font-semibold text-neutral-900">{completedOrder.customerName}</p>
              <p className="text-neutral-700 font-mono mt-0.5">{completedOrder.customerPhone}</p>
              {sd?.alternatePhone && (
                <p className="text-neutral-600 font-mono mt-0.5">Alt: {sd.alternatePhone}</p>
              )}
            </div>
            <div>
              <span className="font-bold uppercase tracking-wider text-neutral-500 block mb-1">
                Shipping Destination {sd ? `· ${sd.addressType}` : ''}
              </span>
              {sd ? (
                <div className="text-neutral-800 leading-relaxed space-y-0.5">
                  <p>
                    {sd.houseNo}, {sd.streetArea}
                  </p>
                  {sd.landmark && <p>Landmark: {sd.landmark}</p>}
                  <p>
                    {sd.city}, {sd.state} - <strong className="font-mono">{sd.pincode}</strong>
                  </p>
                  {sd.deliveryNotes && (
                    <p className="text-neutral-600 italic">Note: {sd.deliveryNotes}</p>
                  )}
                </div>
              ) : (
                <p className="text-neutral-800 leading-relaxed">{completedOrder.customerAddress}</p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-tassar-earth">
              Itemized Summary
            </h2>
            <div className="divide-y divide-tassar-raw/30 border border-tassar-raw/40">
              {completedOrder.items.map((item, idx) => (
                <div
                  key={`${item.productId}-${idx}`}
                  className="p-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-semibold text-neutral-900">{item.name}</p>
                    <p className="text-xs text-neutral-600 font-mono tabular-nums">
                      Qty {item.quantity} × ₹{item.price.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums font-bold text-neutral-900">
                    ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 text-base font-bold text-neutral-900">
              <span>Grand Total (Free Shipping)</span>
              <span className="font-mono tabular-nums text-xl">
                ₹{completedOrder.totalAmount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-tassar-raw/30 flex flex-col sm:flex-row gap-3">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[44px] bg-tassar-earth text-tassar-cream py-3.5 px-5 text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <FiMessageSquare aria-hidden="true" />
              <span>Send Invoice on WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleCopyInvoice}
              className="min-h-[44px] py-3.5 px-5 border border-tassar-raw text-tassar-earth text-xs font-bold uppercase tracking-widest hover:border-tassar-earth transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <FiCopy aria-hidden="true" />
              <span>Copy Invoice</span>
            </button>

            <Link
              to={user ? '/account' : `/track-order?code=${completedOrder.orderCode}`}
              className="min-h-[44px] py-3.5 px-5 bg-white border border-tassar-earth text-tassar-earth text-xs font-bold uppercase tracking-widest hover:bg-tassar-cream transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>{user ? 'View in My Account' : 'Track Order'}</span>
              <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-20 lg:pt-28 px-4 sm:px-6 max-w-6xl mx-auto min-h-screen bg-tassar-cream pb-24 text-tassar-earth">
      <div className="mb-8 lg:mb-10 text-left border-b border-tassar-earth/25 pb-5">
        <span className="text-xs uppercase tracking-[0.2em] text-tassar-madderRed font-bold block">
          Your Weave Selects
        </span>
        <h1 className="text-3xl md:text-4xl font-display font-bold mt-1 text-neutral-900">
          Shopping Bag &amp; Checkout
        </h1>
      </div>

      {cartItems.length === 0 ? (
        <div className="bg-white border border-tassar-raw/50 p-10 md:p-16 text-center max-w-xl mx-auto space-y-4">
          <FiShoppingBag className="text-4xl text-tassar-deepGold mx-auto" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-neutral-900">Your Bag is Empty</h2>
          <p className="text-sm text-neutral-600">
            Explore our village pit-loom collection to add handwoven Tassar silk pieces.
          </p>
          <Link
            to="/shop"
            className="inline-flex min-h-[44px] items-center justify-center bg-tassar-earth text-tassar-cream py-3 px-6 text-xs font-bold tracking-widest uppercase hover:bg-tassar-madderRed transition-colors"
          >
            Return to Marketplace
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* LEFT: Bag Items + Order Summary */}
          <div className="lg:col-span-6 space-y-5">
            <div className="bg-white border border-tassar-raw/50 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-tassar-raw/30 pb-2.5">
                <h2 className="font-display text-lg font-bold text-neutral-900">
                  Selected Pieces ({cartItems.reduce((s, i) => s + i.quantity, 0)})
                </h2>
                <Link
                  to="/shop"
                  className="text-xs font-bold uppercase tracking-wider text-tassar-madderRed hover:underline"
                >
                  Add More
                </Link>
              </div>

              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-tassar-raw/25 pb-4 last:border-b-0 last:pb-0 gap-3"
                >
                  <div className="flex items-center gap-3.5 text-left w-full sm:w-auto min-w-0">
                    <Link
                      to={`/product/${item.id}`}
                      className="w-16 h-16 bg-tassar-cream border border-tassar-raw/30 flex items-center justify-center overflow-hidden shrink-0"
                    >
                      {item.images[0] ? (
                        <img
                          src={item.images[0]}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <FiShoppingBag className="text-tassar-raw" />
                      )}
                    </Link>
                    <div className="min-w-0">
                      <Link to={`/product/${item.id}`}>
                        <h3 className="font-display text-base font-bold text-neutral-900 hover:text-tassar-madderRed transition-colors line-clamp-1">
                          {item.name}
                        </h3>
                      </Link>
                      <span className="text-xs text-neutral-600 font-medium block mt-0.5">
                        {item.category}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-3 border-t sm:border-t-0 pt-3 sm:pt-0">
                    <div className="flex items-center border border-tassar-raw/60 bg-tassar-cream/40">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-900 hover:bg-white transition-colors"
                      >
                        <FiMinus className="text-xs" />
                      </button>
                      <span className="px-3 font-mono tabular-nums text-sm font-bold text-neutral-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-900 hover:bg-white transition-colors"
                      >
                        <FiPlus className="text-xs" />
                      </button>
                    </div>

                    <div className="text-right font-mono tabular-nums min-w-[84px]">
                      <p className="text-sm font-bold text-neutral-900">
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        ₹{Number(item.price).toLocaleString('en-IN')} ea
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`Remove ${item.name} from bag`}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-600 hover:text-tassar-madderRed transition-colors"
                    >
                      <FiTrash2 className="text-sm" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white border border-tassar-raw/50 p-4 sm:p-5 space-y-2.5 text-sm text-left">
              <div className="flex justify-between items-center">
                <span className="text-neutral-700">Subtotal Amount</span>
                <span className="font-mono tabular-nums font-bold text-neutral-900">
                  ₹{getCartTotal().toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs text-neutral-600 border-b border-tassar-raw/30 pb-2.5">
                <span>Cluster Direct Delivery</span>
                <span className="font-mono text-emerald-700 font-bold">FREE</span>
              </div>
              <div className="flex justify-between items-center pt-1 font-bold text-neutral-900">
                <span>Grand Total</span>
                <span className="font-mono tabular-nums text-xl">
                  ₹{getCartTotal().toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: Saved Address Selector & Extended Address Checkout */}
          <div className="lg:col-span-6 bg-white border border-tassar-raw/50 p-5 sm:p-6 text-left space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-tassar-raw/30 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-neutral-900">
                  Delivery Address
                </h2>
                <p className="text-xs text-neutral-600">
                  Provide complete location details for accurate doorstep delivery.
                </p>
              </div>
              {user && savedAddresses.length > 0 && addressFormMode === 'closed' && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingAddress(null);
                    setAddressFormMode('add');
                  }}
                  className="min-h-[40px] px-3 py-1.5 border border-tassar-earth text-tassar-earth text-[11px] font-bold uppercase tracking-wider hover:bg-tassar-earth hover:text-tassar-cream transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FiPlus aria-hidden="true" /> Add New
                </button>
              )}
            </div>

            {!user && (
              <div className="bg-tassar-cream/55 border border-tassar-raw/50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs">
                  <p className="font-bold text-neutral-900">
                    Save multiple delivery addresses?
                  </p>
                  <p className="text-neutral-600">
                    Sign in with Google to save Home, Work &amp; family addresses for future orders.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOptionalSignIn}
                  disabled={signingIn}
                  className="min-h-[40px] px-3.5 py-2 bg-white border border-tassar-earth text-tassar-earth text-[11px] font-bold uppercase tracking-wider hover:bg-tassar-earth hover:text-tassar-cream transition-colors shrink-0 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <FiLogIn aria-hidden="true" />
                  <span>{signingIn ? '...' : 'Sign In'}</span>
                </button>
              </div>
            )}

            {user && loadingAddresses ? (
              <p className="text-xs font-mono uppercase tracking-wider text-neutral-500 py-4">
                Loading your saved addresses...
              </p>
            ) : user && savedAddresses.length > 0 && addressFormMode === 'closed' ? (
              <div className="space-y-3.5">
                <div className="space-y-2.5" role="radiogroup" aria-label="Select delivery address">
                  {savedAddresses.map((addr) => {
                    const isSelected = selectedAddressId === addr.id;
                    return (
                      <div
                        key={addr.id}
                        className={`border p-4 transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-tassar-earth bg-tassar-cream/45'
                            : 'border-tassar-raw/55 bg-white hover:border-tassar-earth/60'
                        }`}
                        onClick={() => {
                          setSelectedAddressId(addr.id);
                          setCheckoutError(null);
                        }}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="selectedAddress"
                            checked={isSelected}
                            onChange={() => {
                              setSelectedAddressId(addr.id);
                              setCheckoutError(null);
                            }}
                            aria-label={`Deliver to ${addr.recipientName}, ${addr.addressType}`}
                            className="mt-1 w-4 h-4 accent-tassar-earth shrink-0"
                          />
                          <div className="flex-1 min-w-0 space-y-1 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-sm text-neutral-900">
                                  {addr.recipientName}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-tassar-madderRed">
                                  <AddressTypeIcon type={addr.addressType} />
                                  {addr.addressType}
                                </span>
                                {addr.isDefault && (
                                  <span className="text-[11px] font-semibold text-neutral-600">
                                    · Default
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingAddress(addr);
                                  setAddressFormMode('edit');
                                }}
                                aria-label={`Edit address for ${addr.recipientName}`}
                                className="min-h-[32px] px-2 text-[11px] font-bold uppercase tracking-wider text-tassar-earth hover:text-tassar-madderRed inline-flex items-center gap-1"
                              >
                                <FiEdit2 aria-hidden="true" /> Edit
                              </button>
                            </div>

                            <p className="text-neutral-800 leading-relaxed">
                              {addr.houseNo}, {addr.streetArea}
                              {addr.landmark ? `, Near ${addr.landmark}` : ''}
                            </p>
                            <p className="text-neutral-800">
                              {addr.city}, {addr.state} -{' '}
                              <span className="font-mono font-bold">{addr.pincode}</span>
                            </p>
                            <p className="text-neutral-600 font-mono">
                              {addr.phone}
                              {addr.alternatePhone ? ` · Alt: ${addr.alternatePhone}` : ''}
                            </p>
                            {addr.deliveryNotes && (
                              <p className="text-neutral-600 italic">Note: {addr.deliveryNotes}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {checkoutError && (
                  <p role="alert" className="text-xs font-semibold text-tassar-madderRed">
                    {checkoutError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handlePlaceOrderFromSaved}
                  disabled={isPlacingOrder || !selectedAddressId}
                  className="w-full min-h-[48px] bg-tassar-earth text-tassar-cream py-3.5 px-5 text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors flex items-center justify-center gap-2 disabled:bg-neutral-400"
                >
                  <FiCheck aria-hidden="true" />
                  <span>
                    {isPlacingOrder
                      ? 'Placing Order...'
                      : `Deliver Here & Place Order (₹${getCartTotal().toLocaleString('en-IN')})`}
                  </span>
                </button>

                <p className="text-[11px] text-neutral-500 text-center">
                  Order details are saved to your account and sent automatically to our cluster admin email.
                </p>
              </div>
            ) : (
              <AddressForm
                key={editingAddress?.id ?? (user ? 'add-signed-in' : 'guest-checkout')}
                initialValue={
                  editingAddress
                    ? editingAddress
                    : { recipientName: user?.displayName || '' }
                }
                defaultIsDefault={editingAddress ? editingAddress.isDefault : savedAddresses.length === 0}
                showSaveToggle={Boolean(user && addressFormMode === 'add')}
                showDefaultToggle={Boolean(user)}
                submitLabel={
                  user
                    ? addressFormMode === 'edit'
                      ? 'Save Updated Address'
                      : 'Save Address'
                    : `Place Order & View Receipt (₹${getCartTotal().toLocaleString('en-IN')})`
                }
                submitting={savingAddress || isPlacingOrder}
                onCancel={
                  user && savedAddresses.length > 0
                    ? () => {
                        setEditingAddress(null);
                        setAddressFormMode('closed');
                      }
                    : undefined
                }
                onSubmit={handleSaveAddressFromCheckout}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
