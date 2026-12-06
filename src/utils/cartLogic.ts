import {
  CartItem,
  FulfillmentType,
  Order,
  Product,
  ProductExtra,
  ProductOption,
} from '../types/burgerizz';

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  total: number;
}

export interface OrderFormInput {
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress: string;
  latitude?: number | null;
  longitude?: number | null;
  locationConfirmed?: boolean;
  notes: string;
}

export interface OrderValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof OrderFormInput | 'cart' | 'location', string>>;
}

export interface DashboardMetrics {
  totalOrders: number;
  newOrders: number;
  activeOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  revenueJod: number;
}

export function buildCartKey(productId: string, variantLabel: string): string {
  return `${productId}::${variantLabel.trim().toLowerCase()}`;
}

export function addConfiguredProductToCart(
  cart: CartItem[],
  product: Product,
  selectedOption?: ProductOption | null,
  selectedExtras: ProductExtra[] = [],
  quantity: number = 1
): CartItem[] {
  const baseLabel =
    selectedOption?.label || product.priceLabel || 'Regular';
  const basePrice =
    typeof selectedOption?.price === 'number'
      ? Number(selectedOption.price)
      : Number(product.price);

  const sortedExtras = [...selectedExtras].sort((a, b) =>
    a.id.localeCompare(b.id)
  );
  const extrasTotal = sortedExtras.reduce(
    (sum, ex) => sum + Number(ex.price || 0),
    0
  );
  const variantLabel =
    sortedExtras.length > 0
      ? `${baseLabel} + ${sortedExtras.map((e) => e.label).join(', ')}`
      : baseLabel;

  const unitPrice = Math.round((basePrice + extrasTotal) * 100) / 100;
  const safeQty = Math.max(1, Math.min(50, Math.floor(quantity)));
  const cartKey = buildCartKey(product.id, variantLabel);
  const existingIndex = cart.findIndex((item) => item.cartKey === cartKey);

  if (existingIndex === -1) {
    return [
      ...cart,
      {
        cartKey,
        productId: product.id,
        name: product.name,
        nameAr: product.nameAr,
        variantLabel,
        unitPrice,
        quantity: safeQty,
        imageUrl: product.imageUrl,
      },
    ];
  }

  return cart.map((item, idx) =>
    idx === existingIndex
      ? { ...item, quantity: Math.min(50, item.quantity + safeQty) }
      : item
  );
}

export function addProductToCart(
  cart: CartItem[],
  product: Product,
  useMealVariant: boolean = false,
  quantity: number = 1
): CartItem[] {
  const hasMeal = typeof product.mealPrice === 'number' && product.mealPrice > 0;
  const option: ProductOption = useMealVariant && hasMeal
    ? {
        id: 'meal',
        label: product.mealLabel || 'Meal',
        price: Number(product.mealPrice),
      }
    : {
        id: 'base',
        label: product.priceLabel || 'Regular',
        price: Number(product.price),
      };
  return addConfiguredProductToCart(cart, product, option, [], quantity);
}

export function updateCartItemQuantity(
  cart: CartItem[],
  cartKey: string,
  delta: number
): CartItem[] {
  return cart
    .map((item) =>
      item.cartKey === cartKey
        ? { ...item, quantity: Math.min(50, item.quantity + delta) }
        : item
    )
    .filter((item) => item.quantity > 0);
}

export function removeCartItem(cart: CartItem[], cartKey: string): CartItem[] {
  return cart.filter((item) => item.cartKey !== cartKey);
}

export function calculateCartTotals(cart: CartItem[]): CartTotals {
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const rawSubtotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const subtotal = Math.round(rawSubtotal * 100) / 100;
  return {
    itemCount,
    subtotal,
    total: subtotal,
  };
}

export function formatJod(amount: number): string {
  return `${amount.toFixed(2)} JOD`;
}

export function generateOrderNumber(): string {
  const timePart = Date.now().toString(36).toUpperCase().slice(-5);
  const randPart = Math.floor(100 + Math.random() * 900);
  return `BGZ-${timePart}-${randPart}`;
}

