import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Phone, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useRestaurant } from '../context/RestaurantContext';
import { OFFICIAL_LOGO_URL } from '../data/verifiedBurgerizzData';

export const Navbar: React.FC = () => {
  const { settings } = useRestaurant();
  const { totals, openCart } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const handleHashLink = (hashId: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${hashId}`);
      return;
    }
    const target = document.getElementById(hashId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const logoSrc = settings.logoUrl || OFFICIAL_LOGO_URL;
  const isHome = location.pathname === '/';
  const isMenu = location.pathname === '/menu';
  const isContact = location.pathname === '/contact';

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
        scrolled || !isHome
          ? 'bg-[#0B0B0C]/92 backdrop-blur-md border-b border-white/10'
          : 'bg-gradient-to-b from-[#0B0B0C]/90 via-[#0B0B0C]/55 to-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Left: Official Logo + Brand */}
        <Link
          to="/"
          aria-label="BURGERIZZ Home"
          className="flex items-center gap-3 group shrink-0"
        >
          <span className="w-11 h-11 rounded-full overflow-hidden border border-[#B51E24]/70 bg-[#B51E24] shrink-0 transition-transform duration-300 group-hover:scale-105">
            <img
              src={logoSrc}
              alt="BURGERIZZ Logo"
              className="w-full h-full object-cover scale-[1.18]"
            />
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-display text-2xl tracking-wider text-white">
              {settings.name || 'BURGERIZZ'}
            </span>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#A1A1AA]">
              Amman • Est. 2016
            </span>
          </div>
        </Link>

        {/* Center: Clean Public Navigation (Zero Admin Links) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-8"
        >
          <Link
            to="/"
            className={`text-xs font-semibold uppercase tracking-[0.16em] transition-colors ${
              isHome && !location.hash
                ? 'text-white'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Home
          </Link>
          <button
            type="button"
            onClick={() => handleHashLink('story')}
            className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A1A1AA] hover:text-white transition-colors"
          >
            Our Story
          </button>
          <button
            type="button"
            onClick={() => handleHashLink('photography')}
            className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A1A1AA] hover:text-white transition-colors"
          >
            Kitchen Craft
          </button>
          <Link
            to="/contact"
            className={`text-xs font-semibold uppercase tracking-[0.16em] transition-colors ${
              isContact ? 'text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Contact
          </Link>
        </nav>

        {/* Right: Primary CTA + Cart + Mobile Menu */}
        <div className="flex items-center gap-3">
          <Link
            to="/menu"
            className={`hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-xs font-bold uppercase tracking-[0.15em] transition-colors bg-[#B51E24] hover:bg-[#99181D] text-white ${
              isMenu ? 'ring-1 ring-white/50' : ''
            }`}
          >
            Explore Menu
          </Link>

          <button
            type="button"
            onClick={openCart}
            aria-label={`Open order cart (${totals.itemCount} items)`}
            className="relative inline-flex items-center gap-2 px-3.5 py-2.5 bg-[#141416] hover:bg-[#1B1B1F] border border-white/15 text-white transition-colors"
          >
            <ShoppingBag className="w-4 h-4 text-[#D6282F]" />
            <span className="hidden md:inline text-xs font-semibold uppercase tracking-wider">
              Order
            </span>
            {totals.itemCount > 0 && (
              <span
                data-testid="cart-badge"
                className="min-w-5 h-5 px-1.5 bg-[#B51E24] text-white text-[11px] font-bold flex items-center justify-center rounded-full"
              >
                {totals.itemCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center p-2.5 bg-[#141416] border border-white/15 text-white"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#0B0B0C] border-b border-white/10 px-4 py-6 space-y-4">
          <div className="flex flex-col space-y-3">
            <Link
              to="/"
              className="py-2 text-sm font-semibold uppercase tracking-widest text-white border-b border-white/5"
            >
              Home
            </Link>
            <Link
              to="/menu"
              className="py-2 text-sm font-semibold uppercase tracking-widest text-[#D6282F] border-b border-white/5"
            >
              Explore Menu
            </Link>
            <button
              type="button"
              onClick={() => handleHashLink('story')}
              className="py-2 text-left text-sm font-semibold uppercase tracking-widest text-[#A1A1AA] border-b border-white/5"
            >
              Our Story
            </button>
            <button
              type="button"
              onClick={() => handleHashLink('photography')}
              className="py-2 text-left text-sm font-semibold uppercase tracking-widest text-[#A1A1AA] border-b border-white/5"
            >
              Kitchen Craft
            </button>
            <Link
              to="/contact"
              className="py-2 text-sm font-semibold uppercase tracking-widest text-[#A1A1AA]"
            >
              Contact &amp; Locations
            </Link>
          </div>
          {settings.phone && (
            <a
              href={`tel:${settings.phone.replace(/\s+/g, '')}`}
              className="w-full inline-flex items-center justify-center gap-2 py-3 bg-[#141416] border border-white/15 text-xs font-semibold uppercase tracking-widest text-white"
            >
              <Phone className="w-4 h-4 text-[#D6282F]" />
              Call Us — {settings.phone}
            </a>
          )}
        </div>
      )}
    </header>
  );
};
