import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_RESTAURANT_SETTINGS,
  OFFICIAL_CATEGORIES,
  OFFICIAL_MENU_SHEETS,
  OFFICIAL_PRODUCTS_FROM_SHEETS,
} from '../data/verifiedBurgerizzData';
import {
  fetchCategories,
  fetchMenuSheets,
  fetchProducts,
  fetchRestaurantSettings,
} from '../services/firestoreService';
import { Category, MenuSheet, Product, RestaurantSettings } from '../types/burgerizz';

interface RestaurantContextValue {
  settings: RestaurantSettings;
  categories: Category[];
  products: Product[];
  menuSheets: MenuSheet[];
  loading: boolean;
  hasFirestoreProducts: boolean;
  hasFirestoreSettings: boolean;
  refreshCatalog: () => Promise<void>;
}

const RestaurantContext = createContext<RestaurantContextValue | undefined>(
  undefined
);

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [settings, setSettings] = useState<RestaurantSettings>(
    DEFAULT_RESTAURANT_SETTINGS
  );
  const [categories, setCategories] = useState<Category[]>(OFFICIAL_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(OFFICIAL_PRODUCTS_FROM_SHEETS);
  const [menuSheets, setMenuSheets] = useState<MenuSheet[]>(OFFICIAL_MENU_SHEETS);
  const [loading, setLoading] = useState(true);
  const [hasFirestoreProducts, setHasFirestoreProducts] = useState(false);
  const [hasFirestoreSettings, setHasFirestoreSettings] = useState(false);

  const refreshCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [remoteSettings, remoteCats, remoteProds, remoteSheets] =
        await Promise.all([
          fetchRestaurantSettings().catch(() => null),
          fetchCategories().catch(() => []),
          fetchProducts().catch(() => []),
          fetchMenuSheets().catch(() => []),
        ]);

      if (remoteSettings) {
        setSettings({ ...DEFAULT_RESTAURANT_SETTINGS, ...remoteSettings });
        setHasFirestoreSettings(true);
      } else {
        setSettings(DEFAULT_RESTAURANT_SETTINGS);
        setHasFirestoreSettings(false);
      }

      setCategories(remoteCats.length > 0 ? remoteCats : OFFICIAL_CATEGORIES);
      if (remoteProds.length > 0) {
        setProducts(remoteProds);
        setHasFirestoreProducts(true);
      } else {
        setProducts(OFFICIAL_PRODUCTS_FROM_SHEETS);
        setHasFirestoreProducts(false);
      }

      setMenuSheets(remoteSheets.length > 0 ? remoteSheets : OFFICIAL_MENU_SHEETS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  return (
    <RestaurantContext.Provider
      value={{
        settings,
        categories,
        products,
        menuSheets,
        loading,
        hasFirestoreProducts,
        hasFirestoreSettings,
        refreshCatalog,
      }}
    >
      {children}
    </RestaurantContext.Provider>
  );
};

export function useRestaurant(): RestaurantContextValue {
  const ctx = useContext(RestaurantContext);
  if (!ctx) {
    throw new Error('useRestaurant must be used inside RestaurantProvider');
  }
  return ctx;
}
