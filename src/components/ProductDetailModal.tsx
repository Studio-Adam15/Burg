import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Minus, Plus, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { OFFICIAL_LOGO_URL } from '../data/verifiedBurgerizzData';
import { Product, ProductOption } from '../types/burgerizz';
import { formatJod } from '../utils/cartLogic';

interface Props {
  product: Product | null;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<Props> = ({ product, onClose }) => {
  const { addConfiguredToCart } = useCart();

  const resolvedOptions = useMemo<ProductOption[]>(() => {
    if (!product) return [];
    if (Array.isArray(product.options) && product.options.length > 0) {
      return product.options;
    }
    const list: ProductOption[] = [
      {
        id: 'base',
        label: product.priceLabel || 'Regular',
        price: product.price,
      },
    ];
    if (typeof product.mealPrice === 'number' && product.mealPrice > 0) {
      list.push({
        id: 'meal',
        label: product.mealLabel || 'Meal',
        price: product.mealPrice,
      });
    }
    return list;
  }, [product]);

  const [selectedOptionId, setSelectedOptionId] = useState<string>('base');
  const [selectedExtraIds, setSelectedExtraIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setSelectedOptionId(resolvedOptions[0]?.id || 'base');
    setSelectedExtraIds([]);
    setQuantity(1);
  }, [product, resolvedOptions]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const activeOption =
    resolvedOptions.find((o) => o.id === selectedOptionId) || resolvedOptions[0];
  const activeExtras = (product.extras || []).filter((ex) =>
    selectedExtraIds.includes(ex.id)
  );
  const unitPrice =
    Number(activeOption?.price ?? product.price) +
    activeExtras.reduce((sum, ex) => sum + Number(ex.price || 0), 0);

  const toggleExtra = (id: string) => {
    setSelectedExtraIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-2xl bg-[#141416] border border-white/15 grid grid-cols-1 md:grid-cols-2 overflow-hidden max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-3 right-3 z-20 p-2 bg-[#0B0B0C]/80 border border-white/15 text-white hover:bg-[#B51E24] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Visual Frame */}
        <div className="bg-[#0B0B0C] flex items-center justify-center p-6 min-h-[260px]">
          <img
            src={product.imageUrl || OFFICIAL_LOGO_URL}
            alt={product.name}
            className="max-h-72 max-w-full w-auto h-auto object-contain"
          />
        </div>

        {/* Details */}
        <div className="p-6 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            {product.availabilityNote && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#B51E24] text-white text-[10px] font-bold uppercase tracking-wider">
                <Clock className="w-3 h-3" />
                {product.availabilityNote}
              </span>
            )}
            {product.nameAr && (
              <p className="text-sm text-[#D6282F] font-semibold" dir="rtl">
                {product.nameAr}
              </p>
            )}
            <h2 className="font-display text-3xl text-white tracking-wide leading-tight">
              {product.name}
            </h2>
            {product.description && (
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                {product.description}
              </p>
            )}

            {/* Options */}
            <div className="pt-2 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-white">
                {resolvedOptions.length > 1 ? 'Select Option' : 'Price'}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {resolvedOptions.map((opt) => {
                  const selected = activeOption?.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedOptionId(opt.id)}
                      className={`p-2.5 border text-left transition-colors ${
                        selected
                          ? 'bg-[#B51E24]/15 border-[#B51E24] text-white'
                          : 'bg-[#0B0B0C] border-white/15 text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      <span className="block text-[11px] uppercase tracking-wider">
                        {opt.label}
                      </span>
                      <span className="block text-sm font-bold text-white mt-0.5">
                        {formatJod(opt.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Extras */}
            {Array.isArray(product.extras) && product.extras.length > 0 && (
              <div className="pt-2 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-white">
                  Extras &amp; Add-Ons
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.extras.map((ex) => {
                    const checked = selectedExtraIds.includes(ex.id);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => toggleExtra(ex.id)}
                        className={`px-3 py-1.5 text-xs border transition-colors ${
                          checked
                            ? 'bg-white/15 border-[#D6282F] text-white font-semibold'
                            : 'bg-[#0B0B0C] border-white/15 text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        + {ex.label} (+{ex.price.toFixed(2)})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[#A1A1AA]">
                Quantity
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-8 h-8 flex items-center justify-center bg-[#0B0B0C] border border-white/15 text-white"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-sm font-bold w-6 text-center">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="w-8 h-8 flex items-center justify-center bg-[#0B0B0C] border border-white/15 text-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={!product.available}
              onClick={() => {
                addConfiguredToCart(product, activeOption, activeExtras, quantity);
                onClose();
              }}
              className="w-full py-3.5 bg-[#B51E24] hover:bg-[#99181D] disabled:opacity-40 text-white text-xs font-bold uppercase tracking-[0.18em] transition-colors"
            >
              {product.available
                ? `Add To Order • ${formatJod(unitPrice * quantity)}`
                : 'Currently Unavailable'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
