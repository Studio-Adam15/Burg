import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useRestaurant } from '../context/RestaurantContext';
import { submitOrder } from '../services/firestoreService';
import { FulfillmentType, OrderItem } from '../types/burgerizz';
import {
  buildGoogleMapsPinUrl,
  formatJod,
  generateOrderNumber,
  isValidCoordinatePair,
  validateOrderSubmission,
} from '../utils/cartLogic';
import {
  DeliveryLocationPicker,
  DeliveryLocationValue,
} from './DeliveryLocationPicker';

interface SubmittedReceipt {
  orderNumber: string;
  customerName: string;
  fulfillmentType: FulfillmentType;
  total: number;
  itemCount: number;
}

interface CartDrawerProps {
  mapsAvailable: boolean;
}

const EMPTY_DELIVERY: DeliveryLocationValue = {
  deliveryAddress: '',
  deliveryDetails: {
    street: '',
    building: '',
    floor: '',
    apartment: '',
  },
  latitude: null,
  longitude: null,
  locationConfirmed: false,
};

export const CartDrawer: React.FC<CartDrawerProps> = ({ mapsAvailable }) => {
  const {
    cart,
    totals,
    isCartOpen,
    closeCart,
    updateQty,
    removeItem,
    clearCart,
  } = useCart();
  const { settings } = useRestaurant();

  const defaultFulfillment: FulfillmentType = settings.pickupEnabled
    ? 'pickup'
    : 'delivery';

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [fulfillmentType, setFulfillmentType] =
    useState<FulfillmentType>(defaultFulfillment);
  const [deliveryLocation, setDeliveryLocation] =
    useState<DeliveryLocationValue>(EMPTY_DELIVERY);
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);

  useEffect(() => {
    if (fulfillmentType === 'pickup' && !settings.pickupEnabled && settings.deliveryEnabled) {
      setFulfillmentType('delivery');
    } else if (
      fulfillmentType === 'delivery' &&
      !settings.deliveryEnabled &&
      settings.pickupEnabled
    ) {
      setFulfillmentType('pickup');
    }
  }, [settings.pickupEnabled, settings.deliveryEnabled, fulfillmentType]);

  useEffect(() => {
    if (!isCartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  const orderingDisabled = !settings.pickupEnabled && !settings.deliveryEnabled;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setFieldErrors({});

    if (orderingDisabled) {
      setSubmitError('Online ordering is temporarily paused. Please call us directly.');
      return;
    }

    const validation = validateOrderSubmission(cart, {
      customerName,
      customerPhone,
      fulfillmentType,
      deliveryAddress: deliveryLocation.deliveryAddress,
      latitude: deliveryLocation.latitude,
      longitude: deliveryLocation.longitude,
      locationConfirmed: deliveryLocation.locationConfirmed,
      notes,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors as Record<string, string>);
      return;
    }

    setSubmitting(true);
    try {
      const orderNumber = generateOrderNumber();
      const orderItems: OrderItem[] = cart.map((item) => ({
        productId: item.productId,
        name: item.name,
        variantLabel: item.variantLabel,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        lineTotal: Math.round(item.unitPrice * item.quantity * 100) / 100,
        imageUrl: item.imageUrl,
      }));

      const hasCoords = isValidCoordinatePair(
        deliveryLocation.latitude,
        deliveryLocation.longitude
      );

      await submitOrder({
        orderNumber,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        fulfillmentType,
        deliveryAddress:
          fulfillmentType === 'delivery'
            ? deliveryLocation.deliveryAddress.trim()
            : undefined,
        deliveryDetails:
          fulfillmentType === 'delivery'
            ? deliveryLocation.deliveryDetails
            : undefined,
        latitude:
          fulfillmentType === 'delivery' && hasCoords
            ? deliveryLocation.latitude!
            : undefined,
        longitude:
          fulfillmentType === 'delivery' && hasCoords
            ? deliveryLocation.longitude!
            : undefined,
        mapLocationUrl:
          fulfillmentType === 'delivery' && hasCoords
            ? buildGoogleMapsPinUrl(
                deliveryLocation.latitude!,
                deliveryLocation.longitude!
              )
            : undefined,
        notes: notes.trim() || undefined,
        items: orderItems,
        subtotal: totals.subtotal,
        total: totals.total,
      });

      setReceipt({
        orderNumber,
        customerName: customerName.trim(),
        fulfillmentType,
        total: totals.total,
        itemCount: totals.itemCount,
      });
      clearCart();
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryLocation(EMPTY_DELIVERY);
      setNotes('');
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Unable to submit order.';
      setSubmitError(
        raw.includes('permission')
          ? 'Order submission could not be verified by the server. Please try again or call the restaurant.'
          : 'Could not place your order right now. Please check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setReceipt(null);
    setSubmitError('');
    setFieldErrors({});
    closeCart();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Online Order Cart"
    >
      <div className="fixed inset-0" onClick={handleClose} aria-hidden="true" />
      <aside className="relative w-full max-w-lg bg-[#0B0B0C] border-l border-white/10 h-full flex flex-col z-10">
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between bg-[#141416]">
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-5 h-5 text-[#D6282F]" />
            <div>
              <h2 className="font-display text-2xl tracking-wide text-white leading-none">
                YOUR ORDER
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                {totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close order drawer"
            className="p-2 text-[#A1A1AA] hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 pb-10 space-y-6">
          {receipt ? (
            <div
              data-testid="order-confirmation"
              className="bg-[#141416] border border-white/15 p-6 space-y-5"
            >
              <div className="flex items-center gap-3 text-emerald-400">
                <CheckCircle2 className="w-7 h-7 shrink-0" />
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] font-semibold">
                    Order Received
                  </p>
                  <h3 className="font-display text-2xl text-white tracking-wide">
                    {receipt.orderNumber}
                  </h3>
                </div>
              </div>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Thank you, <span className="text-white font-medium">{receipt.customerName}</span>. Your{' '}
                <span className="text-white font-medium uppercase">
                  {receipt.fulfillmentType}
                </span>{' '}
                order of {receipt.itemCount} item(s) totaling{' '}
                <span className="text-white font-semibold">
                  {formatJod(receipt.total)}
                </span>{' '}
                has been sent to the BURGERIZZ kitchen.
              </p>
              {settings.phone && (
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 bg-[#1B1B1F] hover:bg-[#25252B] border border-white/15 text-xs font-semibold uppercase tracking-widest text-white"
                >
                  <Phone className="w-4 h-4 text-[#D6282F]" />
                  Need Help? Call {settings.phone}
                </a>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-3 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-widest transition-colors"
              >
                Continue Browsing
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <ShoppingBag className="w-10 h-10 text-[#A1A1AA]/40 mx-auto" />
              <p className="font-display text-2xl text-white tracking-wide">
                YOUR BAG IS EMPTY
              </p>
              <p className="text-sm text-[#A1A1AA]">
                Add burgers, crispy sides, or BCafe drinks from the menu page to
                place an online order.
              </p>
            </div>
          ) : (
            <>
              {/* Cart items */}
              <ul className="space-y-3">
                {cart.map((item) => (
                  <li
                    key={item.cartKey}
                    className="bg-[#141416] border border-white/10 p-4 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-[#A1A1AA] mt-0.5">
                        {item.variantLabel} • {formatJod(item.unitPrice)}
                      </p>
                      <div className="flex items-center gap-2 mt-3">
                        <button
                          type="button"
                          onClick={() => updateQty(item.cartKey, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="w-7 h-7 flex items-center justify-center bg-[#1B1B1F] border border-white/15 text-white hover:border-white/40"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold w-6 text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.cartKey, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="w-7 h-7 flex items-center justify-center bg-[#1B1B1F] border border-white/15 text-white hover:border-white/40"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-col items-end justify-between gap-4">
                      <span className="text-sm font-bold text-white">
                        {formatJod(item.unitPrice * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(item.cartKey)}
                        aria-label={`Remove ${item.name} from cart`}
                        className="text-[#A1A1AA] hover:text-[#D6282F] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Totals */}
              <div className="border-t border-b border-white/10 py-4 space-y-2">
                <div className="flex items-center justify-between text-sm text-[#A1A1AA]">
                  <span>Subtotal</span>
                  <span>{formatJod(totals.subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-base font-bold text-white">
                  <span>Total (Tax Included)</span>
                  <span className="text-[#D6282F]">{formatJod(totals.total)}</span>
                </div>
              </div>

              {/* Checkout Form */}
              <form onSubmit={handlePlaceOrder} className="space-y-4" noValidate>
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white">
                  Customer &amp; Fulfillment
                </h3>

                {orderingDisabled ? (
                  <div className="p-4 bg-[#141416] border border-[#B51E24]/50 text-xs text-[#A1A1AA]">
                    Online ordering is currently paused. Call{' '}
                    <span className="text-white font-semibold">
                      {settings.phone || '+962 6 590 0333'}
                    </span>{' '}
                    to order.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!settings.pickupEnabled}
                      onClick={() => setFulfillmentType('pickup')}
                      className={`py-2.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
                        fulfillmentType === 'pickup'
                          ? 'bg-[#B51E24] border-[#B51E24] text-white'
                          : 'bg-[#141416] border-white/15 text-[#A1A1AA] hover:text-white'
                      } disabled:opacity-40 disabled:cursor-not-allowed`}
                    >
                      Pickup
                    </button>
                    <button
                      type="button"
                      disabled={!settings.deliveryEnabled}
                      onClick={() => setFulfillmentType('delivery')}
                      className={`py-2.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
                        fulfillmentType === 'delivery'
                          ? 'bg-[#B51E24] border-[#B51E24] text-white'
                          : 'bg-[#141416] border-white/15 text-[#A1A1AA] hover:text-white'
                      } disabled:opacity-40 disabled:cursor-not-allowed`}
                    >
                      Delivery
                    </button>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Full Name *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Omar Al-Khatib"
                    className="w-full px-3.5 py-2.5 bg-[#141416] border border-white/15 text-sm text-white placeholder:text-white/30"
                  />
                  {fieldErrors.customerName && (
                    <p className="text-xs text-[#D6282F] mt-1">
                      {fieldErrors.customerName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Phone Number *
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. +962 79 000 0000"
                    className="w-full px-3.5 py-2.5 bg-[#141416] border border-white/15 text-sm text-white placeholder:text-white/30"
                  />
                  {fieldErrors.customerPhone && (
                    <p className="text-xs text-[#D6282F] mt-1">
                      {fieldErrors.customerPhone}
                    </p>
                  )}
                </div>

                {fulfillmentType === 'pickup' ? (
                  <div className="bg-[#141416] border border-white/15 p-3.5 flex items-start gap-2.5 text-xs text-[#A1A1AA]">
                    <MapPin className="w-4 h-4 text-[#D6282F] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-white font-semibold">
                        Pickup Location — {settings.branchName || 'Um Uthaina HQ'}
                      </p>
                      <p className="mt-0.5">
                        {settings.address ||
                          'Complex No. 24, Shatt Al-Arab Street, Um Uthaina, Amman, Jordan'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <DeliveryLocationPicker
                    value={deliveryLocation}
                    onChange={setDeliveryLocation}
                    mapsAvailable={mapsAvailable}
                    addressError={fieldErrors.deliveryAddress}
                    locationError={fieldErrors.location}
                  />
                )}

                <div>
                  <label
                    htmlFor="checkout-notes"
                    className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Additional Notes / Instructions
                  </label>
                  <textarea
                    id="checkout-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferred branch, sauce choices, or gate code"
                    className="w-full px-3.5 py-2 bg-[#141416] border border-white/15 text-sm text-white placeholder:text-white/30"
                  />
                  {fieldErrors.notes && (
                    <p className="text-xs text-[#D6282F] mt-1">{fieldErrors.notes}</p>
                  )}
                </div>

                {submitError && (
                  <p className="text-xs text-[#D6282F] bg-[#B51E24]/15 border border-[#B51E24]/40 p-3">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || orderingDisabled}
                  className="w-full py-3.5 bg-[#B51E24] hover:bg-[#99181D] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-[0.18em] transition-colors"
                >
                  {submitting
                    ? 'Submitting Order...'
                    : `Place Order • ${formatJod(totals.total)}`}
                </button>
              </form>
            </>
          )}
        </div>
      </aside>
    </div>
  );
};
