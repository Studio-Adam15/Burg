export type OrderStatus =
  | 'New'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready'
  | 'Completed'
  | 'Cancelled';

export type FulfillmentType = 'pickup' | 'delivery';

export type ReviewStatus = 'needs_review' | 'verified' | 'approved';

export interface ProductOption {
  id: string;
  label: string;
  labelAr?: string;
  price: number;
}

export interface ProductExtra {
  id: string;
  label: string;
  labelAr?: string;
  price: number;
}

export interface Product {
  id: string;
  name: string;
  nameAr?: string;
  categoryId: string;
  description?: string;
  price: number;
  mealPrice?: number;
  priceLabel?: string;
  mealLabel?: string;
  options?: ProductOption[];
  extras?: ProductExtra[];
  imageUrl?: string;
  available: boolean;
  featured: boolean;
  reviewStatus?: ReviewStatus;
  sourcePage?: string;
  availabilityNote?: string;
  sortOrder: number;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  nameAr?: string;
  sortOrder: number;
  active: boolean;
}

export interface MenuSheet {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  sortOrder: number;
  active: boolean;
  updatedAt?: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  variantLabel?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  imageUrl?: string;
}

export interface DeliveryDetails {
  building?: string;
  street?: string;
  floor?: string;
  apartment?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress?: string;
  deliveryDetails?: DeliveryDetails;
  latitude?: number;
  longitude?: number;
  mapLocationUrl?: string;
  notes?: string;
  items: OrderItem[];
  subtotal: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantSettings {
  name: string;
  tagline?: string;
  storyHeadline?: string;
  storyBody?: string;
  phone?: string;
  address?: string;
  branchName?: string;
  openingHours?: string;
  mapsUrl?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  logoUrl?: string;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  updatedAt?: string;
}

export interface AdminUser {
  uid: string;
  email: string;
  role: 'admin';
  createdAt?: string;
}

export interface CartItem {
  cartKey: string;
  productId: string;
  name: string;
  nameAr?: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
}
