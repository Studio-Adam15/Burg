import test from 'node:test';
import assert from 'node:assert/strict';
import { OFFICIAL_PRODUCTS_FROM_SHEETS } from '../data/verifiedBurgerizzData';
import {
  addConfiguredProductToCart,
  addProductToCart,
  buildDefaultOrderWhatsAppMessage,
  buildGoogleMapsPinUrl,
  buildOrderWhatsAppUrl,
  calculateCartTotals,
  computeDashboardMetrics,
  filterProducts,
  filterPublicApprovedProducts,
  formatJod,
  formatOrderClipboardText,
  generateOrderNumber,
  removeCartItem,
  sanitizePhoneForWhatsApp,
  updateCartItemQuantity,
  validateOrderSubmission,
} from './cartLogic';
import { Order } from '../types/burgerizz';

test('addProductToCart distinguishes regular/sandwich and meal variants accurately', () => {
  const classic = OFFICIAL_PRODUCTS_FROM_SHEETS.find((p) => p.id === 'burgerizz-classic')!;
  let cart = addProductToCart([], classic, false, 1); // 3.50
  assert.equal(cart.length, 1);
  assert.equal(cart[0].unitPrice, 3.5);
  assert.equal(cart[0].variantLabel, 'Sandwich');

  cart = addProductToCart(cart, classic, true, 2); // 4.95 x 2
  assert.equal(cart.length, 2);
  assert.equal(cart[1].unitPrice, 4.95);
  assert.equal(cart[1].variantLabel, 'Meal');

  // Merging matching variant increments quantity
  cart = addProductToCart(cart, classic, false, 1);
  assert.equal(cart[0].quantity, 2);
});

test('updateCartItemQuantity and removeCartItem maintain clean state', () => {
  const fries = OFFICIAL_PRODUCTS_FROM_SHEETS.find((p) => p.id === 'curly-fries')!;
  let cart = addProductToCart([], fries, false, 2);
  const key = cart[0].cartKey;

  cart = updateCartItemQuantity(cart, key, 1);
  assert.equal(cart[0].quantity, 3);

  cart = updateCartItemQuantity(cart, key, -3);
  assert.equal(cart.length, 0);

  cart = addProductToCart([], fries, false, 1);
  cart = removeCartItem(cart, cart[0].cartKey);
  assert.equal(cart.length, 0);
});

test('calculateCartTotals computes accurate JOD totals', () => {
  const classic = OFFICIAL_PRODUCTS_FROM_SHEETS.find((p) => p.id === 'burgerizz-classic')!; // 3.50 / 4.95
  const softDrink = OFFICIAL_PRODUCTS_FROM_SHEETS.find((p) => p.id === 'soft-drinks')!; // 0.50

  let cart = addProductToCart([], classic, true, 2); // 9.90
  cart = addProductToCart(cart, softDrink, false, 3); // 1.50

  const totals = calculateCartTotals(cart);
  assert.equal(totals.itemCount, 5);
  assert.equal(totals.subtotal, 11.4);
  assert.equal(totals.total, 11.4);
  assert.equal(formatJod(totals.total), '11.40 JOD');
});

test('validateOrderSubmission enforces required fields, delivery address, and confirmed coordinates', () => {
  const classic = OFFICIAL_PRODUCTS_FROM_SHEETS.find((p) => p.id === 'burgerizz-classic')!;
  const cart = addProductToCart([], classic, false, 1);

  const emptyErr = validateOrderSubmission([], {
    customerName: 'Tariq',
    customerPhone: '0791234567',
    fulfillmentType: 'pickup',
    deliveryAddress: '',
    notes: '',
  });
  assert.equal(emptyErr.valid, false);
  assert.ok(emptyErr.errors.cart);

  const deliveryNoAddrOrPin = validateOrderSubmission(cart, {
    customerName: 'Tariq Haddad',
    customerPhone: '0791234567',
    fulfillmentType: 'delivery',
    deliveryAddress: '',
    latitude: null,
    longitude: null,
    locationConfirmed: false,
    notes: '',
  });
  assert.equal(deliveryNoAddrOrPin.valid, false);
  assert.ok(deliveryNoAddrOrPin.errors.deliveryAddress);
  assert.ok(deliveryNoAddrOrPin.errors.location);

  const deliveryUnconfirmedPin = validateOrderSubmission(cart, {
    customerName: 'Tariq Haddad',
    customerPhone: '0791234567',
    fulfillmentType: 'delivery',
    deliveryAddress: 'Um Uthaina, Shatt Al-Arab St, Bldg 24',
    latitude: 31.9539,
    longitude: 35.8756,
    locationConfirmed: false,
    notes: '',
  });
  assert.equal(deliveryUnconfirmedPin.valid, false);
  assert.ok(deliveryUnconfirmedPin.errors.location);

  const validDelivery = validateOrderSubmission(cart, {
    customerName: 'Tariq Haddad',
    customerPhone: '+962791234567',
    fulfillmentType: 'delivery',
    deliveryAddress: 'Um Uthaina, Shatt Al-Arab St, Bldg 24',
    latitude: 31.9539,
    longitude: 35.8756,
    locationConfirmed: true,
    notes: 'Ring bell',
  });
  assert.equal(validDelivery.valid, true);

  const validPickup = validateOrderSubmission(cart, {
    customerName: 'Tariq Haddad',
    customerPhone: '+962791234567',
    fulfillmentType: 'pickup',
    deliveryAddress: '',
    notes: 'No pickles',
  });
  assert.equal(validPickup.valid, true);
});

