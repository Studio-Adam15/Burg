import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Database,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Settings as SettingsIcon,
  Trash2,
  Upload,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRestaurant } from '../context/RestaurantContext';
import { OFFICIAL_LOGO_URL } from '../data/verifiedBurgerizzData';
import {
  deleteCategoryDoc,
  deleteMenuSheetDoc,
  deleteProductDoc,
  importOfficialCatalogToFirestore,
  saveCategory,
  saveMenuSheet,
  saveProduct,
  saveRestaurantSettings,
  subscribeToOrders,
  updateOrderStatus,
  uploadBurgerizzAsset,
} from '../services/firestoreService';
import {
  Category,
  MenuSheet,
  Order,
  OrderStatus,
  Product,
  RestaurantSettings,
  ReviewStatus,
} from '../types/burgerizz';
import {
  buildDefaultOrderWhatsAppMessage,
  buildGoogleMapsPinUrl,
  buildOrderWhatsAppUrl,
  computeDashboardMetrics,
  formatJod,
  formatOrderClipboardText,
  isValidCoordinatePair,
} from '../utils/cartLogic';

type AdminTab = 'overview' | 'orders' | 'menu' | 'settings';

const ORDER_STATUSES: OrderStatus[] = [
  'New',
  'Confirmed',
  'Preparing',
  'Ready',
  'Completed',
  'Cancelled',
];

function playNewOrderChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const tones = [660, 880];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.08, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.26);
    });
  } catch {
    // Audio playback skipped cleanly if blocked
  }
}

