export const PRODUCT_CATEGORIES = [
  'Sarees',
  'Plain Cloth',
  'Shawls',
  'Dhoti & Pancha',
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Weaving',
  'Shipped',
  'Delivered',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const CUSTOM_DESIGN_STATUSES = [
  'New',
  'Contacted',
  'In Loom',
  'Completed',
] as const;

export type CustomDesignStatus = (typeof CUSTOM_DESIGN_STATUSES)[number];

export interface Product {
  id: string;
  name: string;
  price: number;
  category: ProductCategory;
  description: string;
  images: string[];
  inStock: boolean;
  weaverName?: string;
  weaverCluster?: string;
  loomHours?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  authorPhoto: string;
  rating: number;
  title: string;
  comment: string;
  verifiedBuyer: boolean;
  createdAt?: unknown;
}

export interface CuratedSlot {
  id: number;
  name: string;
  targetCategory: ProductCategory | 'All';
  image: string;
}

export interface NewArrivalSlot {
  id: number;
  name: string;
  targetProductId: string;
  image: string;
}

export interface HomeLayout {
  curatedTitle: string;
  curatedSubtitle: string;
  curatedSlots: CuratedSlot[];
  newArrivalsTitle: string;
  newArrivalsSubtitle: string;
  newArrivalSlots: NewArrivalSlot[];
  updatedAt?: unknown;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

export const ADDRESS_TYPES = ['Home', 'Work', 'Other'] as const;

export type AddressType = (typeof ADDRESS_TYPES)[number];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;

export interface ShippingDetails {
  recipientName: string;
  phone: string;
  alternatePhone?: string;
  houseNo: string;
  streetArea: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  addressType: AddressType;
  deliveryNotes?: string;
}

export interface SavedAddress extends ShippingDetails {
  id: string;
  userId: string;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export function formatShippingAddress(details: ShippingDetails): string {
  const line1 = [details.houseNo.trim(), details.streetArea.trim()].filter(Boolean).join(', ');
  const landmarkPart = details.landmark?.trim() ? `Near ${details.landmark.trim()}` : '';
  const cityState = [details.city.trim(), details.state.trim()].filter(Boolean).join(', ');
  const location = details.pincode.trim() ? `${cityState} - ${details.pincode.trim()}` : cityState;
  const notePart = details.deliveryNotes?.trim() ? `Note: ${details.deliveryNotes.trim()}` : '';
  return [line1, landmarkPart, location, notePart].filter(Boolean).join(', ');
}

export interface Order {
  id: string;
  orderCode: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  shippingDetails?: ShippingDetails;
  items: OrderItemSnapshot[];
  totalAmount: number;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderTracking {
  orderCode: string;
  phoneLast4: string;
  status: OrderStatus;
  itemCount: number;
  totalAmount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomDesignRequest {
  id: string;
  requestCode: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  colors: string;
  description: string;
  budget: number;
  deliveryDate: string;
  referenceImage: string;
  status: CustomDesignStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export function normalizeCategory(rawCategory?: string): ProductCategory {
  if (!rawCategory) return 'Sarees';
  const trimmed = rawCategory.trim();
  if (trimmed === 'Dhoti Pancha' || trimmed === 'Dhothi & Pancha' || trimmed === 'Dhoti & Pancha') {
    return 'Dhoti & Pancha';
  }
  if (trimmed === 'Plain Cloth' || trimmed === 'Shawls' || trimmed === 'Sarees') {
    return trimmed;
  }
  return 'Sarees';
}

export function getWeaverAttribution(product: Product): {
  weaverName: string;
  weaverCluster: string;
  loomHours: number;
} {
  const defaultHoursByCat: Record<ProductCategory, number> = {
    Sarees: 48,
    'Plain Cloth': 24,
    Shawls: 20,
    'Dhoti & Pancha': 32,
  };
  return {
    weaverName: product.weaverName?.trim() || 'Master Weaver Sambaiah & Family',
    weaverCluster: product.weaverCluster?.trim() || 'Mahadevpur Cluster, Telangana',
    loomHours:
      product.loomHours && product.loomHours >= 1
        ? product.loomHours
        : defaultHoursByCat[product.category] || 36,
  };
}
