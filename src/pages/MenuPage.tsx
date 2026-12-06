import React, { useMemo, useState } from 'react';
import {
  Archive,
  ChevronDown,
  ChevronUp,
  Expand,
  FileDown,
  Search,
  UtensilsCrossed,
} from 'lucide-react';
import { MenuProductCard } from '../components/MenuProductCard';
import { OfficialSheetLightbox } from '../components/OfficialSheetLightbox';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { useCart } from '../context/CartContext';
import { useRestaurant } from '../context/RestaurantContext';
import { Product } from '../types/burgerizz';
import { filterProducts, filterPublicApprovedProducts } from '../utils/cartLogic';

export const MenuPage: React.FC = () => {
  const { categories, products, menuSheets, loading } = useRestaurant();
  const { addConfiguredToCart } = useCart();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showReferenceBoards, setShowReferenceBoards] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active),
    [categories]
  );

  // Strictly only approved & available products appear on the public menu
  const publicApprovedProducts = useMemo(
    () => filterPublicApprovedProducts(products),
    [products]
  );

  const filteredProducts = useMemo(
    () => filterProducts(publicApprovedProducts, selectedCategory, searchQuery),
    [publicApprovedProducts, selectedCategory, searchQuery]
  );

  const activeSheets = useMemo(
    () => menuSheets.filter((s) => s.active),
    [menuSheets]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const prod of publicApprovedProducts) {
      counts[prod.categoryId] = (counts[prod.categoryId] || 0) + 1;
    }
    return counts;
  }, [publicApprovedProducts]);

  return (
    <div className="bg-[#0B0B0C] text-white min-h-screen pt-24 pb-20">
      {/* MENU HERO BAND */}
      <section className="border-b border-white/10 bg-[#141416] py-12 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#D6282F]">
              BURGERIZZ • Official Online Menu
            </p>
            <h1 className="font-display text-5xl sm:text-7xl leading-[0.95] text-white uppercase">
              ORDER FRESH NOW
            </h1>
            <p className="text-sm sm:text-base text-[#A1A1AA] max-w-2xl">
              Browse individual BURGERIZZ burgers, tenders, sides, healthy meals,
              breakfast, ice cream, and BCafe drinks. All prices are in Jordanian
              Dinar (JOD) inclusive of sales tax.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="bg-[#0B0B0C] border border-white/10 px-5 py-3.5 text-xs uppercase tracking-widest text-[#A1A1AA]">
              <p className="text-white font-bold">
                {publicApprovedProducts.length} Menu Items Ready
              </p>
              <p className="mt-0.5">{activeCategories.length} Categories</p>
            </div>
            <button
              type="button"
              onClick={() => setShowReferenceBoards((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-4 bg-[#0B0B0C] hover:bg-[#1B1B1F] border border-white/15 text-xs font-bold uppercase tracking-wider text-white transition-colors"
            >
              Printed Menu Boards
              {showReferenceBoards ? (
                <ChevronUp className="w-4 h-4 text-[#D6282F]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#D6282F]" />
              )}
            </button>
            <a
              href="/downloads/BURGERIZZ_Official_Menu_HQ.pdf"
              download="BURGERIZZ_Official_Menu_HQ.pdf"
              className="inline-flex items-center gap-2 px-4 py-4 bg-[#B51E24] hover:bg-[#99181D] text-xs font-bold uppercase tracking-wider text-white transition-colors"
            >
              <FileDown className="w-4 h-4" />
              Official Menu PDF
            </a>
          </div>
        </div>
      </section>

      {/* MAIN PRODUCT ORDERING CATALOG */}
      <section className="py-12 bg-[#0B0B0C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl text-white tracking-wide uppercase">
                SELECT YOUR ITEMS
              </h2>
              <p className="text-sm text-[#A1A1AA] mt-1">
                Choose Sandwich or Meal, size, flavor, or add-ons directly on any
                card.
              </p>
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search menu items"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search burgers, tenders, fries..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#141416] border border-white/15 text-sm text-white placeholder:text-white/35"
              />
            </div>
          </div>

          {/* 10 Category Tabs */}
          <div
            role="tablist"
            aria-label="Online ordering categories"
            className="flex sm:flex-wrap overflow-x-auto sm:overflow-visible gap-2 pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 border-b border-white/10 whitespace-nowrap"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 px-4 py-2.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-[#B51E24] border-[#B51E24] text-white'
                  : 'bg-[#141416] border-white/10 text-[#A1A1AA] hover:text-white'
              }`}
            >
              All Items ({publicApprovedProducts.length})
            </button>
            {activeCategories.map((cat) => {
              const count = categoryCounts[cat.id] || 0;
              if (count === 0) return null;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`shrink-0 px-4 py-2.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
                    selectedCategory === cat.id
                      ? 'bg-[#B51E24] border-[#B51E24] text-white'
                      : 'bg-[#141416] border-white/10 text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-80 bg-[#141416] border border-white/10 animate-pulse p-6"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-[#141416] border border-white/10 p-12 text-center space-y-3">
              <UtensilsCrossed className="w-8 h-8 text-[#A1A1AA]/40 mx-auto" />
              <h3 className="font-display text-2xl text-white">
                NO MATCHING ITEMS FOUND
              </h3>
              <p className="text-sm text-[#A1A1AA]">
                Try clearing your search or selecting another category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 bg-[#B51E24] text-white text-xs font-bold uppercase tracking-wider"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <MenuProductCard
                  key={product.id}
                  product={product}
                  onInspect={setSelectedProduct}
                  onAddConfigured={addConfiguredToCart}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* COLLAPSIBLE REFERENCE MENU BOARDS (SECONDARY REFERENCE ONLY) */}
      {showReferenceBoards && (
        <section className="py-12 border-t border-white/10 bg-[#141416]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D6282F]">
                  Reference Assets
                </p>
                <h2 className="font-display text-3xl text-white uppercase">
                  OFFICIAL PRINTED MENU PAGES (P1–P8)
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href="/downloads/BURGERIZZ_Official_Menu_HQ.pdf"
                  download="BURGERIZZ_Official_Menu_HQ.pdf"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#B51E24] hover:bg-[#99181D] text-xs font-bold uppercase tracking-wider text-white transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Download HQ PDF
                </a>
                <a
                  href="/downloads/BURGERIZZ_Official_Menu_Original_Pages.zip"
                  download="BURGERIZZ_Official_Menu_Original_Pages.zip"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B0B0C] hover:bg-[#1B1B1F] border border-white/15 text-xs font-bold uppercase tracking-wider text-white transition-colors"
                >
                  <Archive className="w-3.5 h-3.5 text-[#D6282F]" />
                  Original Pages ZIP
                </a>
                <button
                  type="button"
                  onClick={() => setShowReferenceBoards(false)}
                  className="px-4 py-2 bg-[#0B0B0C] border border-white/15 text-xs uppercase tracking-wider text-[#A1A1AA] hover:text-white"
                >
                  Hide Boards
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {activeSheets.map((sheet, idx) => (
                <button
                  key={sheet.id}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className="bg-[#0B0B0C] border border-white/10 hover:border-[#B51E24] p-2.5 text-left transition-colors group"
                >
                  <div className="relative aspect-[3/4] bg-[#141416] overflow-hidden flex items-center justify-center">
                    <img
                      src={sheet.imageUrl}
                      alt={sheet.title}
                      loading="lazy"
                      className="w-full h-full object-contain"
                    />
                    <span className="absolute bottom-2 right-2 p-1.5 bg-[#0B0B0C]/85 border border-white/15 text-white group-hover:bg-[#B51E24]">
                      <Expand className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-white mt-2 line-clamp-1">
                    {sheet.title}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
      <OfficialSheetLightbox
        sheets={activeSheets}
        activeIndex={lightboxIdx}
        onChangeIndex={setLightboxIdx}
      />
    </div>
  );
};