export const AdminDashboardPage: React.FC = () => {
  const { user, authReady, isAdmin, checkingAdmin, logout } = useAuth();
  const {
    settings,
    categories,
    products,
    menuSheets,
    hasFirestoreProducts,
    refreshCatalog,
  } = useRestaurant();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [importing, setImporting] = useState(false);

  // Real-time new order alerts
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [newOrderBanner, setNewOrderBanner] = useState<Order | null>(null);
  const knownOrderIdsRef = useRef<Set<string> | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // Order Details modal & contact helpers
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [whatsAppDraft, setWhatsAppDraft] = useState('');
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);

  // Orders filter
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');

  // Product editor & verification filter state
  const [productReviewFilter, setProductReviewFilter] = useState<
    'ALL' | ReviewStatus | 'disabled'
  >('ALL');
  const [editingProduct, setEditingProduct] = useState<Partial<Product>>({
    name: '',
    nameAr: '',
    categoryId: 'beef-burgers',
    description: '',
    price: 3.5,
    mealPrice: undefined,
    priceLabel: 'Sandwich',
    mealLabel: 'Meal',
    imageUrl: '',
    available: true,
    featured: false,
    reviewStatus: 'approved',
    availabilityNote: '',
    sortOrder: 1,
  });
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingProductImg, setUploadingProductImg] = useState(false);

  // Category editor state
  const [newCategory, setNewCategory] = useState<Category>({
    id: '',
    name: '',
    nameAr: '',
    sortOrder: 10,
    active: true,
  });

  // Menu Sheet editor state
  const [newSheet, setNewSheet] = useState<MenuSheet>({
    id: '',
    title: '',
    category: 'Beef Burgers',
    imageUrl: '',
    sortOrder: 8,
    active: true,
  });
  const [uploadingSheetImg, setUploadingSheetImg] = useState(false);

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState<RestaurantSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  // Real-time Firestore orders listener
  useEffect(() => {
    if (!authReady || checkingAdmin || !user || !isAdmin) return;
    setLoadingOrders(true);
    const unsub = subscribeToOrders(
      (list) => {
        setOrders(list);
        setLoadingOrders(false);

        if (knownOrderIdsRef.current === null) {
          knownOrderIdsRef.current = new Set(list.map((o) => o.id));
          return;
        }

        const freshOrders = list.filter(
          (o) => !knownOrderIdsRef.current!.has(o.id)
        );
        if (freshOrders.length > 0) {
          for (const item of freshOrders) {
            knownOrderIdsRef.current.add(item.id);
          }
          const newest = freshOrders[0];
          setNewOrderBanner(newest);
          if (soundEnabledRef.current) {
            playNewOrderChime();
          }
        }
      },
      (err) => {
        setLoadingOrders(false);
        setErrorMessage(err.message || 'Unable to listen to orders.');
      }
    );

    return () => {
      unsub();
    };
  }, [authReady, checkingAdmin, user, isAdmin]);

  // Sync selectedOrder when orders stream updates
  useEffect(() => {
    if (!selectedOrder) return;
    const updated = orders.find((o) => o.id === selectedOrder.id);
    if (updated) {
      setSelectedOrder(updated);
    }
  }, [orders, selectedOrder]);

  const metrics = useMemo(() => computeDashboardMetrics(orders), [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'ALL' && o.status !== orderStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        (o.deliveryAddress && o.deliveryAddress.toLowerCase().includes(q))
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const verificationCounts = useMemo(() => {
    let needsReview = 0;
    let verified = 0;
    let approved = 0;
    let disabled = 0;
    for (const p of products) {
      const st = p.reviewStatus || 'approved';
      if (st === 'needs_review') needsReview++;
      else if (st === 'verified') verified++;
      else approved++;
      if (!p.available) disabled++;
    }
    return { needsReview, verified, approved, disabled };
  }, [products]);

  const filteredAdminProducts = useMemo(() => {
    return products.filter((p) => {
      if (productReviewFilter === 'ALL') return true;
      if (productReviewFilter === 'disabled') return !p.available;
      return (p.reviewStatus || 'approved') === productReviewFilter;
    });
  }, [products, productReviewFilter]);

  const isAdminHost =
    typeof window !== 'undefined' &&
    window.location.hostname.toLowerCase().startsWith('admin.');
  const loginRedirect = isAdminHost ? '/login' : '/burgerizz-control/login';

  if (!authReady || checkingAdmin) {
    return (
      <div className="min-h-screen bg-[#0B0B0C] text-white flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.22em] text-[#A1A1AA]">
          Verifying Administrator Session...
        </p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to={loginRedirect} replace />;
  }

  const flashSuccess = (msg: string) => {
    setErrorMessage('');
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 4500);
  };

  const openOrderModal = (order: Order) => {
    setSelectedOrder(order);
    setWhatsAppDraft(buildDefaultOrderWhatsAppMessage(order.orderNumber));
  };

  const handleCopyCustomerDetails = async (order: Order) => {
    try {
      await navigator.clipboard.writeText(formatOrderClipboardText(order));
      setCopiedOrderId(order.id);
      flashSuccess(`Copied details for order #${order.orderNumber}.`);
      setTimeout(() => setCopiedOrderId((prev) => (prev === order.id ? null : prev)), 2500);
    } catch {
      setErrorMessage('Clipboard access unavailable in this browser.');
    }
  };

  const handleImportOfficialCatalog = async () => {
    setImporting(true);
    setErrorMessage('');
    try {
      const res = await importOfficialCatalogToFirestore();
      await refreshCatalog();
      flashSuccess(
        `Imported ${res.categoriesCount} categories, ${res.sheetsCount} menu sheets, and ${res.productsCount} products into Firestore.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to import catalog.'
      );
    } finally {
      setImporting(false);
    }
  };

  const handleOrderStatusChange = async (
    orderId: string,
    status: OrderStatus
  ) => {
    try {
      await updateOrderStatus(orderId, status);
      flashSuccess(`Order status updated to ${status}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not update order status.'
      );
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct.name?.trim()) {
      setErrorMessage('Product name is required.');
      return;
    }
    setSavingProduct(true);
    try {
      const existingOptions = Array.isArray(editingProduct.options)
        ? editingProduct.options
        : undefined;
      await saveProduct({
        id: editingProduct.id || '',
        name: editingProduct.name.trim(),
        nameAr: editingProduct.nameAr?.trim() || undefined,
        categoryId: editingProduct.categoryId || 'beef-burgers',
        description: editingProduct.description?.trim() || undefined,
        price: Number(editingProduct.price) || 0,
        mealPrice: editingProduct.mealPrice
          ? Number(editingProduct.mealPrice)
          : undefined,
        priceLabel: editingProduct.priceLabel?.trim() || 'Regular',
        mealLabel: editingProduct.mealLabel?.trim() || 'Meal',
        options: existingOptions,
        extras: editingProduct.extras,
        imageUrl: editingProduct.imageUrl?.trim() || undefined,
        available: Boolean(editingProduct.available ?? true),
        featured: Boolean(editingProduct.featured ?? false),
        reviewStatus: editingProduct.reviewStatus || 'approved',
        sourcePage: editingProduct.sourcePage,
        availabilityNote: editingProduct.availabilityNote?.trim() || undefined,
        sortOrder: Number(editingProduct.sortOrder) || 1,
      });
      await refreshCatalog();
      setEditingProduct({
        name: '',
        nameAr: '',
        categoryId: 'beef-burgers',
        description: '',
        price: 3.5,
        mealPrice: undefined,
        priceLabel: 'Sandwich',
        mealLabel: 'Meal',
        imageUrl: '',
        available: true,
        featured: false,
        reviewStatus: 'approved',
        availabilityNote: '',
        sortOrder: products.length + 1,
      });
      flashSuccess('Product saved to Firestore.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to save product.'
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProductField = async (
    prod: Product,
    field: 'available' | 'featured'
  ) => {
    try {
      await saveProduct({ ...prod, [field]: !prod[field] });
      await refreshCatalog();
      flashSuccess(`Updated ${prod.name}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to update product.'
      );
    }
  };

  const handleSetProductReviewStatus = async (
    prod: Product,
    reviewStatus: ReviewStatus
  ) => {
    try {
      await saveProduct({
        ...prod,
        reviewStatus,
        available: reviewStatus === 'approved' ? true : prod.available,
      });
      await refreshCatalog();
      flashSuccess(`${prod.name} marked as ${reviewStatus.replace('_', ' ')}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to update review status.'
      );
    }
  };

  const handleDeleteProduct = async (prod: Product) => {
    try {
      await deleteProductDoc(prod.id);
      await refreshCatalog();
      flashSuccess(`Removed ${prod.name}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to delete product.'
      );
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.name.trim()) return;
    try {
      await saveCategory(newCategory);
      await refreshCatalog();
      setNewCategory({
        id: '',
        name: '',
        nameAr: '',
        sortOrder: categories.length + 1,
        active: true,
      });
      flashSuccess('Category saved.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to save category.'
      );
    }
  };

  const handleSaveMenuSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSheet.title.trim() || !newSheet.imageUrl.trim()) {
      setErrorMessage('Menu sheet title and image URL/upload are required.');
      return;
    }
    try {
      await saveMenuSheet(newSheet);
      await refreshCatalog();
      setNewSheet({
        id: '',
        title: '',
        category: 'Beef Burgers',
        imageUrl: '',
        sortOrder: menuSheets.length + 1,
        active: true,
      });
      flashSuccess('Menu board sheet saved.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to save menu sheet.'
      );
    }
  };

  const handleUploadImage = async (
    file: File,
    folder: 'products' | 'menu-sheets'
  ) => {
    setErrorMessage('');
    if (folder === 'products') setUploadingProductImg(true);
    else setUploadingSheetImg(true);

    try {
      const url = await uploadBurgerizzAsset(file, folder);
      if (folder === 'products') {
        setEditingProduct((prev) => ({ ...prev, imageUrl: url }));
      } else {
        setNewSheet((prev) => ({ ...prev, imageUrl: url }));
      }
      flashSuccess('Image uploaded to Firebase Storage.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? `${err.message} (If Firebase Storage rules block uploads, paste an image URL instead or enable Storage writes in Firebase Console.)`
          : 'Image upload failed.'
      );
    } finally {
      if (folder === 'products') setUploadingProductImg(false);
      else setUploadingSheetImg(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveRestaurantSettings(settingsDraft);
      await refreshCatalog();
      flashSuccess('Restaurant settings saved.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to save settings.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-white">
      {/* Isolated Admin Top Header */}
      <header className="bg-[#141416] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src={settings.logoUrl || OFFICIAL_LOGO_URL}
              alt="BURGERIZZ"
              className="w-11 h-11 rounded-full object-cover border border-white/15"
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#D6282F]">
                BURGERIZZ Dedicated Control Portal
              </p>
              <h1 className="font-display text-3xl text-white tracking-wide leading-none">
                ADMIN DASHBOARD
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs text-[#A1A1AA] px-3 py-1.5 bg-[#0B0B0C] border border-white/10">
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-pressed={soundEnabled}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 border text-xs uppercase tracking-wider transition-colors ${
                soundEnabled
                  ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                  : 'bg-[#0B0B0C] border-white/15 text-[#A1A1AA] hover:text-white'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              {soundEnabled ? 'Sound On' : 'Sound Off'}
            </button>
            <button
              type="button"
              onClick={() => void refreshCatalog()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B0B0C] hover:bg-[#1B1B1F] border border-white/15 text-xs uppercase tracking-wider text-white"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync Catalog
            </button>
            <Link
              to="/menu"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B0B0C] hover:bg-[#1B1B1F] border border-white/15 text-xs uppercase tracking-wider text-white"
            >
              Public Menu <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#B51E24] hover:bg-[#99181D] text-xs font-bold uppercase tracking-wider text-white"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap gap-1">
          {[
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            {
              id: 'orders',
              label: `Live Orders (${orders.length})`,
              icon: ClipboardList,
            },
            {
              id: 'menu',
              label: `Menu & Images (${products.length})`,
              icon: UtensilsCrossed,
            },
            { id: 'settings', label: 'Restaurant Settings', icon: SettingsIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`inline-flex items-center gap-2 px-5 py-3.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
                  active
                    ? 'border-[#B51E24] text-white bg-[#0B0B0C]'
                    : 'border-transparent text-[#A1A1AA] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 text-[#D6282F]" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Live Incoming Order Banner */}
        {newOrderBanner && (
          <div
            role="status"
            className="p-4 bg-[#B51E24] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg"
          >
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 shrink-0 animate-bounce" />
              <div className="text-sm">
                <span className="font-bold uppercase tracking-wider">
                  New Order Received: #{newOrderBanner.orderNumber}
                </span>{' '}
                — {newOrderBanner.customerName} ({newOrderBanner.fulfillmentType.toUpperCase()} •{' '}
                {formatJod(newOrderBanner.total)})
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('orders');
                  openOrderModal(newOrderBanner);
                  setNewOrderBanner(null);
                }}
                className="px-3.5 py-1.5 bg-[#0B0B0C] text-white text-xs font-bold uppercase tracking-wider"
              >
                Inspect &amp; Contact
              </button>
              <button
                type="button"
                onClick={() => setNewOrderBanner(null)}
                aria-label="Dismiss new order alert"
                className="p-1.5 hover:bg-black/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {statusMessage && (
          <div className="p-4 bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-sm flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 bg-[#B51E24]/20 border border-[#B51E24] text-white text-sm">
            {errorMessage}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="bg-[#141416] border border-[#B51E24]/50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-2xl text-white tracking-wide flex items-center gap-2">
                  <Database className="w-5 h-5 text-[#D6282F]" />
                  {hasFirestoreProducts
                    ? 'SYNC EXTRACTED P2–P8 MENU ASSETS TO FIRESTORE'
                    : 'PUBLISH EXTRACTED P2–P8 CATALOG TO FIRESTORE'}
                </h2>
                <p className="text-sm text-[#A1A1AA]">
                  Sync all 10 official categories, 8 P1–P8 boards, and 47 extracted
                  individual products (with verification statuses) into Firestore.
                </p>
              </div>
              <button
                type="button"
                disabled={importing}
                onClick={handleImportOfficialCatalog}
                className="px-6 py-3.5 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-widest shrink-0 disabled:opacity-50"
              >
                {importing ? 'Syncing...' : 'Sync Extracted Catalog'}
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
              {[
                { label: 'Total Orders', value: String(metrics.totalOrders) },
                { label: 'New Orders', value: String(metrics.newOrders) },
                { label: 'In Kitchen', value: String(metrics.activeOrders) },
                { label: 'Completed', value: String(metrics.completedOrders) },
                { label: 'Cancelled', value: String(metrics.cancelledOrders) },
                {
                  label: 'Revenue (JOD)',
                  value: formatJod(metrics.revenueJod),
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="bg-[#141416] border border-white/10 p-5 space-y-1"
                >
                  <p className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                    {kpi.label}
                  </p>
                  <p className="font-display text-3xl text-white">{kpi.value}</p>
                </div>
              ))}
            </div>

            <div className="bg-[#141416] border border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-white">
                  RECENT ORDERS (REAL-TIME)
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-bold uppercase tracking-wider text-[#D6282F] hover:text-white"
                >
                  Manage All Orders →
                </button>
              </div>
              {loadingOrders ? (
                <p className="text-sm text-[#A1A1AA]">Connecting live feed...</p>
              ) : orders.length === 0 ? (
                <p className="text-sm text-[#A1A1AA]">
                  No customer orders have been submitted yet. New orders appear
                  here automatically without refreshing.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase tracking-wider text-[#A1A1AA] border-b border-white/10">
                      <tr>
                        <th className="py-3 pr-4">Order #</th>
                        <th className="py-3 pr-4">Customer</th>
                        <th className="py-3 pr-4">Type</th>
                        <th className="py-3 pr-4">Total</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {orders.slice(0, 6).map((ord) => (
                        <tr key={ord.id}>
                          <td className="py-3 pr-4 font-semibold text-white">
                            {ord.orderNumber}
                          </td>
                          <td className="py-3 pr-4 text-[#A1A1AA]">
                            {ord.customerName} ({ord.customerPhone})
                          </td>
                          <td className="py-3 pr-4 uppercase text-xs">
                            {ord.fulfillmentType}
                          </td>
                          <td className="py-3 pr-4 font-semibold text-white">
                            {formatJod(ord.total)}
                          </td>
                          <td className="py-3 pr-4">
                            <span className="px-2.5 py-1 bg-[#0B0B0C] border border-white/15 text-xs uppercase tracking-wider">
                              {ord.status}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => openOrderModal(ord)}
                              className="px-3 py-1.5 bg-[#0B0B0C] border border-white/20 hover:border-[#B51E24] text-xs uppercase tracking-wider text-white"
                            >
                              Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#141416] border border-white/10 p-5">
              <input
                type="search"
                aria-label="Search orders"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search by BGZ order #, customer name, phone, or area..."
                className="w-full md:w-96 px-4 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white placeholder:text-white/30"
              />
              <div className="flex flex-wrap gap-2">
                {['ALL', ...ORDER_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-3 py-2 text-xs font-bold uppercase tracking-wider border ${
                      orderStatusFilter === st
                        ? 'bg-[#B51E24] border-[#B51E24] text-white'
                        : 'bg-[#0B0B0C] border-white/15 text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-[#141416] border border-white/10 p-12 text-center text-sm text-[#A1A1AA]">
                No matching orders found.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => {
                  const hasPin = isValidCoordinatePair(
                    order.latitude,
                    order.longitude
                  );
                  const mapHref = hasPin
                    ? order.mapLocationUrl ||
                      buildGoogleMapsPinUrl(order.latitude!, order.longitude!)
                    : '';
                  const waHref = buildOrderWhatsAppUrl(
                    order.customerPhone,
                    buildDefaultOrderWhatsAppMessage(order.orderNumber)
                  );
                  const cleanTel = order.customerPhone.replace(/\s+/g, '');

                  return (
                    <div
                      key={order.id}
                      className="bg-[#141416] border border-white/10 p-6 space-y-4"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <h3 className="font-display text-2xl text-white">
                              #{order.orderNumber}
                            </h3>
                            <span className="px-2.5 py-0.5 bg-[#0B0B0C] border border-white/15 text-xs uppercase tracking-wider text-[#D6282F]">
                              {order.fulfillmentType}
                            </span>
                            <span className="text-xs text-[#A1A1AA]">
                              {new Date(order.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm text-[#A1A1AA]">
                            <span className="text-white font-semibold">
                              {order.customerName}
                            </span>{' '}
                            • {order.customerPhone}
                          </p>
                          {order.deliveryAddress && (
                            <p className="text-xs text-[#A1A1AA]">
                              <span className="text-white font-medium">
                                Address:
                              </span>{' '}
                              {order.deliveryAddress}
                              {order.deliveryDetails &&
                                [
                                  order.deliveryDetails.street &&
                                    `St: ${order.deliveryDetails.street}`,
                                  order.deliveryDetails.building &&
                                    `Bldg: ${order.deliveryDetails.building}`,
                                  order.deliveryDetails.floor &&
                                    `Floor: ${order.deliveryDetails.floor}`,
                                  order.deliveryDetails.apartment &&
                                    `Apt: ${order.deliveryDetails.apartment}`,
                                ]
                                  .filter(Boolean)
                                  .join(' • ')
                                  .replace(/^/, ' (')
                                  .concat(')')}
                            </p>
                          )}
                          {order.notes && (
                            <p className="text-xs text-[#A1A1AA] italic">
                              Notes: {order.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <div className="text-right mr-2">
                            <span className="block text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                              Total
                            </span>
                            <span className="text-lg font-bold text-white">
                              {formatJod(order.total)}
                            </span>
                          </div>
                          <select
                            aria-label={`Order status for ${order.orderNumber}`}
                            value={order.status}
                            onChange={(e) =>
                              void handleOrderStatusChange(
                                order.id,
                                e.target.value as OrderStatus
                              )
                            }
                            className="px-3.5 py-2.5 bg-[#0B0B0C] border border-white/20 text-xs font-bold uppercase tracking-wider text-white"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => openOrderModal(order)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#0B0B0C] hover:bg-[#1B1B1F] border border-white/20 text-xs font-bold uppercase tracking-wider text-white"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#D6282F]" />
                            Order Details
                          </button>
                        </div>
                      </div>

                      {/* Order Items */}
                      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                        {order.items.map((item, idx) => (
                          <li
                            key={`${order.id}-${idx}`}
                            className="bg-[#0B0B0C] border border-white/10 px-3.5 py-2.5 flex items-center justify-between"
                          >
                            <span className="text-white">
                              <span className="font-bold text-[#D6282F]">
                                {item.quantity}x
                              </span>{' '}
                              {item.name}{' '}
                              {item.variantLabel ? `(${item.variantLabel})` : ''}
                            </span>
                            <span className="text-[#A1A1AA] font-semibold">
                              {formatJod(item.lineTotal)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {/* Customer Contact & Location Action Bar */}
                      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-2.5">
                        <a
                          href={`tel:${cleanTel}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-wider transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          Call Customer
                        </a>

                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Contact via WhatsApp
                        </a>

                        {hasPin && (
                          <a
                            href={mapHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B0B0C] hover:bg-[#1B1B1F] border border-white/20 text-white text-xs font-bold uppercase tracking-wider transition-colors"
                          >
                            <MapPin className="w-3.5 h-3.5 text-[#D6282F]" />
                            View Customer Location
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => void handleCopyCustomerDetails(order)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B0B0C] hover:bg-[#1B1B1F] border border-white/20 text-white text-xs font-bold uppercase tracking-wider transition-colors"
                        >
                          {copiedOrderId === order.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-[#A1A1AA]" />
                          )}
                          {copiedOrderId === order.id
                            ? 'Copied!'
                            : 'Copy Customer Details'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MENU, CATEGORIES & IMAGE SHEETS */}
        {activeTab === 'menu' && (
          <div className="space-y-10">
            {/* Add / Edit Product */}
            <div className="bg-[#141416] border border-white/10 p-6 space-y-5">
              <h2 className="font-display text-2xl text-white">
                {editingProduct.id ? 'EDIT MENU ITEM' : 'ADD NEW MENU ITEM'}
              </h2>
              <form
                onSubmit={handleSaveProduct}
                className="grid grid-cols-1 md:grid-cols-3 gap-4"
              >
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name || ''}
                    onChange={(e) =>
                      setEditingProduct((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Arabic Name
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={editingProduct.nameAr || ''}
                    onChange={(e) =>
                      setEditingProduct((p) => ({ ...p, nameAr: e.target.value }))
                    }
                    className="w-full px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Category
                  </label>
                  <select
                    value={editingProduct.categoryId || 'beef-burgers'}
                    onChange={(e) =>
                      setEditingProduct((p) => ({
                        ...p,
                        categoryId: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Base Price (JOD) *
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    required
                    value={editingProduct.price ?? 0}
                    onChange={(e) =>
                      setEditingProduct((p) => ({
                        ...p,
                        price: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Meal / Large Price (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={editingProduct.mealPrice ?? ''}
                    onChange={(e) =>
                      setEditingProduct((p) => ({
                        ...p,
                        mealPrice: e.target.value
                          ? Number(e.target.value)
                          : undefined,
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editingProduct.sortOrder ?? 1}
                    onChange={(e) =>
                      setEditingProduct((p) => ({
                        ...p,
                        sortOrder: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={editingProduct.description || ''}
                    onChange={(e) =>
                      setEditingProduct((p) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Product Image URL or Upload
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editingProduct.imageUrl || ''}
                      onChange={(e) =>
                        setEditingProduct((p) => ({
                          ...p,
                          imageUrl: e.target.value,
                        }))
                      }
                      placeholder="/assets/aistudio/... or URL"
                      className="flex-1 px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                    />
                    <label className="px-3 py-2 bg-[#0B0B0C] border border-white/20 text-xs uppercase tracking-wider text-white cursor-pointer hover:border-[#B51E24] flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingProductImg ? '...' : 'File'}
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadImage(f, 'products');
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Verification Status
                  </label>
                  <select
                    value={editingProduct.reviewStatus || 'approved'}
                    onChange={(e) =>
                      setEditingProduct((p) => ({
                        ...p,
                        reviewStatus: e.target.value as ReviewStatus,
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  >
                    <option value="needs_review">Needs review</option>
                    <option value="verified">Verified</option>
                    <option value="approved">Approved for publishing</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Availability Schedule Note (Optional, e.g. Available until 12 PM)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.availabilityNote || ''}
                    onChange={(e) =>
                      setEditingProduct((p) => ({
                        ...p,
                        availabilityNote: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  />
                </div>

                <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="flex items-center gap-6 text-xs uppercase tracking-wider">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProduct.available ?? true)}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            available: e.target.checked,
                          }))
                        }
                      />
                      Available for Ordering
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProduct.featured ?? false)}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            featured: e.target.checked,
                          }))
                        }
                      />
                      Featured on Homepage
                    </label>
                  </div>

                  <div className="flex items-center gap-3">
                    {editingProduct.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            name: '',
                            nameAr: '',
                            categoryId: 'beef-burgers',
                            description: '',
                            price: 3.5,
                            available: true,
                            featured: false,
                            reviewStatus: 'approved',
                            availabilityNote: '',
                            sortOrder: products.length + 1,
                          })
                        }
                        className="px-4 py-2.5 bg-[#0B0B0C] border border-white/15 text-xs uppercase tracking-wider"
                      >
                        Cancel Edit
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={savingProduct}
                      className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-wider"
                    >
                      <Plus className="w-4 h-4" />
                      {savingProduct
                        ? 'Saving...'
                        : editingProduct.id
                        ? 'Update Product'
                        : 'Save Product'}
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Product Verification & Catalog List */}
            <div className="bg-[#141416] border border-white/10 p-6 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl text-white">
                    ADMIN VERIFICATION &amp; CATALOG ({filteredAdminProducts.length} / {products.length})
                  </h2>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    Only products marked &ldquo;Approved&rdquo; and &ldquo;Available&rdquo; appear on the public /menu page.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'ALL', label: `All (${products.length})` },
                    { id: 'needs_review', label: `Needs Review (${verificationCounts.needsReview})` },
                    { id: 'verified', label: `Verified (${verificationCounts.verified})` },
                    { id: 'approved', label: `Approved (${verificationCounts.approved})` },
                    { id: 'disabled', label: `Disabled (${verificationCounts.disabled})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() =>
                        setProductReviewFilter(
                          tab.id as 'ALL' | ReviewStatus | 'disabled'
                        )
                      }
                      className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider border ${
                        productReviewFilter === tab.id
                          ? 'bg-[#B51E24] border-[#B51E24] text-white'
                          : 'bg-[#0B0B0C] border-white/15 text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={importing}
                    onClick={handleImportOfficialCatalog}
                    className="px-3.5 py-1.5 bg-[#0B0B0C] hover:bg-[#1B1B1F] border border-[#B51E24]/70 text-white text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
                  >
                    {importing ? 'Syncing...' : 'Sync P2–P8 Assets'}
                  </button>
                </div>
              </div>

              {filteredAdminProducts.length === 0 ? (
                <p className="text-sm text-[#A1A1AA]">
                  No products match this verification filter.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase tracking-wider text-[#A1A1AA] border-b border-white/10">
                      <tr>
                        <th className="py-3 pr-4">Photo</th>
                        <th className="py-3 pr-4">Item</th>
                        <th className="py-3 pr-4">Category</th>
                        <th className="py-3 pr-4">Price</th>
                        <th className="py-3 pr-4">Verification</th>
                        <th className="py-3 pr-4">Visibility</th>
                        <th className="py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredAdminProducts.map((prod) => {
                        const reviewStatus = prod.reviewStatus || 'approved';
                        return (
                          <tr key={prod.id}>
                            <td className="py-3 pr-4">
                              <div className="w-16 h-12 bg-[#0B0B0C] border border-white/10 flex items-center justify-center p-1 overflow-hidden">
                                {prod.imageUrl ? (
                                  <img
                                    src={prod.imageUrl}
                                    alt={prod.name}
                                    loading="lazy"
                                    className="max-h-full max-w-full object-contain"
                                  />
                                ) : (
                                  <span className="text-[10px] uppercase tracking-wider text-amber-400 text-center">
                                    No photo
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 pr-4">
                              <p className="font-semibold text-white">{prod.name}</p>
                              {prod.nameAr && (
                                <p className="text-xs text-[#A1A1AA]" dir="rtl">
                                  {prod.nameAr}
                                </p>
                              )}
                              {prod.sourcePage && (
                                <span className="text-[10px] uppercase tracking-wider text-[#A1A1AA]/70">
                                  Source {prod.sourcePage}
                                </span>
                              )}
                            </td>
                            <td className="py-3 pr-4 text-xs uppercase tracking-wider text-[#A1A1AA]">
                              {prod.categoryId}
                            </td>
                            <td className="py-3 pr-4 text-white whitespace-nowrap">
                              {formatJod(prod.price)}
                              {prod.mealPrice
                                ? ` / ${formatJod(prod.mealPrice)}`
                                : ''}
                            </td>
                            <td className="py-3 pr-4">
                              <select
                                aria-label={`Review status for ${prod.name}`}
                                value={reviewStatus}
                                onChange={(e) =>
                                  void handleSetProductReviewStatus(
                                    prod,
                                    e.target.value as ReviewStatus
                                  )
                                }
                                className={`px-2.5 py-1 text-[11px] uppercase tracking-wider border ${
                                  reviewStatus === 'approved'
                                    ? 'border-emerald-500/40 text-emerald-300 bg-emerald-950/40'
                                    : reviewStatus === 'verified'
                                    ? 'border-sky-500/40 text-sky-300 bg-sky-950/40'
                                    : 'border-amber-500/50 text-amber-300 bg-amber-950/40'
                                }`}
                              >
                                <option value="needs_review">Needs review</option>
                                <option value="verified">Verified</option>
                                <option value="approved">Approved</option>
                              </select>
                            </td>
                            <td className="py-3 pr-4 space-x-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleToggleProductField(prod, 'available')
                                }
                                className={`px-2.5 py-1 text-[11px] uppercase tracking-wider border ${
                                  prod.available
                                    ? 'border-emerald-500/40 text-emerald-300 bg-emerald-950/30'
                                    : 'border-white/15 text-[#A1A1AA] bg-[#0B0B0C]'
                                }`}
                              >
                                {prod.available ? 'Available' : 'Disabled'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleToggleProductField(prod, 'featured')
                                }
                                className={`px-2.5 py-1 text-[11px] uppercase tracking-wider border ${
                                  prod.featured
                                    ? 'border-[#B51E24] text-white bg-[#B51E24]/30'
                                    : 'border-white/15 text-[#A1A1AA] bg-[#0B0B0C]'
                                }`}
                              >
                                {prod.featured ? 'Featured' : 'Standard'}
                              </button>
                            </td>
                            <td className="py-3 text-right space-x-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setEditingProduct(prod)}
                                className="px-3 py-1 bg-[#0B0B0C] border border-white/15 text-xs uppercase tracking-wider text-white hover:border-[#B51E24]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(prod)}
                                aria-label={`Delete ${prod.name}`}
                                className="p-1.5 text-[#A1A1AA] hover:text-[#D6282F]"
                              >
                                <Trash2 className="w-4 h-4 inline" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Categories Manager */}
            <div className="bg-[#141416] border border-white/10 p-6 space-y-4">
              <h2 className="font-display text-2xl text-white">
                MENU CATEGORIES
              </h2>
              <form
                onSubmit={handleSaveCategory}
                className="flex flex-wrap items-end gap-3"
              >
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Category Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newCategory.name}
                    onChange={(e) =>
                      setNewCategory((c) => ({ ...c, name: e.target.value }))
                    }
                    placeholder="e.g. BCafe Specials"
                    className="px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Arabic Name
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={newCategory.nameAr || ''}
                    onChange={(e) =>
                      setNewCategory((c) => ({ ...c, nameAr: e.target.value }))
                    }
                    className="px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Order
                  </label>
                  <input
                    type="number"
                    value={newCategory.sortOrder}
                    onChange={(e) =>
                      setNewCategory((c) => ({
                        ...c,
                        sortOrder: Number(e.target.value),
                      }))
                    }
                    className="w-24 px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-wider"
                >
                  Save Category
                </button>
              </form>

              <div className="flex flex-wrap gap-2 pt-2">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="px-3.5 py-2 bg-[#0B0B0C] border border-white/15 flex items-center gap-3 text-xs"
                  >
                    <span className="font-semibold text-white">{cat.name}</span>
                    <button
                      type="button"
                      aria-label={`Delete category ${cat.name}`}
                      onClick={async () => {
                        await deleteCategoryDoc(cat.id);
                        await refreshCatalog();
                        flashSuccess(`Removed category ${cat.name}.`);
                      }}
                      className="text-[#A1A1AA] hover:text-[#D6282F]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Official Menu Sheet Image Upload & Manager */}
            <div className="bg-[#141416] border border-white/10 p-6 space-y-5">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-[#D6282F]" />
                <h2 className="font-display text-2xl text-white">
                  OFFICIAL MENU BOARD SHEETS
                </h2>
              </div>

              <form
                onSubmit={handleSaveMenuSheet}
                className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
              >
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Sheet Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newSheet.title}
                    onChange={(e) =>
                      setNewSheet((s) => ({ ...s, title: e.target.value }))
                    }
                    placeholder="e.g. Seasonal Combos Board"
                    className="w-full px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Category Label *
                  </label>
                  <input
                    type="text"
                    required
                    value={newSheet.category}
                    onChange={(e) =>
                      setNewSheet((s) => ({ ...s, category: e.target.value }))
                    }
                    className="w-full px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Image File or URL *
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={newSheet.imageUrl}
                      onChange={(e) =>
                        setNewSheet((s) => ({ ...s, imageUrl: e.target.value }))
                      }
                      placeholder="/assets/aistudio/... or URL"
                      className="flex-1 px-3 py-2 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                    />
                    <label className="px-3 py-2 bg-[#0B0B0C] border border-white/20 text-xs uppercase tracking-wider text-white cursor-pointer hover:border-[#B51E24] flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingSheetImg ? '...' : 'Upload'}
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadImage(f, 'menu-sheets');
                        }}
                      />
                    </label>
                  </div>
                </div>
                <button
                  type="submit"
                  className="py-2.5 px-5 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-wider"
                >
                  Add / Update Sheet
                </button>
              </form>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                {menuSheets.map((sheet) => (
                  <div
                    key={sheet.id}
                    className="bg-[#0B0B0C] border border-white/10 p-2.5 flex flex-col justify-between space-y-2"
                  >
                    <img
                      src={sheet.imageUrl}
                      alt={sheet.title}
                      className="w-full aspect-[3/4] object-contain"
                    />
                    <div>
                      <p className="text-[11px] font-semibold text-white line-clamp-1">
                        {sheet.title}
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteMenuSheetDoc(sheet.id);
                          await refreshCatalog();
                          flashSuccess(`Removed sheet ${sheet.title}.`);
                        }}
                        className="mt-1 text-[11px] uppercase tracking-wider text-[#D6282F] hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SETTINGS */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-[#141416] border border-white/10 p-6 sm:p-8 space-y-6"
          >
            <h2 className="font-display text-3xl text-white">
              RESTAURANT SETTINGS &amp; PUBLIC INFO
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Restaurant Name *
                </label>
                <input
                  type="text"
                  required
                  value={settingsDraft.name}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, name: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Official Phone Number
                </label>
                <input
                  type="text"
                  value={settingsDraft.phone || ''}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, phone: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Primary Branch Name
                </label>
                <input
                  type="text"
                  value={settingsDraft.branchName || ''}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      branchName: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Opening Hours
                </label>
                <input
                  type="text"
                  value={settingsDraft.openingHours || ''}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      openingHours: e.target.value,
                    }))
                  }
                  placeholder="e.g. Daily 11:30 AM – 3:30 AM"
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Address
                </label>
                <input
                  type="text"
                  value={settingsDraft.address || ''}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, address: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Google Maps Link
                </label>
                <input
                  type="url"
                  value={settingsDraft.mapsUrl || ''}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, mapsUrl: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Tagline
                </label>
                <input
                  type="text"
                  value={settingsDraft.tagline || ''}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, tagline: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Instagram URL
                </label>
                <input
                  type="url"
                  value={settingsDraft.instagramUrl || ''}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      instagramUrl: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Facebook URL
                </label>
                <input
                  type="url"
                  value={settingsDraft.facebookUrl || ''}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      facebookUrl: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Homepage Brand Story Headline
                </label>
                <input
                  type="text"
                  value={settingsDraft.storyHeadline || ''}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      storyHeadline: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Homepage Brand Story Copy
                </label>
                <textarea
                  rows={3}
                  value={settingsDraft.storyBody || ''}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      storyBody: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs uppercase tracking-wider">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsDraft.pickupEnabled}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      pickupEnabled: e.target.checked,
                    }))
                  }
                />
                Enable Online Pickup Orders
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsDraft.deliveryEnabled}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      deliveryEnabled: e.target.checked,
                    }))
                  }
                />
                Enable Online Delivery Orders
              </label>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-7 py-3.5 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-[0.18em] transition-colors disabled:opacity-50"
            >
              {savingSettings ? 'Saving Settings...' : 'Save Restaurant Settings'}
            </button>
          </form>
        )}
      </div>

      {/* ORDER DETAILS & CUSTOMER CONTACT MODAL */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Order details for ${selectedOrder.orderNumber}`}
        >
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#141416] border border-white/15 p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D6282F]">
                  Order Details &amp; Customer Contact
                </p>
                <h2 className="font-display text-3xl sm:text-4xl text-white mt-0.5">
                  #{selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Placed {new Date(selectedOrder.createdAt).toLocaleString()} •{' '}
                  <span className="uppercase text-white font-semibold">
                    {selectedOrder.fulfillmentType}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details modal"
                className="p-2 bg-[#0B0B0C] border border-white/15 text-[#A1A1AA] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer Info + Location */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#0B0B0C] border border-white/10 p-4 text-sm">
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                  Customer
                </p>
                <p className="font-semibold text-white">
                  {selectedOrder.customerName}
                </p>
                <p className="text-[#D6282F] font-medium">
                  {selectedOrder.customerPhone}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                  Order Status
                </p>
                <select
                  aria-label="Modal order status"
                  value={selectedOrder.status}
                  onChange={(e) =>
                    void handleOrderStatusChange(
                      selectedOrder.id,
                      e.target.value as OrderStatus
                    )
                  }
                  className="w-full px-3 py-2 bg-[#141416] border border-white/20 text-xs font-bold uppercase tracking-wider text-white"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {selectedOrder.fulfillmentType === 'delivery' && (
                <div className="sm:col-span-2 pt-3 border-t border-white/10 space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                    Delivery Location &amp; Instructions
                  </p>
                  {selectedOrder.deliveryAddress && (
                    <p className="text-white">{selectedOrder.deliveryAddress}</p>
                  )}
                  {selectedOrder.deliveryDetails && (
                    <p className="text-xs text-[#A1A1AA]">
                      {[
                        selectedOrder.deliveryDetails.street &&
                          `Street: ${selectedOrder.deliveryDetails.street}`,
                        selectedOrder.deliveryDetails.building &&
                          `Building: ${selectedOrder.deliveryDetails.building}`,
                        selectedOrder.deliveryDetails.floor &&
                          `Floor: ${selectedOrder.deliveryDetails.floor}`,
                        selectedOrder.deliveryDetails.apartment &&
                          `Apartment: ${selectedOrder.deliveryDetails.apartment}`,
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  )}
                  {isValidCoordinatePair(
                    selectedOrder.latitude,
                    selectedOrder.longitude
                  ) && (
                    <p className="text-xs font-mono text-emerald-300">
                      GPS Pin: {selectedOrder.latitude!.toFixed(5)},{' '}
                      {selectedOrder.longitude!.toFixed(5)}
                    </p>
                  )}
                </div>
              )}

              {selectedOrder.notes && (
                <div className="sm:col-span-2 pt-2 border-t border-white/10">
                  <p className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                    Special Instructions
                  </p>
                  <p className="text-xs text-white mt-0.5 italic">
                    {selectedOrder.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Items & Totals */}
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-white">
                Ordered Items
              </p>
              <ul className="divide-y divide-white/10 bg-[#0B0B0C] border border-white/10">
                {selectedOrder.items.map((item, idx) => (
                  <li
                    key={`${selectedOrder.id}-modal-${idx}`}
                    className="px-4 py-3 flex items-center justify-between text-sm"
                  >
                    <span>
                      <span className="font-bold text-[#D6282F]">
                        {item.quantity}x
                      </span>{' '}
                      {item.name}{' '}
                      {item.variantLabel ? (
                        <span className="text-xs text-[#A1A1AA]">
                          ({item.variantLabel})
                        </span>
                      ) : null}
                    </span>
                    <span className="font-semibold text-white">
                      {formatJod(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between text-base font-bold pt-1">
                <span className="text-[#A1A1AA]">Order Total (Tax Included)</span>
                <span className="text-[#D6282F] font-display text-2xl">
                  {formatJod(selectedOrder.total)}
                </span>
              </div>
            </div>

            {/* Direct Contact & Editable WhatsApp Confirmation */}
            <div className="bg-[#0B0B0C] border border-white/15 p-4 space-y-4">
              <div>
                <label
                  htmlFor="modal-whatsapp-msg"
                  className="block text-xs font-bold uppercase tracking-wider text-white mb-1.5"
                >
                  WhatsApp Customer Message (Editable)
                </label>
                <textarea
                  id="modal-whatsapp-msg"
                  rows={3}
                  value={whatsAppDraft}
                  onChange={(e) => setWhatsAppDraft(e.target.value)}
                  className="w-full px-3 py-2 bg-[#141416] border border-white/15 text-xs text-white leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={`tel:${selectedOrder.customerPhone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  Call Customer
                </a>

                <a
                  href={buildOrderWhatsAppUrl(
                    selectedOrder.customerPhone,
                    whatsAppDraft
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Contact via WhatsApp
                </a>

                {isValidCoordinatePair(
                  selectedOrder.latitude,
                  selectedOrder.longitude
                ) && (
                  <a
                    href={
                      selectedOrder.mapLocationUrl ||
                      buildGoogleMapsPinUrl(
                        selectedOrder.latitude!,
                        selectedOrder.longitude!
                      )
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#141416] hover:bg-[#1B1B1F] border border-white/20 text-white text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-[#D6282F]" />
                    View Customer Location
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => void handleCopyCustomerDetails(selectedOrder)}
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#141416] hover:bg-[#1B1B1F] border border-white/20 text-white text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  {copiedOrderId === selectedOrder.id ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4 text-[#A1A1AA]" />
                  )}
                  {copiedOrderId === selectedOrder.id
                    ? 'Details Copied!'
                    : 'Copy Customer Details'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
