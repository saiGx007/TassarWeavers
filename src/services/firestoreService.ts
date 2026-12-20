import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_HOME_LAYOUT,
  DEFAULT_SEED_PRODUCTS,
  REAL_CLOTHES_CATALOG,
  REAL_SAREES_CATALOG,
} from '../data/defaultCatalog';
import {
  normalizeCategory,
  type AddressType,
  type CartItem,
  type CustomDesignRequest,
  type CustomDesignStatus,
  type HomeLayout,
  type Order,
  type OrderStatus,
  type OrderTracking,
  type Product,
  type ProductCategory,
  type ProductReview,
  type SavedAddress,
  type ShippingDetails,
} from '../types/domain';

const PRODUCTS_COL = 'products';
const SETTINGS_COL = 'site_settings';
const HOME_LAYOUT_DOC = 'home_layout';
const ORDERS_COL = 'orders';
const TRACKING_COL = 'order_tracking';
const DESIGNS_COL = 'custom_designs';
const REVIEWS_COL = 'reviews';

export function formatPhoneLast4(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length >= 4) return digits.slice(-4);
  return digits.padStart(4, '0');
}

export function generateOrderCode(): string {
  return `TW-${Math.floor(100000 + Math.random() * 900000)}`;
}

export function generateDesignCode(): string {
  return `CD-${Math.floor(100000 + Math.random() * 900000)}`;
}

