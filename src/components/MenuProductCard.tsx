import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Minus, Plus, ShoppingBag } from 'lucide-react';
import { OFFICIAL_LOGO_URL } from '../data/verifiedBurgerizzData';
import { Product, ProductExtra, ProductOption } from '../types/burgerizz';
import { formatJod } from '../utils/cartLogic';

interface MenuProductCardProps {
  product: Product;
  onInspect: (product: Product) => void;
  onAddConfigured: (
    product: Product,
    option: ProductOption,
    extras: ProductExtra[],
    quantity: number
  ) => void;
}

export const MenuProductCard: React.FC<MenuProductCardProps> = ({
  product,
  onInspect,
  onAddConfigured,
}) => {
  const resolvedOptions = useMemo<ProductOption[]>(() => {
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

  const [selectedOptionId, setSelectedOptionId] = useState<string>(
    resolvedOptions[0]?.id || 'base'
  );
  const [selectedExtraIds, setSelectedExtraIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    setSelectedOptionId(resolvedOptions[0]?.id || 'base');
    setSelectedExtraIds([]);
    setQuantity(1);
  }, [product.id, resolvedOptions]);

  const activeOption =
    resolvedOptions.find((o) => o.id === selectedOptionId) || resolvedOptions[0];

  const activeExtras = useMemo(
    () => (product.extras || []).filter((ex) => selectedExtraIds.includes(ex.id)),
    [product.extras, selectedExtraIds]
  );

  const unitPrice =
    Number(activeOption?.price ?? product.price) +
    activeExtras.reduce((sum, ex) => sum + Number(ex.price || 0), 0);
  const linePrice = Math.round(unitPrice * quantity * 100) / 100;

  const toggleExtra = (id: string) => {
    setSelectedExtraIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="bg-[#141416] border border-white/10 hover:border-[#B51E24]/70 transition-colors p-5 flex flex-col justify-between"
    >
      <div>
        {/* Product Image + Titles (opens detailed view) */}
        <button
          type="button"
          onClick={() => onInspect(product)}
          className="w-full text-left group"
        >
          <div className="aspect-[4/3] w-full bg-[radial-gradient(circle_at_center,rgba(146,126,108,0.22),#0B0B0C_88%)] border border-white/10 mb-4 flex items-center justify-center p-2 overflow-hidden relative">
            <img
              src={product.imageUrl || OFFICIAL_LOGO_URL}
              alt={`${product.name}${product.nameAr ? ` — ${product.nameAr}` : ''}`}
              loading="lazy"
              className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
            />
            {product.availabilityNote && (
              <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 bg-[#B51E24] text-white text-[10px] font-bold uppercase tracking-wider">
                <Clock className="w-3 h-3" />
                {product.availabilityNote}
              </span>
            )}
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {product.nameAr && (
                <p
                  className="text-xs text-[#D6282F] font-semibold tracking-normal"
                  dir="rtl"
                >
                  {product.nameAr}
                </p>
              )}
              <h3 className="font-display text-2xl text-white tracking-wide mt-0.5 leading-tight">
                {product.name}
              </h3>
            </div>
            <span className="font-display text-2xl text-white shrink-0">
              {formatJod(unitPrice)}
            </span>
          </div>

          {product.description && (
            <p className="text-xs text-[#A1A1AA] mt-2 leading-relaxed line-clamp-2">
              {product.description}
            </p>
          )}
        </button>

        {/* Option Selector */}
        {resolvedOptions.length > 1 && (
          <div className="mt-4 space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#A1A1AA]">
              Options
            </p>
            <div className="flex flex-wrap gap-1.5">
              {resolvedOptions.map((opt) => {
                const isSelected = activeOption?.id === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedOptionId(opt.id)}
                    aria-pressed={isSelected}
                    className={`px-2.5 py-1.5 text-[11px] font-semibold border transition-colors ${
                      isSelected
                        ? 'bg-[#B51E24] border-[#B51E24] text-white'
                        : 'bg-[#0B0B0C] border-white/15 text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {opt.label} • {opt.price.toFixed(2)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Extras Selector (Add-On Patty, Go Large Fries, Ice Cream Flavor/Cone) */}
        {Array.isArray(product.extras) && product.extras.length > 0 && (
          <div className="mt-3 space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#A1A1AA]">
              Extras
            </p>
            <div className="flex flex-wrap gap-1.5">
              {product.extras.map((ex) => {
                const checked = selectedExtraIds.includes(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => toggleExtra(ex.id)}
                    aria-pressed={checked}
                    className={`px-2.5 py-1 text-[11px] border transition-colors ${
                      checked
                        ? 'bg-white/15 border-[#D6282F] text-white font-semibold'
                        : 'bg-[#0B0B0C] border-white/10 text-[#A1A1AA] hover:text-white'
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

      {/* Quantity & Add to Order */}
      <div className="pt-4 mt-4 border-t border-white/10 flex items-center gap-2.5">
        <div
          className="flex items-center bg-[#0B0B0C] border border-white/15 shrink-0"
          aria-label={`Quantity for ${product.name}`}
        >
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            aria-label={`Decrease ${product.name} quantity`}
            className="w-8 h-9 flex items-center justify-center text-[#A1A1AA] hover:text-white transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-7 text-center text-xs font-bold text-white">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(20, q + 1))}
            aria-label={`Increase ${product.name} quantity`}
            className="w-8 h-9 flex items-center justify-center text-[#A1A1AA] hover:text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          disabled={!product.available}
          onClick={() => {
            onAddConfigured(product, activeOption, activeExtras, quantity);
            setQuantity(1);
          }}
          className="flex-1 inline-flex items-center justify-center gap-2 h-9 px-3 bg-[#B51E24] hover:bg-[#99181D] disabled:opacity-40 text-white text-xs font-bold uppercase tracking-wider transition-colors"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          Add to Order • {formatJod(linePrice)}
        </button>
      </div>
    </article>
  );
};