export function isValidCoordinatePair(
  lat: number | null | undefined,
  lng: number | null | undefined
): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function validateOrderSubmission(
  cart: CartItem[],
  form: OrderFormInput
): OrderValidationResult {
  const errors: Partial<Record<keyof OrderFormInput | 'cart' | 'location', string>> = {};

  if (cart.length === 0) {
    errors.cart = 'Add at least one item to your order before submitting.';
  }

  const trimmedName = form.customerName.trim();
  if (trimmedName.length < 2) {
    errors.customerName = 'Please enter your full name (at least 2 characters).';
  } else if (trimmedName.length > 100) {
    errors.customerName = 'Name must be 100 characters or fewer.';
  }

  const trimmedPhone = form.customerPhone.trim();
  const digitsOnly = trimmedPhone.replace(/[^0-9]/g, '');
  if (digitsOnly.length < 7 || trimmedPhone.length > 30) {
    errors.customerPhone = 'Please enter a valid phone number (at least 7 digits).';
  }

  if (form.fulfillmentType === 'delivery') {
    const trimmedAddress = form.deliveryAddress.trim();
    if (trimmedAddress.length < 5) {
      errors.deliveryAddress = 'Please enter a complete street/building delivery address.';
    } else if (trimmedAddress.length > 300) {
      errors.deliveryAddress = 'Delivery address must be 300 characters or fewer.';
    }

    if (!isValidCoordinatePair(form.latitude, form.longitude) || !form.locationConfirmed) {
      errors.location = 'Please pin and confirm your delivery location on the map before ordering.';
    }
  }

  if (form.notes.trim().length > 500) {
    errors.notes = 'Order notes must be 500 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function filterPublicApprovedProducts(products: Product[]): Product[] {
  return products.filter(
    (p) => p.available && p.reviewStatus === 'approved'
  );
}

export function filterProducts(
  products: Product[],
  categoryId: string,
  searchQuery: string = ''
): Product[] {
  const q = searchQuery.trim().toLowerCase();
  return products.filter((p) => {
    const catMatch = categoryId === 'all' || p.categoryId === categoryId;
    if (!catMatch) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.nameAr && p.nameAr.toLowerCase().includes(q)) ||
      (p.description && p.description.toLowerCase().includes(q))
    );
  });
}

export function computeDashboardMetrics(orders: Order[]): DashboardMetrics {
  let newOrders = 0;
  let activeOrders = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;
  let revenueJod = 0;

  for (const order of orders) {
    if (order.status === 'New') newOrders++;
    if (order.status === 'Confirmed' || order.status === 'Preparing' || order.status === 'Ready') {
      activeOrders++;
    }
    if (order.status === 'Completed') completedOrders++;
    if (order.status === 'Cancelled') cancelledOrders++;
    if (order.status !== 'Cancelled') {
      revenueJod += Number(order.total || 0);
    }
  }

  return {
    totalOrders: orders.length,
    newOrders,
    activeOrders,
    completedOrders,
    cancelledOrders,
    revenueJod: Math.round(revenueJod * 100) / 100,
  };
}

export function sanitizePhoneForWhatsApp(rawPhone: string): string {
  const digits = rawPhone.replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    return digits.slice(2);
  }
  if (digits.startsWith('0') && digits.length === 10) {
    return `962${digits.slice(1)}`;
  }
  return digits;
}

export function buildDefaultOrderWhatsAppMessage(orderNumber: string): string {
  return `Hello! This is BURGERIZZ regarding your order #${orderNumber}. We are contacting you to confirm your order.`;
}

export function buildOrderWhatsAppUrl(phone: string, message: string): string {
  const waDigits = sanitizePhoneForWhatsApp(phone);
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${waDigits}?text=${encoded}`;
}

export function buildGoogleMapsPinUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

export function formatOrderClipboardText(order: Order): string {
  const lines: string[] = [
    `Order: #${order.orderNumber}`,
    `Customer: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Type: ${order.fulfillmentType.toUpperCase()}`,
  ];
  if (order.deliveryAddress) {
    lines.push(`Address: ${order.deliveryAddress}`);
  }
  if (order.deliveryDetails) {
    const parts = [
      order.deliveryDetails.street && `Street: ${order.deliveryDetails.street}`,
      order.deliveryDetails.building && `Building: ${order.deliveryDetails.building}`,
      order.deliveryDetails.floor && `Floor: ${order.deliveryDetails.floor}`,
      order.deliveryDetails.apartment && `Apt: ${order.deliveryDetails.apartment}`,
    ].filter(Boolean);
    if (parts.length > 0) {
      lines.push(`Details: ${parts.join(', ')}`);
    }
  }
  if (isValidCoordinatePair(order.latitude, order.longitude)) {
    const url =
      order.mapLocationUrl ||
      buildGoogleMapsPinUrl(order.latitude!, order.longitude!);
    lines.push(`Coordinates: ${order.latitude}, ${order.longitude}`);
    lines.push(`Google Maps: ${url}`);
  }
  if (order.notes) {
    lines.push(`Instructions: ${order.notes}`);
  }
  lines.push(`Total: ${formatJod(order.total)}`);
  return lines.join('\n');
}
