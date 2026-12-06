import {
  collection,
  deleteDoc,
  doc,
  DocumentSnapshot,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  DEFAULT_RESTAURANT_SETTINGS,
  OFFICIAL_CATEGORIES,
  OFFICIAL_MENU_SHEETS,
  OFFICIAL_PRODUCTS_FROM_SHEETS,
} from '../data/verifiedBurgerizzData';
import { db, handleFirestoreError, OperationType, storage } from '../firebase';
import {
  Category,
  DeliveryDetails,
  MenuSheet,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  RestaurantSettings,
} from '../types/burgerizz';

const SETTINGS_DOC_ID = 'restaurant';

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function sanitizeId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `item-${Date.now()}`;
}

export async function fetchRestaurantSettings(): Promise<RestaurantSettings | null> {
  const path = `settings/${SETTINGS_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, 'settings', SETTINGS_DOC_ID));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      name: String(d.name ?? DEFAULT_RESTAURANT_SETTINGS.name),
      tagline: d.tagline ? String(d.tagline) : undefined,
      storyHeadline: d.storyHeadline ? String(d.storyHeadline) : undefined,
      storyBody: d.storyBody ? String(d.storyBody) : undefined,
      phone: d.phone ? String(d.phone) : undefined,
      address: d.address ? String(d.address) : undefined,
      branchName: d.branchName ? String(d.branchName) : undefined,
      openingHours: d.openingHours ? String(d.openingHours) : undefined,
      mapsUrl: d.mapsUrl ? String(d.mapsUrl) : undefined,
      instagramUrl: d.instagramUrl ? String(d.instagramUrl) : undefined,
      facebookUrl: d.facebookUrl ? String(d.facebookUrl) : undefined,
      logoUrl: d.logoUrl ? String(d.logoUrl) : undefined,
      pickupEnabled: Boolean(d.pickupEnabled ?? true),
      deliveryEnabled: Boolean(d.deliveryEnabled ?? true),
      updatedAt: tsToIso(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveRestaurantSettings(
  settings: RestaurantSettings
): Promise<void> {
  const path = `settings/${SETTINGS_DOC_ID}`;
  try {
    const payload: Record<string, unknown> = {
      name: settings.name.trim().slice(0, 100) || 'BURGERIZZ',
      pickupEnabled: Boolean(settings.pickupEnabled),
      deliveryEnabled: Boolean(settings.deliveryEnabled),
      updatedAt: serverTimestamp(),
    };
    const optionalFields: Array<[keyof RestaurantSettings, number]> = [
      ['tagline', 200],
      ['storyHeadline', 160],
      ['storyBody', 1500],
      ['phone', 40],
      ['address', 250],
      ['branchName', 120],
      ['openingHours', 250],
      ['mapsUrl', 500],
      ['instagramUrl', 300],
      ['facebookUrl', 300],
      ['logoUrl', 500],
    ];
    for (const [key, max] of optionalFields) {
      const val = settings[key];
      if (typeof val === 'string' && val.trim().length > 0) {
        payload[key] = val.trim().slice(0, max);
      }
    }
    await setDoc(doc(db, 'settings', SETTINGS_DOC_ID), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        name: String(d.name ?? ''),
        nameAr: d.nameAr ? String(d.nameAr) : undefined,
        sortOrder: Number(d.sortOrder ?? 0),
        active: Boolean(d.active ?? true),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCategory(category: Category): Promise<string> {
  const id = sanitizeId(category.id || category.name);
  const path = `categories/${id}`;
  try {
    const payload: Record<string, unknown> = {
      name: category.name.trim().slice(0, 80),
      sortOrder: Math.max(0, Math.min(10000, Number(category.sortOrder) || 0)),
      active: Boolean(category.active),
    };
    if (category.nameAr && category.nameAr.trim()) {
      payload.nameAr = category.nameAr.trim().slice(0, 80);
    }
    await setDoc(doc(db, 'categories', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCategoryDoc(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, 'products'), orderBy('sortOrder', 'asc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        name: String(d.name ?? ''),
        nameAr: d.nameAr ? String(d.nameAr) : undefined,
        categoryId: String(d.categoryId ?? 'beef-burgers'),
        description: d.description ? String(d.description) : undefined,
        price: Number(d.price ?? 0),
        mealPrice: typeof d.mealPrice === 'number' ? d.mealPrice : undefined,
        priceLabel: d.priceLabel ? String(d.priceLabel) : undefined,
        mealLabel: d.mealLabel ? String(d.mealLabel) : undefined,
        options: Array.isArray(d.options) ? d.options : undefined,
        extras: Array.isArray(d.extras) ? d.extras : undefined,
        imageUrl: d.imageUrl ? String(d.imageUrl) : undefined,
        available: Boolean(d.available ?? true),
        featured: Boolean(d.featured ?? false),
        reviewStatus:
          d.reviewStatus === 'needs_review' ||
          d.reviewStatus === 'verified' ||
          d.reviewStatus === 'approved'
            ? d.reviewStatus
            : 'approved',
        sourcePage: d.sourcePage ? String(d.sourcePage) : undefined,
        availabilityNote: d.availabilityNote ? String(d.availabilityNote) : undefined,
        sortOrder: Number(d.sortOrder ?? 0),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveProduct(product: Product): Promise<string> {
  const id = sanitizeId(product.id || product.name);
  const path = `products/${id}`;
  try {
    const payload: Record<string, unknown> = {
      name: product.name.trim().slice(0, 120),
      categoryId: sanitizeId(product.categoryId),
      price: Math.max(0, Math.min(500, Number(product.price) || 0)),
      available: Boolean(product.available),
      featured: Boolean(product.featured),
      reviewStatus: product.reviewStatus || 'approved',
      sortOrder: Math.max(0, Math.min(10000, Number(product.sortOrder) || 0)),
      updatedAt: serverTimestamp(),
    };
    if (product.nameAr && product.nameAr.trim()) {
      payload.nameAr = product.nameAr.trim().slice(0, 120);
    }
    if (product.description && product.description.trim()) {
      payload.description = product.description.trim().slice(0, 500);
    }
    if (typeof product.mealPrice === 'number' && !Number.isNaN(product.mealPrice) && product.mealPrice > 0) {
      payload.mealPrice = Math.max(0, Math.min(500, product.mealPrice));
    }
    if (product.priceLabel && product.priceLabel.trim()) {
      payload.priceLabel = product.priceLabel.trim().slice(0, 40);
    }
    if (product.mealLabel && product.mealLabel.trim()) {
      payload.mealLabel = product.mealLabel.trim().slice(0, 40);
    }
    if (Array.isArray(product.options) && product.options.length > 0) {
      payload.options = product.options.slice(0, 20).map((opt) => ({
        id: sanitizeId(opt.id || opt.label),
        label: String(opt.label).trim().slice(0, 60),
        ...(opt.labelAr ? { labelAr: String(opt.labelAr).trim().slice(0, 60) } : {}),
        price: Math.max(0, Math.min(500, Number(opt.price) || 0)),
      }));
    }
    if (Array.isArray(product.extras) && product.extras.length > 0) {
      payload.extras = product.extras.slice(0, 20).map((ex) => ({
        id: sanitizeId(ex.id || ex.label),
        label: String(ex.label).trim().slice(0, 60),
        ...(ex.labelAr ? { labelAr: String(ex.labelAr).trim().slice(0, 60) } : {}),
        price: Math.max(0, Math.min(500, Number(ex.price) || 0)),
      }));
    }
    if (product.imageUrl && product.imageUrl.trim()) {
      payload.imageUrl = product.imageUrl.trim().slice(0, 1000);
    }
    if (product.sourcePage && product.sourcePage.trim()) {
      payload.sourcePage = product.sourcePage.trim().slice(0, 16);
    }
    if (product.availabilityNote && product.availabilityNote.trim()) {
      payload.availabilityNote = product.availabilityNote.trim().slice(0, 120);
    }
    await setDoc(doc(db, 'products', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteProductDoc(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchMenuSheets(): Promise<MenuSheet[]> {
  const path = 'menuSheets';
  try {
    const q = query(collection(db, 'menuSheets'), orderBy('sortOrder', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        title: String(d.title ?? ''),
        category: String(d.category ?? 'Menu'),
        imageUrl: String(d.imageUrl ?? ''),
        sortOrder: Number(d.sortOrder ?? 0),
        active: Boolean(d.active ?? true),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveMenuSheet(sheet: MenuSheet): Promise<string> {
  const id = sanitizeId(sheet.id || sheet.title);
  const path = `menuSheets/${id}`;
  try {
    await setDoc(doc(db, 'menuSheets', id), {
      title: sheet.title.trim().slice(0, 120),
      category: sheet.category.trim().slice(0, 80),
      imageUrl: sheet.imageUrl.trim().slice(0, 1000),
      sortOrder: Math.max(0, Math.min(1000, Number(sheet.sortOrder) || 0)),
      active: Boolean(sheet.active),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteMenuSheetDoc(sheetId: string): Promise<void> {
  const path = `menuSheets/${sheetId}`;
  try {
    await deleteDoc(doc(db, 'menuSheets', sheetId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export interface CreateOrderPayload {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType: 'pickup' | 'delivery';
  deliveryAddress?: string;
  deliveryDetails?: DeliveryDetails;
  latitude?: number;
  longitude?: number;
  mapLocationUrl?: string;
  notes?: string;
  items: OrderItem[];
  subtotal: number;
  total: number;
}

function mapOrderDoc(docSnap: DocumentSnapshot): Order {
  const d = docSnap.data() || {};
  const rawDetails = d.deliveryDetails as Record<string, unknown> | undefined;
  let deliveryDetails: DeliveryDetails | undefined;
  if (rawDetails && typeof rawDetails === 'object') {
    const cleaned: DeliveryDetails = {};
    if (typeof rawDetails.building === 'string' && rawDetails.building.trim()) {
      cleaned.building = rawDetails.building;
    }
    if (typeof rawDetails.street === 'string' && rawDetails.street.trim()) {
      cleaned.street = rawDetails.street;
    }
    if (typeof rawDetails.floor === 'string' && rawDetails.floor.trim()) {
      cleaned.floor = rawDetails.floor;
    }
    if (typeof rawDetails.apartment === 'string' && rawDetails.apartment.trim()) {
      cleaned.apartment = rawDetails.apartment;
    }
    if (Object.keys(cleaned).length > 0) {
      deliveryDetails = cleaned;
    }
  }

  return {
    id: docSnap.id,
    orderNumber: String(d.orderNumber ?? docSnap.id),
    customerName: String(d.customerName ?? ''),
    customerPhone: String(d.customerPhone ?? ''),
    fulfillmentType: d.fulfillmentType === 'delivery' ? 'delivery' : 'pickup',
    deliveryAddress: d.deliveryAddress ? String(d.deliveryAddress) : undefined,
    deliveryDetails,
    latitude: typeof d.latitude === 'number' ? d.latitude : undefined,
    longitude: typeof d.longitude === 'number' ? d.longitude : undefined,
    mapLocationUrl: d.mapLocationUrl ? String(d.mapLocationUrl) : undefined,
    notes: d.notes ? String(d.notes) : undefined,
    items: Array.isArray(d.items) ? (d.items as OrderItem[]) : [],
    subtotal: Number(d.subtotal ?? 0),
    total: Number(d.total ?? 0),
    status: (d.status as OrderStatus) ?? 'New',
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
}

export async function submitOrder(payload: CreateOrderPayload): Promise<string> {
  const orderId = sanitizeId(`${payload.orderNumber}-${Date.now().toString(36)}`);
  const path = `orders/${orderId}`;
  try {
    const cleanItems = payload.items.slice(0, 30).map((item) => {
      const obj: Record<string, unknown> = {
        productId: sanitizeId(item.productId),
        name: item.name.trim().slice(0, 160),
        unitPrice: Math.round(item.unitPrice * 100) / 100,
        quantity: Math.max(1, Math.min(50, Math.floor(item.quantity))),
        lineTotal: Math.round(item.lineTotal * 100) / 100,
      };
      if (item.variantLabel && item.variantLabel.trim()) {
        obj.variantLabel = item.variantLabel.trim().slice(0, 60);
      }
      if (item.imageUrl && item.imageUrl.trim()) {
        obj.imageUrl = item.imageUrl.trim().slice(0, 1000);
      }
      return obj;
    });

    const docData: Record<string, unknown> = {
      orderNumber: payload.orderNumber.toUpperCase().slice(0, 32),
      customerName: payload.customerName.trim().slice(0, 100),
      customerPhone: payload.customerPhone.trim().slice(0, 30),
      fulfillmentType: payload.fulfillmentType,
      items: cleanItems,
      subtotal: Math.round(payload.subtotal * 100) / 100,
      total: Math.round(payload.total * 100) / 100,
      status: 'New',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (payload.fulfillmentType === 'delivery') {
      if (payload.deliveryAddress && payload.deliveryAddress.trim()) {
        docData.deliveryAddress = payload.deliveryAddress.trim().slice(0, 300);
      }
      if (payload.deliveryDetails) {
        const cleanDetails: Record<string, string> = {};
        if (payload.deliveryDetails.building?.trim()) {
          cleanDetails.building = payload.deliveryDetails.building.trim().slice(0, 100);
        }
        if (payload.deliveryDetails.street?.trim()) {
          cleanDetails.street = payload.deliveryDetails.street.trim().slice(0, 150);
        }
        if (payload.deliveryDetails.floor?.trim()) {
          cleanDetails.floor = payload.deliveryDetails.floor.trim().slice(0, 40);
        }
        if (payload.deliveryDetails.apartment?.trim()) {
          cleanDetails.apartment = payload.deliveryDetails.apartment.trim().slice(0, 40);
        }
        if (Object.keys(cleanDetails).length > 0) {
          docData.deliveryDetails = cleanDetails;
        }
      }
      if (
        typeof payload.latitude === 'number' &&
        Number.isFinite(payload.latitude) &&
        typeof payload.longitude === 'number' &&
        Number.isFinite(payload.longitude)
      ) {
        docData.latitude = Math.round(payload.latitude * 1000000) / 1000000;
        docData.longitude = Math.round(payload.longitude * 1000000) / 1000000;
        docData.mapLocationUrl = (
          payload.mapLocationUrl ||
          `https://www.google.com/maps?q=${docData.latitude},${docData.longitude}`
        ).slice(0, 500);
      }
    }

    if (payload.notes && payload.notes.trim()) {
      docData.notes = payload.notes.trim().slice(0, 500);
    }

    await setDoc(doc(db, 'orders', orderId), docData);
    return orderId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchOrders(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map(mapOrderDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export function subscribeToOrders(
  onUpdate: (orders: Order[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map(mapOrderDoc));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  notes?: string
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const patch: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (typeof notes === 'string') {
      patch.notes = notes.trim().slice(0, 500);
    }
    await updateDoc(doc(db, 'orders', orderId), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function importOfficialCatalogToFirestore(): Promise<{
  categoriesCount: number;
  sheetsCount: number;
  productsCount: number;
}> {
  const batch = writeBatch(db);

  for (const cat of OFFICIAL_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.id), {
      name: cat.name,
      nameAr: cat.nameAr,
      sortOrder: cat.sortOrder,
      active: cat.active,
    });
  }

  for (const sheet of OFFICIAL_MENU_SHEETS) {
    batch.set(doc(db, 'menuSheets', sheet.id), {
      title: sheet.title,
      category: sheet.category,
      imageUrl: sheet.imageUrl,
      sortOrder: sheet.sortOrder,
      active: sheet.active,
      updatedAt: serverTimestamp(),
    });
  }

  for (const prod of OFFICIAL_PRODUCTS_FROM_SHEETS) {
    const payload: Record<string, unknown> = {
      name: prod.name,
      categoryId: prod.categoryId,
      price: prod.price,
      available: prod.available,
      featured: prod.featured,
      reviewStatus: prod.reviewStatus || 'approved',
      sortOrder: prod.sortOrder,
      updatedAt: serverTimestamp(),
    };
    if (prod.nameAr) payload.nameAr = prod.nameAr;
    if (prod.description) payload.description = prod.description;
    if (typeof prod.mealPrice === 'number') payload.mealPrice = prod.mealPrice;
    if (prod.priceLabel) payload.priceLabel = prod.priceLabel;
    if (prod.mealLabel) payload.mealLabel = prod.mealLabel;
    if (Array.isArray(prod.options) && prod.options.length > 0) {
      payload.options = prod.options;
    }
    if (Array.isArray(prod.extras) && prod.extras.length > 0) {
      payload.extras = prod.extras;
    }
    if (prod.imageUrl) payload.imageUrl = prod.imageUrl;
    if (prod.sourcePage) payload.sourcePage = prod.sourcePage;
    if (prod.availabilityNote) payload.availabilityNote = prod.availabilityNote;
    batch.set(doc(db, 'products', prod.id), payload);
  }

  batch.set(doc(db, 'settings', SETTINGS_DOC_ID), {
    name: DEFAULT_RESTAURANT_SETTINGS.name,
    tagline: DEFAULT_RESTAURANT_SETTINGS.tagline,
    storyHeadline: DEFAULT_RESTAURANT_SETTINGS.storyHeadline,
    storyBody: DEFAULT_RESTAURANT_SETTINGS.storyBody,
    phone: DEFAULT_RESTAURANT_SETTINGS.phone,
    address: DEFAULT_RESTAURANT_SETTINGS.address,
    branchName: DEFAULT_RESTAURANT_SETTINGS.branchName,
    mapsUrl: DEFAULT_RESTAURANT_SETTINGS.mapsUrl,
    logoUrl: DEFAULT_RESTAURANT_SETTINGS.logoUrl,
    pickupEnabled: DEFAULT_RESTAURANT_SETTINGS.pickupEnabled,
    deliveryEnabled: DEFAULT_RESTAURANT_SETTINGS.deliveryEnabled,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      categoriesCount: OFFICIAL_CATEGORIES.length,
      sheetsCount: OFFICIAL_MENU_SHEETS.length,
      productsCount: OFFICIAL_PRODUCTS_FROM_SHEETS.length,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch-import');
  }
}

export async function uploadBurgerizzAsset(
  file: File,
  folder: 'products' | 'menu-sheets'
): Promise<string> {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please upload a JPG, JPEG, PNG, or WEBP image.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image must be 10 MB or smaller.');
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '-').toLowerCase();
  const storageRef = ref(storage, `burgerizz/${folder}/${Date.now()}-${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}