function mapProductDoc(id: string, data: Record<string, unknown>): Product {
  return {
    id,
    name: String(data.name || ''),
    price: Number(data.price || 0),
    category: normalizeCategory(String(data.category || 'Sarees')),
    description: String(data.description || ''),
    images: Array.isArray(data.images) ? data.images.map(String) : [],
    inStock: Boolean(data.inStock),
    weaverName: typeof data.weaverName === 'string' && data.weaverName ? data.weaverName : undefined,
    weaverCluster:
      typeof data.weaverCluster === 'string' && data.weaverCluster ? data.weaverCluster : undefined,
    loomHours:
      typeof data.loomHours === 'number' && data.loomHours >= 1 ? data.loomHours : undefined,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export async function fetchCatalog(): Promise<{ products: Product[]; fromFallback: boolean }> {
  try {
    const q = query(collection(db, PRODUCTS_COL), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { products: DEFAULT_SEED_PRODUCTS, fromFallback: true };
    }
    const firestoreProducts: Product[] = snap.docs.map((d) => mapProductDoc(d.id, d.data()));
    const hasSyncedRealSarees = firestoreProducts.some((p) => p.id.startsWith('saree-'));
    const hasSyncedRealClothes = firestoreProducts.some((p) => p.id.startsWith('cloth-'));

    if (!hasSyncedRealSarees || !hasSyncedRealClothes) {
      const existingIds = new Set(firestoreProducts.map((p) => p.id));
      const missingFromCatalog = [
        ...(!hasSyncedRealSarees ? REAL_SAREES_CATALOG : []),
        ...(!hasSyncedRealClothes ? REAL_CLOTHES_CATALOG : []),
      ].filter((p) => !existingIds.has(p.id));

      return {
        products: [...missingFromCatalog, ...firestoreProducts],
        fromFallback: true,
      };
    }
    return { products: firestoreProducts, fromFallback: false };
  } catch (error) {
    console.warn('Firestore catalog read unavailable, falling back to local catalog:', error);
    return { products: DEFAULT_SEED_PRODUCTS, fromFallback: true };
  }
}

export async function fetchProductById(productId: string): Promise<Product | null> {
  const seeded = DEFAULT_SEED_PRODUCTS.find((p) => p.id === productId);
  try {
    const snap = await getDoc(doc(db, PRODUCTS_COL, productId));
    if (!snap.exists()) {
      return seeded ?? null;
    }
    return mapProductDoc(snap.id, snap.data());
  } catch (error) {
    console.warn('Firestore product fetch fallback:', error);
    return seeded ?? null;
  }
}

export async function fetchHomeLayout(): Promise<{ layout: HomeLayout; fromFallback: boolean }> {
  try {
    const snap = await getDoc(doc(db, SETTINGS_COL, HOME_LAYOUT_DOC));
    if (!snap.exists()) {
      return { layout: DEFAULT_HOME_LAYOUT, fromFallback: true };
    }
    const data = snap.data();
    return {
      layout: {
        curatedTitle: String(data.curatedTitle || DEFAULT_HOME_LAYOUT.curatedTitle),
        curatedSubtitle: String(data.curatedSubtitle || DEFAULT_HOME_LAYOUT.curatedSubtitle),
        curatedSlots: Array.isArray(data.curatedSlots) ? data.curatedSlots : [],
        newArrivalsTitle: String(data.newArrivalsTitle || DEFAULT_HOME_LAYOUT.newArrivalsTitle),
        newArrivalsSubtitle: String(data.newArrivalsSubtitle || DEFAULT_HOME_LAYOUT.newArrivalsSubtitle),
        newArrivalSlots: Array.isArray(data.newArrivalSlots) ? data.newArrivalSlots : [],
        updatedAt: data.updatedAt,
      },
      fromFallback: false,
    };
  } catch (error) {
    console.warn('Firestore home layout fallback:', error);
    return { layout: DEFAULT_HOME_LAYOUT, fromFallback: true };
  }
}

export async function createProduct(input: {
  name: string;
  price: number;
  category: ProductCategory;
  description: string;
  images: string[];
  weaverName?: string;
  weaverCluster?: string;
  loomHours?: number;
}): Promise<string> {
  const cleanId = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `${PRODUCTS_COL}/${cleanId}`;
  const payload: Record<string, unknown> = {
    name: input.name.trim().slice(0, 120),
    price: Math.max(1, Number(input.price)),
    category: normalizeCategory(input.category),
    description: input.description.trim().slice(0, 2000),
    images: input.images.slice(0, 5),
    inStock: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.weaverName?.trim()) {
    payload.weaverName = input.weaverName.trim().slice(0, 80);
  }
  if (input.weaverCluster?.trim()) {
    payload.weaverCluster = input.weaverCluster.trim().slice(0, 80);
  }
  if (input.loomHours && Number.isFinite(input.loomHours) && input.loomHours >= 1) {
    payload.loomHours = Math.min(500, Math.max(1, Math.round(input.loomHours)));
  }

  try {
    await setDoc(doc(db, PRODUCTS_COL, cleanId), payload);
    return cleanId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(
  productId: string,
  input: {
    name: string;
    price: number;
    category: ProductCategory;
    description: string;
    images: string[];
    inStock: boolean;
    weaverName?: string;
    weaverCluster?: string;
    loomHours?: number;
  },
): Promise<void> {
  const path = `${PRODUCTS_COL}/${productId}`;
  const payload: Record<string, unknown> = {
    name: input.name.trim().slice(0, 120),
    price: Math.max(1, Number(input.price)),
    category: normalizeCategory(input.category),
    description: input.description.trim().slice(0, 2000),
    images: input.images.slice(0, 5),
    inStock: Boolean(input.inStock),
    updatedAt: serverTimestamp(),
  };

  if (input.weaverName?.trim()) {
    payload.weaverName = input.weaverName.trim().slice(0, 80);
  }
  if (input.weaverCluster?.trim()) {
    payload.weaverCluster = input.weaverCluster.trim().slice(0, 80);
  }
  if (input.loomHours && Number.isFinite(input.loomHours) && input.loomHours >= 1) {
    payload.loomHours = Math.min(500, Math.max(1, Math.round(input.loomHours)));
  }

  try {
    await updateDoc(doc(db, PRODUCTS_COL, productId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleProductStock(productId: string, nextInStock: boolean): Promise<void> {
  const path = `${PRODUCTS_COL}/${productId}`;
  try {
    await updateDoc(doc(db, PRODUCTS_COL, productId), {
      inStock: nextInStock,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `${PRODUCTS_COL}/${productId}`;
  try {
    await deleteDoc(doc(db, PRODUCTS_COL, productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveHomeLayout(layout: HomeLayout): Promise<void> {
  const path = `${SETTINGS_COL}/${HOME_LAYOUT_DOC}`;
  try {
    await setDoc(doc(db, SETTINGS_COL, HOME_LAYOUT_DOC), {
      curatedTitle: layout.curatedTitle.trim().slice(0, 80),
      curatedSubtitle: layout.curatedSubtitle.trim().slice(0, 160),
      curatedSlots: layout.curatedSlots.slice(0, 12),
      newArrivalsTitle: layout.newArrivalsTitle.trim().slice(0, 80),
      newArrivalsSubtitle: layout.newArrivalsSubtitle.trim().slice(0, 160),
      newArrivalSlots: layout.newArrivalSlots.slice(0, 12),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function sanitizeShippingDetailsForWrite(details: ShippingDetails): Record<string, string> {
  const payload: Record<string, string> = {
    recipientName: details.recipientName.trim().slice(0, 120),
    phone: details.phone.trim().slice(0, 25),
    houseNo: details.houseNo.trim().slice(0, 140),
    streetArea: details.streetArea.trim().slice(0, 180),
    city: details.city.trim().slice(0, 80),
    state: details.state.trim().slice(0, 80),
    pincode: details.pincode.trim().replace(/\D/g, '').slice(0, 6),
    addressType: details.addressType,
  };
  if (details.alternatePhone?.trim()) {
    payload.alternatePhone = details.alternatePhone.trim().slice(0, 25);
  }
  if (details.landmark?.trim()) {
    payload.landmark = details.landmark.trim().slice(0, 140);
  }
  if (details.deliveryNotes?.trim()) {
    payload.deliveryNotes = details.deliveryNotes.trim().slice(0, 240);
  }
  return payload;
}

function mapShippingDetails(raw: unknown): ShippingDetails | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const s = raw as Record<string, unknown>;
  const addressTypeRaw = String(s.addressType || 'Home');
  const addressType: AddressType =
    addressTypeRaw === 'Work' || addressTypeRaw === 'Other' ? addressTypeRaw : 'Home';
  if (!s.houseNo || !s.streetArea || !s.city || !s.state || !s.pincode) return undefined;
  return {
    recipientName: String(s.recipientName || ''),
    phone: String(s.phone || ''),
    alternatePhone: typeof s.alternatePhone === 'string' && s.alternatePhone ? s.alternatePhone : undefined,
    houseNo: String(s.houseNo || ''),
    streetArea: String(s.streetArea || ''),
    landmark: typeof s.landmark === 'string' && s.landmark ? s.landmark : undefined,
    city: String(s.city || ''),
    state: String(s.state || ''),
    pincode: String(s.pincode || ''),
    addressType,
    deliveryNotes: typeof s.deliveryNotes === 'string' && s.deliveryNotes ? s.deliveryNotes : undefined,
  };
}

export async function createOrderWithTracking(input: {
  userId?: string | null;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  shippingDetails?: ShippingDetails;
  items: CartItem[];
  totalAmount: number;
}): Promise<Order> {
  const orderCode = generateOrderCode();
  const phoneLast4 = formatPhoneLast4(input.customerPhone);
  const resolvedUserId = input.userId ?? null;
  const itemSnapshots = input.items.slice(0, 30).map((item) => ({
    productId: item.id,
    name: item.name.slice(0, 120),
    price: Number(item.price),
    quantity: Number(item.quantity),
    image: item.images[0] || '',
  }));
  const itemCount = itemSnapshots.reduce((sum, item) => sum + item.quantity, 0);

  const batch = writeBatch(db);
  const orderRef = doc(db, ORDERS_COL, orderCode);
  const trackingRef = doc(db, TRACKING_COL, orderCode);

  const orderDoc: Record<string, unknown> = {
    orderCode,
    userId: resolvedUserId,
    customerName: input.customerName.trim().slice(0, 120),
    customerPhone: input.customerPhone.trim().slice(0, 25),
    customerAddress: input.customerAddress.trim().slice(0, 600),
    items: itemSnapshots,
    totalAmount: Number(input.totalAmount),
    status: 'Pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.shippingDetails) {
    orderDoc.shippingDetails = sanitizeShippingDetailsForWrite(input.shippingDetails);
  }

  batch.set(orderRef, orderDoc);

  batch.set(trackingRef, {
    orderCode,
    phoneLast4,
    status: 'Pending',
    itemCount,
    totalAmount: Number(input.totalAmount),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      id: orderCode,
      orderCode,
      userId: resolvedUserId,
      customerName: input.customerName.trim(),
      customerPhone: input.customerPhone.trim(),
      customerAddress: input.customerAddress.trim(),
      shippingDetails: input.shippingDetails,
      items: itemSnapshots,
      totalAmount: Number(input.totalAmount),
      status: 'Pending',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${ORDERS_COL}/${orderCode}`);
  }
}

export interface EmailRelayResult {
  sent: boolean;
  configured: boolean;
  message?: string;
}

export async function notifyAdminOrderEmail(order: Order): Promise<EmailRelayResult> {
  try {
    const response = await fetch('/api/orders/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderCode: order.orderCode,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        customerAddress: order.customerAddress,
        shippingDetails: order.shippingDetails,
        items: order.items,
        totalAmount: order.totalAmount,
        status: order.status,
      }),
    });
    const data = (await response.json()) as Partial<EmailRelayResult>;
    return {
      sent: Boolean(data.sent),
      configured: Boolean(data.configured),
      message: typeof data.message === 'string' ? data.message : undefined,
    };
  } catch {
    return {
      sent: false,
      configured: false,
      message: 'Could not reach email notification service.',
    };
  }
}

export async function fetchEmailRelayStatus(): Promise<{
  configured: boolean;
  recipientHint: string | null;
  senderHint: string | null;
}> {
  try {
    const response = await fetch('/api/orders/notify/status');
    if (!response.ok) {
      return { configured: false, recipientHint: null, senderHint: null };
    }
    const data = (await response.json()) as {
      configured?: boolean;
      recipientHint?: string;
      senderHint?: string | null;
    };
    return {
      configured: Boolean(data.configured),
      recipientHint: data.recipientHint ?? null,
      senderHint: data.senderHint ?? null,
    };
  } catch {
    return { configured: false, recipientHint: null, senderHint: null };
  }
}

export async function lookupOrderTracking(
  rawCode: string,
  phoneLast4Input: string,
): Promise<OrderTracking | null> {
  const normalizedCode = rawCode.trim().toUpperCase().replace(/^#/, '');
  if (!/^TW-[0-9]{6}$/.test(normalizedCode)) {
    return null;
  }
  const path = `${TRACKING_COL}/${normalizedCode}`;
  try {
    const snap = await getDoc(doc(db, TRACKING_COL, normalizedCode));
    if (!snap.exists()) return null;
    const data = snap.data();
    const cleanedDigits = phoneLast4Input.replace(/\D/g, '').slice(-4);
    if (String(data.phoneLast4) !== cleanedDigits) {
      return null;
    }
    return {
      orderCode: String(data.orderCode),
      phoneLast4: String(data.phoneLast4),
      status: (data.status as OrderStatus) || 'Pending',
      itemCount: Number(data.itemCount || 1),
      totalAmount: Number(data.totalAmount || 0),
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

function extractMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: unknown }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function fetchAllOrders(): Promise<Order[]> {
  try {
    const q = query(collection(db, ORDERS_COL), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orderCode: String(data.orderCode || d.id),
        userId: data.userId ? String(data.userId) : null,
        customerName: String(data.customerName || ''),
        customerPhone: String(data.customerPhone || ''),
        customerAddress: String(data.customerAddress || ''),
        shippingDetails: mapShippingDetails(data.shippingDetails),
        items: Array.isArray(data.items) ? data.items : [],
        totalAmount: Number(data.totalAmount || 0),
        status: (data.status as OrderStatus) || 'Pending',
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ORDERS_COL);
  }
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  try {
    const q = query(collection(db, ORDERS_COL), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const list: Order[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orderCode: String(data.orderCode || d.id),
        userId: data.userId ? String(data.userId) : null,
        customerName: String(data.customerName || ''),
        customerPhone: String(data.customerPhone || ''),
        customerAddress: String(data.customerAddress || ''),
        shippingDetails: mapShippingDetails(data.shippingDetails),
        items: Array.isArray(data.items) ? data.items : [],
        totalAmount: Number(data.totalAmount || 0),
        status: (data.status as OrderStatus) || 'Pending',
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
    return list.sort((a, b) => extractMillis(b.createdAt) - extractMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ORDERS_COL);
  }
}

export async function updateOrderStatus(orderCode: string, status: OrderStatus): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, ORDERS_COL, orderCode), {
    status,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, TRACKING_COL, orderCode), {
    status,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_COL}/${orderCode}`);
  }
}

export async function deleteOrderRecord(orderCode: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, ORDERS_COL, orderCode));
  batch.delete(doc(db, TRACKING_COL, orderCode));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${ORDERS_COL}/${orderCode}`);
  }
}

export async function createCustomDesignRequest(input: {
  userId?: string | null;
  customerName: string;
  customerPhone: string;
  colors: string;
  description: string;
  budget: number;
  deliveryDate: string;
  referenceImage: string;
}): Promise<CustomDesignRequest> {
  const requestCode = generateDesignCode();
  const path = `${DESIGNS_COL}/${requestCode}`;
  const resolvedUserId = input.userId ?? null;
  try {
    await setDoc(doc(db, DESIGNS_COL, requestCode), {
      requestCode,
      userId: resolvedUserId,
      customerName: input.customerName.trim().slice(0, 120),
      customerPhone: input.customerPhone.trim().slice(0, 25),
      colors: input.colors.trim().slice(0, 240),
      description: input.description.trim().slice(0, 2000),
      budget: Math.max(1000, Math.min(500000, Number(input.budget))),
      deliveryDate: input.deliveryDate.trim().slice(0, 30),
      referenceImage: input.referenceImage.slice(0, 250000),
      status: 'New',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: requestCode,
      requestCode,
      userId: resolvedUserId,
      customerName: input.customerName.trim(),
      customerPhone: input.customerPhone.trim(),
      colors: input.colors.trim(),
      description: input.description.trim(),
      budget: Number(input.budget),
      deliveryDate: input.deliveryDate.trim(),
      referenceImage: input.referenceImage,
      status: 'New',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAllCustomDesigns(): Promise<CustomDesignRequest[]> {
  try {
    const q = query(collection(db, DESIGNS_COL), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        requestCode: String(data.requestCode || d.id),
        userId: data.userId ? String(data.userId) : null,
        customerName: String(data.customerName || ''),
        customerPhone: String(data.customerPhone || ''),
        colors: String(data.colors || ''),
        description: String(data.description || ''),
        budget: Number(data.budget || 0),
        deliveryDate: String(data.deliveryDate || ''),
        referenceImage: String(data.referenceImage || ''),
        status: (data.status as CustomDesignStatus) || 'New',
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, DESIGNS_COL);
  }
}

export async function fetchUserCustomDesigns(uid: string): Promise<CustomDesignRequest[]> {
  try {
    const q = query(collection(db, DESIGNS_COL), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const list: CustomDesignRequest[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        requestCode: String(data.requestCode || d.id),
        userId: data.userId ? String(data.userId) : null,
        customerName: String(data.customerName || ''),
        customerPhone: String(data.customerPhone || ''),
        colors: String(data.colors || ''),
        description: String(data.description || ''),
        budget: Number(data.budget || 0),
        deliveryDate: String(data.deliveryDate || ''),
        referenceImage: String(data.referenceImage || ''),
        status: (data.status as CustomDesignStatus) || 'New',
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
    return list.sort((a, b) => extractMillis(b.createdAt) - extractMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, DESIGNS_COL);
  }
}

export async function updateCustomDesignStatus(
  requestCode: string,
  status: CustomDesignStatus,
): Promise<void> {
  const path = `${DESIGNS_COL}/${requestCode}`;
  try {
    await updateDoc(doc(db, DESIGNS_COL, requestCode), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomDesign(requestCode: string): Promise<void> {
  const path = `${DESIGNS_COL}/${requestCode}`;
  try {
    await deleteDoc(doc(db, DESIGNS_COL, requestCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function mapReviewDoc(id: string, data: Record<string, unknown>): ProductReview {
  return {
    id,
    productId: String(data.productId || ''),
    userId: String(data.userId || ''),
    authorName: String(data.authorName || 'Patron'),
    authorPhoto: String(data.authorPhoto || ''),
    rating: Math.max(1, Math.min(5, Number(data.rating || 5))),
    title: String(data.title || ''),
    comment: String(data.comment || ''),
    verifiedBuyer: Boolean(data.verifiedBuyer),
    createdAt: data.createdAt,
  };
}

export async function fetchProductReviews(productId: string): Promise<ProductReview[]> {
  try {
    const q = query(collection(db, REVIEWS_COL), where('productId', '==', productId), limit(50));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapReviewDoc(d.id, d.data()));
    return list.sort((a, b) => extractMillis(b.createdAt) - extractMillis(a.createdAt));
  } catch (error) {
    console.warn('Unable to load reviews for product:', error);
    return [];
  }
}

export async function fetchReviewSummaries(): Promise<
  Record<string, { avg: number; count: number }>
> {
  try {
    const q = query(collection(db, REVIEWS_COL), limit(100));
    const snap = await getDocs(q);
    const buckets: Record<string, { sum: number; count: number }> = {};
    for (const d of snap.docs) {
      const data = d.data();
      const pid = String(data.productId || '');
      const rating = Math.max(1, Math.min(5, Number(data.rating || 5)));
      if (!pid) continue;
      if (!buckets[pid]) buckets[pid] = { sum: 0, count: 0 };
      buckets[pid].sum += rating;
      buckets[pid].count += 1;
    }
    const result: Record<string, { avg: number; count: number }> = {};
    for (const [pid, stats] of Object.entries(buckets)) {
      result[pid] = {
        avg: Number((stats.sum / stats.count).toFixed(1)),
        count: stats.count,
      };
    }
    return result;
  } catch {
    return {};
  }
}

export async function fetchAllReviews(): Promise<ProductReview[]> {
  try {
    const q = query(collection(db, REVIEWS_COL), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapReviewDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, REVIEWS_COL);
  }
}

export async function createProductReview(input: {
  productId: string;
  userId: string;
  authorName: string;
  authorPhoto: string;
  rating: number;
  title: string;
  comment: string;
}): Promise<ProductReview> {
  const reviewId = `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `${REVIEWS_COL}/${reviewId}`;
  const cleanName = input.authorName.trim().slice(0, 80) || 'Handloom Patron';
  const cleanTitle = input.title.trim().slice(0, 100);
  const cleanComment = input.comment.trim().slice(0, 1000);
  const cleanRating = Math.max(1, Math.min(5, Math.round(input.rating)));

  try {
    await setDoc(doc(db, REVIEWS_COL, reviewId), {
      productId: input.productId,
      userId: input.userId,
      authorName: cleanName.length >= 2 ? cleanName : 'Handloom Patron',
      authorPhoto: input.authorPhoto.slice(0, 500),
      rating: cleanRating,
      title: cleanTitle,
      comment: cleanComment,
      verifiedBuyer: true,
      createdAt: serverTimestamp(),
    });
    return {
      id: reviewId,
      productId: input.productId,
      userId: input.userId,
      authorName: cleanName,
      authorPhoto: input.authorPhoto,
      rating: cleanRating,
      title: cleanTitle,
      comment: cleanComment,
      verifiedBuyer: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteProductReview(reviewId: string): Promise<void> {
  const path = `${REVIEWS_COL}/${reviewId}`;
  try {
    await deleteDoc(doc(db, REVIEWS_COL, reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedInitialCatalogAndLayout(): Promise<number> {
  const existingSnap = await getDocs(query(collection(db, PRODUCTS_COL), limit(200)));
  const existingIds = new Set(existingSnap.docs.map((d) => d.id));
  const missingProducts = DEFAULT_SEED_PRODUCTS.filter((item) => !existingIds.has(item.id));

  if (missingProducts.length === 0) {
    return 0;
  }

  const batch = writeBatch(db);
  for (const item of missingProducts) {
    const itemPayload: Record<string, unknown> = {
      name: item.name,
      price: item.price,
      category: item.category,
      description: item.description,
      images: item.images,
      inStock: item.inStock,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (item.weaverName) itemPayload.weaverName = item.weaverName;
    if (item.weaverCluster) itemPayload.weaverCluster = item.weaverCluster;
    if (item.loomHours) itemPayload.loomHours = item.loomHours;
    batch.set(doc(db, PRODUCTS_COL, item.id), itemPayload);
  }

  if (existingSnap.empty) {
    batch.set(doc(db, SETTINGS_COL, HOME_LAYOUT_DOC), {
      curatedTitle: DEFAULT_HOME_LAYOUT.curatedTitle,
      curatedSubtitle: DEFAULT_HOME_LAYOUT.curatedSubtitle,
      curatedSlots: DEFAULT_HOME_LAYOUT.curatedSlots,
      newArrivalsTitle: DEFAULT_HOME_LAYOUT.newArrivalsTitle,
      newArrivalsSubtitle: DEFAULT_HOME_LAYOUT.newArrivalsSubtitle,
      newArrivalSlots: DEFAULT_HOME_LAYOUT.newArrivalSlots,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return missingProducts.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, PRODUCTS_COL);
  }
}

// ==========================================
// PRIVATE SAVED ADDRESS BOOK (Per User)
// ==========================================

function addressesCollection(uid: string) {
  return collection(db, 'users', uid, 'addresses');
}

function mapSavedAddressDoc(id: string, data: Record<string, unknown>): SavedAddress {
  const rawType = String(data.addressType || 'Home');
  const addressType: AddressType = rawType === 'Work' || rawType === 'Other' ? rawType : 'Home';
  return {
    id,
    userId: String(data.userId || ''),
    recipientName: String(data.recipientName || ''),
    phone: String(data.phone || ''),
    alternatePhone: typeof data.alternatePhone === 'string' && data.alternatePhone ? data.alternatePhone : undefined,
    houseNo: String(data.houseNo || ''),
    streetArea: String(data.streetArea || ''),
    landmark: typeof data.landmark === 'string' && data.landmark ? data.landmark : undefined,
    city: String(data.city || ''),
    state: String(data.state || ''),
    pincode: String(data.pincode || ''),
    addressType,
    deliveryNotes: typeof data.deliveryNotes === 'string' && data.deliveryNotes ? data.deliveryNotes : undefined,
    isDefault: Boolean(data.isDefault),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export async function fetchSavedAddresses(uid: string): Promise<SavedAddress[]> {
  try {
    const q = query(addressesCollection(uid), limit(20));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapSavedAddressDoc(d.id, d.data()));
    return list.sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      return extractMillis(b.updatedAt) - extractMillis(a.updatedAt);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/addresses`);
  }
}

export async function createSavedAddress(
  uid: string,
  details: ShippingDetails,
  makeDefault: boolean,
): Promise<SavedAddress> {
  const addressId = `addr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${uid}/addresses/${addressId}`;
  const cleanDetails = sanitizeShippingDetailsForWrite(details);

  try {
    const existingSnap = await getDocs(query(addressesCollection(uid), limit(20)));
    const shouldBeDefault = makeDefault || existingSnap.empty;

    const batch = writeBatch(db);
    if (shouldBeDefault) {
      for (const existingDoc of existingSnap.docs) {
        if (existingDoc.data().isDefault) {
          batch.update(existingDoc.ref, {
            isDefault: false,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    batch.set(doc(db, 'users', uid, 'addresses', addressId), {
      userId: uid,
      ...cleanDetails,
      isDefault: shouldBeDefault,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      id: addressId,
      userId: uid,
      recipientName: cleanDetails.recipientName,
      phone: cleanDetails.phone,
      alternatePhone: cleanDetails.alternatePhone,
      houseNo: cleanDetails.houseNo,
      streetArea: cleanDetails.streetArea,
      landmark: cleanDetails.landmark,
      city: cleanDetails.city,
      state: cleanDetails.state,
      pincode: cleanDetails.pincode,
      addressType: cleanDetails.addressType as AddressType,
      deliveryNotes: cleanDetails.deliveryNotes,
      isDefault: shouldBeDefault,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSavedAddress(
  uid: string,
  addressId: string,
  details: ShippingDetails,
  makeDefault: boolean,
): Promise<void> {
  const path = `users/${uid}/addresses/${addressId}`;
  const cleanDetails = sanitizeShippingDetailsForWrite(details);

  try {
    const batch = writeBatch(db);
    if (makeDefault) {
      const existingSnap = await getDocs(query(addressesCollection(uid), limit(20)));
      for (const existingDoc of existingSnap.docs) {
        if (existingDoc.id !== addressId && existingDoc.data().isDefault) {
          batch.update(existingDoc.ref, {
            isDefault: false,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    batch.update(doc(db, 'users', uid, 'addresses', addressId), {
      ...cleanDetails,
      alternatePhone: cleanDetails.alternatePhone || '',
      landmark: cleanDetails.landmark || '',
      deliveryNotes: cleanDetails.deliveryNotes || '',
      isDefault: makeDefault,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setDefaultSavedAddress(uid: string, addressId: string): Promise<void> {
  const path = `users/${uid}/addresses/${addressId}`;
  try {
    const existingSnap = await getDocs(query(addressesCollection(uid), limit(20)));
    const batch = writeBatch(db);
    for (const existingDoc of existingSnap.docs) {
      const nextDefault = existingDoc.id === addressId;
      if (Boolean(existingDoc.data().isDefault) !== nextDefault) {
        batch.update(existingDoc.ref, {
          isDefault: nextDefault,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSavedAddress(uid: string, addressId: string): Promise<void> {
  const path = `users/${uid}/addresses/${addressId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

