import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { CartItem, Product, ProductExtra, ProductOption } from '../types/burgerizz';
import {
  addConfiguredProductToCart,
  addProductToCart,
  calculateCartTotals,
  CartTotals,
  removeCartItem,
  updateCartItemQuantity,
} from '../utils/cartLogic';

const CART_STORAGE_KEY = 'burgerizz_cart_v1';

interface CartContextValue {
  cart: CartItem[];
  totals: CartTotals;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product, useMealVariant?: boolean, quantity?: number) => void;
  addConfiguredToCart: (
    product: Product,
    selectedOption?: ProductOption | null,
    selectedExtras?: ProductExtra[],
    quantity?: number
  ) => void;
  updateQty: (cartKey: string, delta: number) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const totals = useMemo(() => calculateCartTotals(cart), [cart]);

  const addToCart = (
    product: Product,
    useMealVariant: boolean = false,
    quantity: number = 1
  ) => {
    setCart((prev) => addProductToCart(prev, product, useMealVariant, quantity));
    setIsCartOpen(true);
  };

  const addConfiguredToCart = (
    product: Product,
    selectedOption?: ProductOption | null,
    selectedExtras: ProductExtra[] = [],
    quantity: number = 1
  ) => {
    setCart((prev) =>
      addConfiguredProductToCart(prev, product, selectedOption, selectedExtras, quantity)
    );
    setIsCartOpen(true);
  };

  const updateQty = (cartKey: string, delta: number) => {
    setCart((prev) => updateCartItemQuantity(prev, cartKey, delta));
  };

  const removeItem = (cartKey: string) => {
    setCart((prev) => removeCartItem(prev, cartKey));
  };

  const clearCart = () => setCart([]);

  return (
    <CartContext.Provider
      value={{
        cart,
        totals,
        isCartOpen,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        addToCart,
        addConfiguredToCart,
        updateQty,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