test('filterProducts and filterPublicApprovedProducts filter categories, search, and approval status cleanly', () => {
  const approvedOnly = filterPublicApprovedProducts(OFFICIAL_PRODUCTS_FROM_SHEETS);
  assert.equal(approvedOnly.length, 44);
  assert.equal(
    approvedOnly.some((p) => p.id === 'soft-drinks'),
    false
  );
  assert.equal(
    filterProducts(approvedOnly, 'beef-burgers').length,
    8
  );
  assert.equal(
    filterProducts(approvedOnly, 'all', 'mushroom').length,
    3
  );
  assert.equal(
    filterProducts(approvedOnly, 'all', 'وايت ماشروم').length,
    1
  );
});

test('addConfiguredProductToCart computes prices with selected options and extras', () => {
  const iceCream = OFFICIAL_PRODUCTS_FROM_SHEETS.find((p) => p.id === 'burgerizz-ice-cream')!;
  const cart = addConfiguredProductToCart(
    [],
    iceCream,
    iceCream.options![0],
    iceCream.extras!, // +0.25 flavor +0.25 cone
    2
  );
  assert.equal(cart.length, 1);
  assert.equal(cart[0].unitPrice, 1.5);
  assert.equal(calculateCartTotals(cart).total, 3.0);
});

test('computeDashboardMetrics aggregates counts and non-cancelled revenue accurately', () => {
  const mockOrders: Order[] = [
    {
      id: '1',
      orderNumber: 'BGZ-101',
      customerName: 'A',
      customerPhone: '0790000001',
      fulfillmentType: 'pickup',
      items: [],
      subtotal: 10,
      total: 10,
      status: 'New',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '2',
      orderNumber: 'BGZ-102',
      customerName: 'B',
      customerPhone: '0790000002',
      fulfillmentType: 'delivery',
      items: [],
      subtotal: 15.5,
      total: 15.5,
      status: 'Completed',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '3',
      orderNumber: 'BGZ-103',
      customerName: 'C',
      customerPhone: '0790000003',
      fulfillmentType: 'pickup',
      items: [],
      subtotal: 8,
      total: 8,
      status: 'Cancelled',
      createdAt: '',
      updatedAt: '',
    },
  ];
  const metrics = computeDashboardMetrics(mockOrders);
  assert.equal(metrics.totalOrders, 3);
  assert.equal(metrics.newOrders, 1);
  assert.equal(metrics.completedOrders, 1);
  assert.equal(metrics.cancelledOrders, 1);
  assert.equal(metrics.revenueJod, 25.5);
  assert.match(generateOrderNumber(), /^BGZ-[A-Z0-9]+-\d{3}$/);
});

test('WhatsApp, Google Maps pin, and clipboard formatting helpers produce valid links and text', () => {
  assert.equal(sanitizePhoneForWhatsApp('079 123 4567'), '962791234567');
  assert.equal(sanitizePhoneForWhatsApp('+962 79 123 4567'), '962791234567');
  assert.equal(sanitizePhoneForWhatsApp('00962791234567'), '962791234567');

  const msg = buildDefaultOrderWhatsAppMessage('BGZ-888');
  assert.match(msg, /BURGERIZZ regarding your order #BGZ-888/);

  const waUrl = buildOrderWhatsAppUrl('0791234567', msg);
  assert.ok(waUrl.startsWith('https://wa.me/962791234567?text='));

  assert.equal(
    buildGoogleMapsPinUrl(31.9539, 35.8756),
    'https://www.google.com/maps?q=31.9539,35.8756'
  );

  const clip = formatOrderClipboardText({
    id: 'o1',
    orderNumber: 'BGZ-888',
    customerName: 'Lina Saleh',
    customerPhone: '+962791234567',
    fulfillmentType: 'delivery',
    deliveryAddress: 'Abdoun, Amman',
    deliveryDetails: { street: 'Princess Basma St', building: '12', floor: '3', apartment: '5' },
    latitude: 31.948,
    longitude: 35.881,
    items: [],
    subtotal: 12.5,
    total: 12.5,
    status: 'New',
    createdAt: '',
    updatedAt: '',
  });
  assert.match(clip, /#BGZ-888/);
  assert.match(clip, /Lina Saleh/);
  assert.match(clip, /https:\/\/www\.google\.com\/maps\?q=31\.948,35\.881/);
});
