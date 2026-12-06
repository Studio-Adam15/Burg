import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  Plus,
  UtensilsCrossed,
} from 'lucide-react';
import craftSidesImg from '../assets/images/burgerizz_craft_sides_1796570007417.jpg';
import crispyChickenImg from '../assets/images/burgerizz_crispy_chicken_1796570006161.jpg';
import heroBurgerImg from '../assets/images/burgerizz_hero_double_1796570006147.jpg';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { useCart } from '../context/CartContext';
import { useRestaurant } from '../context/RestaurantContext';
import {
  OFFICIAL_LOGO_URL,
  VERIFIED_BRANCHES,
  VERIFIED_EXTERNAL_LINKS,
} from '../data/verifiedBurgerizzData';
import { Product } from '../types/burgerizz';
import { filterPublicApprovedProducts, formatJod } from '../utils/cartLogic';

gsap.registerPlugin(ScrollTrigger);

export const HomePage: React.FC = () => {
  const { settings, products } = useRestaurant();
  const { addToCart } = useCart();
  const rootRef = useRef<HTMLDivElement>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const featuredProducts = filterPublicApprovedProducts(products)
    .filter((p) => p.featured)
    .slice(0, 4);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 32,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: 'power3.out',
      });

      gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.7,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 85%',
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const cleanPhone = settings.phone ? settings.phone.replace(/\s+/g, '') : '';
  const logoSrc = settings.logoUrl || OFFICIAL_LOGO_URL;

  return (
    <div ref={rootRef} className="bg-[#0B0B0C] text-white">
      {/* SECTION 1: CINEMATIC HERO (NO MENU BOARDS ON HOMEPAGE) */}
      <section className="relative min-h-[90vh] pt-28 pb-16 flex items-center overflow-hidden border-b border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_44%,rgba(181,30,36,0.24),transparent_58%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bgz-grain opacity-35"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-6">
            <p className="hero-stagger text-xs font-bold uppercase tracking-[0.28em] text-[#D6282F]">
              BURGERIZZ • بيرغرايز • AMMAN, JORDAN
            </p>
            <h1 className="hero-stagger font-display text-6xl sm:text-7xl lg:text-[6rem] leading-[0.92] tracking-tight text-white uppercase">
              BOLD.
              <br />
              UNAPOLOGETIC.
              <br />
              <span className="text-[#B51E24]">BURGERIZZ.</span>
            </h1>
            <p className="hero-stagger text-base sm:text-lg text-[#A1A1AA] max-w-xl leading-relaxed">
              {settings.tagline ||
                'Amman’s bold burger house crafted since 2016. Seared beef burgers, crispy chicken fillets, signature sauces, and BCafe drinks across Amman.'}
            </p>

            <div className="hero-stagger flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/menu"
                className="inline-flex items-center gap-3 px-8 py-4 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-[0.2em] transition-colors"
              >
                Explore Menu
                <ArrowRight className="w-4 h-4" />
              </Link>

              {settings.phone && (
                <a
                  href={`tel:${cleanPhone}`}
                  className="inline-flex items-center gap-3 px-7 py-4 bg-[#141416] hover:bg-[#1B1B1F] border border-white/20 text-white text-xs font-bold uppercase tracking-[0.2em] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#D6282F]" />
                  Call Us
                </a>
              )}
            </div>

            <div className="hero-stagger pt-4 flex flex-wrap items-center gap-x-8 gap-y-2 text-xs uppercase tracking-[0.16em] text-[#A1A1AA]">
              <span>Founded 2016 • Amman</span>
              <span>Operated by FEFFS</span>
              <span>{VERIFIED_BRANCHES.length} Verified Amman Locations</span>
            </div>
          </div>

          {/* Right Editorial Photography Composition */}
          <div className="lg:col-span-6 hero-stagger">
            <div className="relative bg-[#141416] border border-white/10 p-3 sm:p-4 shadow-2xl">
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B0B0C]">
                <img
                  src={heroBurgerImg}
                  alt="Signature flame-seared double beef cheeseburger at BURGERIZZ Amman"
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0C]/85 via-transparent to-transparent"
                />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="w-11 h-11 rounded-full overflow-hidden border border-[#B51E24] bg-[#B51E24] shrink-0">
                      <img
                        src={logoSrc}
                        alt="Official BURGERIZZ Logo"
                        className="w-full h-full object-cover scale-[1.18]"
                      />
                    </span>
                    <div>
                      <p className="font-display text-2xl tracking-wider text-white leading-none">
                        BURGERIZZ®
                      </p>
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#A1A1AA] mt-0.5">
                        Flame-Seared Craft Burgers
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/menu"
                    className="px-4 py-2 bg-[#B51E24] hover:bg-[#99181D] text-white text-[11px] font-bold uppercase tracking-[0.16em] transition-colors shrink-0"
                  >
                    See Menu →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE STRIP */}
      <div className="bg-[#B51E24] py-3 overflow-hidden border-b border-white/10">
        <div className="bgz-marquee-track text-white font-display text-xl tracking-[0.14em] uppercase">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-10 pr-10">
              <span>BURGERIZZ AMMAN</span>
              <span>•</span>
              <span>CRAFTED SINCE 2016</span>
              <span>•</span>
              <span>BEEF &amp; CHICKEN BURGERS</span>
              <span>•</span>
              <span>CRISPY SIDES &amp; TENDERS</span>
              <span>•</span>
              <span>HEALTHY MEALS &amp; BCAFE</span>
              <span>•</span>
              <span>PICKUP &amp; DELIVERY</span>
              <span>•</span>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 2: BRAND STORY */}
      <section
        id="story"
        className="reveal-section py-20 sm:py-24 border-b border-white/10 bg-[#0B0B0C]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D6282F]">
              Our Story
            </p>
            <h2 className="font-display text-4xl sm:text-6xl leading-[0.95] text-white uppercase">
              {settings.storyHeadline || 'CRAFTED IN AMMAN SINCE 2016.'}
            </h2>
            <p className="text-base text-[#A1A1AA] leading-relaxed">
              {settings.storyBody ||
                'Founded in 2016 in Amman, Jordan and operated by FEFFS (Food Experts for Food Systems), BURGERIZZ built its reputation on bold beef and chicken burgers, crispy sides, and BCafe drinks.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
              <div className="bg-[#141416] border border-white/10 p-5">
                <p className="font-display text-3xl text-white">2016</p>
                <p className="text-xs uppercase tracking-wider text-[#A1A1AA] mt-1">
                  Founded in Amman
                </p>
              </div>
              <div className="bg-[#141416] border border-white/10 p-5">
                <p className="font-display text-3xl text-white">2022</p>
                <p className="text-xs uppercase tracking-wider text-[#A1A1AA] mt-1">
                  BCafe Launched
                </p>
              </div>
              <div className="bg-[#141416] border border-white/10 p-5">
                <p className="font-display text-3xl text-white">11+</p>
                <p className="text-xs uppercase tracking-wider text-[#A1A1AA] mt-1">
                  Amman Locations
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#141416] border border-white/10 p-8 sm:p-10 space-y-6">
            <div className="flex items-center gap-4">
              <img
                src={logoSrc}
                alt="BURGERIZZ Emblem"
                className="w-16 h-16 rounded-full object-cover border border-white/15"
              />
              <div>
                <h3 className="font-display text-2xl text-white tracking-wide">
                  FEFFS HOSPITALITY
                </h3>
                <p className="text-xs uppercase tracking-widest text-[#A1A1AA]">
                  Food Experts for Food Systems
                </p>
              </div>
            </div>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              From our headquarters on Shatt Al-Arab Street in Um Uthaina to
              neighborhood kitchens in Khalda, Abdoun, City Mall, Mecca Mall,
              and Queen Alia International Airport, BURGERIZZ brings consistent
              menu standards and bold Jordanian hospitality to every order.
            </p>
            <div className="flex flex-wrap items-center gap-6 pt-2">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-[0.18em] transition-colors"
              >
                Explore Menu <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#D6282F] hover:text-white transition-colors"
              >
                Verified Locations <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: FEATURED FAVORITES (ONLY IF CONFIGURED BY ADMIN IN FIRESTORE) */}
      {featuredProducts.length > 0 && (
        <section className="reveal-section py-20 sm:py-24 border-b border-white/10 bg-[#141416]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D6282F]">
                  Signature Picks
                </p>
                <h2 className="font-display text-4xl sm:text-6xl text-white uppercase">
                  FEATURED FAVORITES
                </h2>
              </div>
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-[0.18em] transition-colors self-start md:self-auto"
              >
                <UtensilsCrossed className="w-4 h-4" />
                Explore Menu
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((product) => (
                <article
                  key={product.id}
                  className="bg-[#0B0B0C] border border-white/10 hover:border-[#B51E24]/70 transition-colors flex flex-col justify-between p-5"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(product)}
                      className="w-full text-left group"
                    >
                      <div className="aspect-[4/3] w-full bg-[#141416] border border-white/5 overflow-hidden mb-4 flex items-center justify-center p-2">
                        <img
                          src={product.imageUrl || logoSrc}
                          alt={product.name}
                          loading="lazy"
                          className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      {product.nameAr && (
                        <p className="text-xs text-[#D6282F] font-medium" dir="rtl">
                          {product.nameAr}
                        </p>
                      )}
                      <h3 className="font-display text-2xl text-white tracking-wide mt-1">
                        {product.name}
                      </h3>
                      {product.description && (
                        <p className="text-xs text-[#A1A1AA] mt-2 line-clamp-2 leading-relaxed">
                          {product.description}
                        </p>
                      )}
                    </button>
                  </div>

                  <div className="pt-5 mt-5 border-t border-white/10 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-[#A1A1AA] block">
                        {product.priceLabel || 'Regular'}
                      </span>
                      <span className="text-base font-bold text-white">
                        {formatJod(product.price)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => addToCart(product, false, 1)}
                      aria-label={`Add ${product.name} to order`}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Order
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 4: EDITORIAL FOOD PHOTOGRAPHY */}
      <section
        id="photography"
        className="reveal-section py-20 sm:py-24 border-b border-white/10 bg-[#0B0B0C]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D6282F]">
                From The Grill
              </p>
              <h2 className="font-display text-4xl sm:text-6xl text-white uppercase">
                BUILT ON REAL INGREDIENTS
              </h2>
            </div>
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-[0.18em] transition-colors self-start md:self-auto"
            >
              <UtensilsCrossed className="w-4 h-4" />
              Explore Full Menu
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="bg-[#141416] border border-white/10 overflow-hidden flex flex-col">
              <div className="aspect-[4/3] overflow-hidden bg-[#0B0B0C]">
                <img
                  src={heroBurgerImg}
                  alt="Flame-seared beef burger with melted cheddar and toasted brioche bun"
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <div className="p-6 space-y-2">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#D6282F] font-semibold">
                  Beef Craft
                </p>
                <h3 className="font-display text-2xl text-white tracking-wide">
                  SEARED BEEF BURGERS
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">
                  Thick seared beef patties, melted cheddar, caramelized edges,
                  and signature house sauces on toasted brioche.
                </p>
              </div>
            </article>

            <article className="bg-[#141416] border border-white/10 overflow-hidden flex flex-col">
              <div className="aspect-[4/3] overflow-hidden bg-[#0B0B0C]">
                <img
                  src={crispyChickenImg}
                  alt="Crispy golden fried chicken fillet burger with fresh slaw"
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <div className="p-6 space-y-2">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#D6282F] font-semibold">
                  Crispy Poultry
                </p>
                <h3 className="font-display text-2xl text-white tracking-wide">
                  CRUNCHY CHICKEN FILLETS
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">
                  Hand-breaded golden chicken fillets paired with crisp slaw,
                  pickles, and bold spices.
                </p>
              </div>
            </article>

            <article className="bg-[#141416] border border-white/10 overflow-hidden flex flex-col">
              <div className="aspect-[4/3] overflow-hidden bg-[#0B0B0C]">
                <img
                  src={craftSidesImg}
                  alt="Seasoned curly fries, crispy chicken tenders, and dipping sauces"
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <div className="p-6 space-y-2">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#D6282F] font-semibold">
                  Sides &amp; Tenders
                </p>
                <h3 className="font-display text-2xl text-white tracking-wide">
                  CURLY FRIES &amp; SAUCES
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">
                  Crispy curly fries, chicken tenders, mozzarella sticks, salads,
                  and BCafe milkshakes prepared fresh to order.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* SECTION 5: WHY BURGERIZZ */}
      <section className="reveal-section py-20 sm:py-24 border-b border-white/10 bg-[#141416]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D6282F]">
              Why BURGERIZZ
            </p>
            <h2 className="font-display text-4xl sm:text-6xl text-white uppercase">
              TRANSPARENT. FRESH. DIRECT.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#0B0B0C] border border-white/10 p-7 space-y-3">
              <p className="font-display text-3xl text-[#D6282F]">01</p>
              <h3 className="font-display text-2xl text-white tracking-wide">
                TRANSPARENT MENU PRICING
              </h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Every item, sandwich, meal upgrade, and drink carries clear JOD
                pricing inclusive of sales tax—viewable anytime on our official
                menu page.
              </p>
            </div>
            <div className="bg-[#0B0B0C] border border-white/10 p-7 space-y-3">
              <p className="font-display text-3xl text-[#D6282F]">02</p>
              <h3 className="font-display text-2xl text-white tracking-wide">
                WIDE AMMAN PRESENCE
              </h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Serving Um Uthaina, Khalda, Abdoun, 7th Circle, City Mall, Mecca
                Mall, Jubeiha, Marj Al-Hamam, and Queen Alia International Airport.
              </p>
            </div>
            <div className="bg-[#0B0B0C] border border-white/10 p-7 space-y-3">
              <p className="font-display text-3xl text-[#D6282F]">03</p>
              <h3 className="font-display text-2xl text-white tracking-wide">
                PINPOINT DELIVERY &amp; PICKUP
              </h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Order directly with GPS or interactive map pinning so our kitchen
                and delivery riders locate your building accurately.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: LOCATION & CONTACT PREVIEW */}
      <section className="reveal-section py-20 sm:py-24 bg-[#0B0B0C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 bg-[#141416] border border-white/10 p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D6282F]">
                Visit &amp; Contact
              </p>
              <h2 className="font-display text-4xl sm:text-5xl text-white uppercase leading-none">
                FIND BURGERIZZ IN AMMAN
              </h2>

              <div className="space-y-4 pt-2 text-sm text-[#A1A1AA]">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#D6282F] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-white font-semibold">
                      {settings.branchName || 'Um Uthaina HQ & Amman Branches'}
                    </p>
                    <p className="mt-1">
                      {settings.address ||
                        'Complex No. 24, Shatt Al-Arab Street, Um Uthaina, Amman, Jordan'}
                    </p>
                  </div>
                </div>

                {settings.phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-[#D6282F] shrink-0" />
                    <a
                      href={`tel:${cleanPhone}`}
                      className="text-white hover:text-[#D6282F] font-semibold transition-colors"
                    >
                      {settings.phone}
                    </a>
                  </div>
                )}

                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#D6282F] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-white font-semibold">Opening Hours</p>
                    <p className="mt-0.5">
                      {settings.openingHours && settings.openingHours.trim()
                        ? settings.openingHours
                        : 'Configurable by restaurant admin — call hotline for current branch hours.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-4 border-t border-white/10">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-widest transition-colors"
              >
                <UtensilsCrossed className="w-4 h-4" />
                Explore Menu
              </Link>
              <a
                href={settings.mapsUrl || VERIFIED_EXTERNAL_LINKS.googleMapsShare}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#0B0B0C] hover:bg-[#1B1B1F] border border-white/20 text-white text-xs font-bold uppercase tracking-widest transition-colors"
              >
                <Navigation className="w-4 h-4 text-[#D6282F]" />
                Get Directions
              </a>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#0B0B0C] hover:bg-[#1B1B1F] border border-white/15 text-xs font-bold uppercase tracking-widest text-[#A1A1AA] hover:text-white transition-colors"
              >
                All Branches <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#141416] border border-white/10 min-h-[360px] flex flex-col">
            <iframe
              title="BURGERIZZ Amman Locations Map"
              src={VERIFIED_EXTERNAL_LINKS.googleMapsSearchEmbed}
              loading="lazy"
              className="w-full h-full min-h-[360px] border-0 grayscale contrast-125 opacity-90"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
};
