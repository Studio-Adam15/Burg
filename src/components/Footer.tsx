import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, MapPin, Phone } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import {
  OFFICIAL_LOGO_URL,
  VERIFIED_EXTERNAL_LINKS,
} from '../data/verifiedBurgerizzData';

export const Footer: React.FC = () => {
  const { settings } = useRestaurant();
  const logoSrc = settings.logoUrl || OFFICIAL_LOGO_URL;
  const cleanPhone = settings.phone ? settings.phone.replace(/\s+/g, '') : '';

  return (
    <footer className="bg-[#080809] border-t border-white/10 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Brand column */}
        <div className="md:col-span-5 space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-full overflow-hidden border border-[#B51E24]/70 bg-[#B51E24] shrink-0">
              <img
                src={logoSrc}
                alt="BURGERIZZ"
                className="w-full h-full object-cover scale-[1.18]"
              />
            </span>
            <div>
              <h2 className="font-display text-2xl tracking-wider">
                {settings.name || 'BURGERIZZ'}
              </h2>
              <p className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA]">
                بيرغرايز • Amman, Jordan
              </p>
            </div>
          </div>
          <p className="text-sm text-[#A1A1AA] max-w-md leading-relaxed">
            {settings.tagline ||
              'Amman’s bold burger house crafted since 2016. Operated by FEFFS (Food Experts for Food Systems).'}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs uppercase tracking-wider text-[#A1A1AA]">
            <a
              href={VERIFIED_EXTERNAL_LINKS.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-white transition-colors"
            >
              burgerizz.com <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={VERIFIED_EXTERNAL_LINKS.linktree}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-white transition-colors"
            >
              Official Links <ExternalLink className="w-3 h-3" />
            </a>
            {settings.instagramUrl && (
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-white transition-colors"
              >
                Instagram <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {settings.facebookUrl && (
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-white transition-colors"
              >
                Facebook <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {/* Navigation (Public routes only) */}
        <div className="md:col-span-3 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white">
            Navigation
          </h3>
          <ul className="space-y-2.5 text-sm text-[#A1A1AA]">
            <li>
              <Link to="/" className="hover:text-white transition-colors">
                Home
              </Link>
            </li>
            <li>
              <Link to="/menu" className="hover:text-white transition-colors">
                Complete Menu &amp; Online Order
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-white transition-colors">
                Contact &amp; Branch Locations
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact */}
        <div className="md:col-span-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white">
            Contact &amp; HQ
          </h3>
          {settings.address && (
            <p className="text-sm text-[#A1A1AA] flex items-start gap-2.5 leading-relaxed">
              <MapPin className="w-4 h-4 text-[#D6282F] shrink-0 mt-1" />
              <span>{settings.address}</span>
            </p>
          )}
          {settings.phone && (
            <a
              href={`tel:${cleanPhone}`}
              className="text-sm text-white hover:text-[#D6282F] flex items-center gap-2.5 font-medium transition-colors"
            >
              <Phone className="w-4 h-4 text-[#D6282F] shrink-0" />
              <span>{settings.phone}</span>
            </a>
          )}
          <div className="pt-2">
            <a
              href={settings.mapsUrl || VERIFIED_EXTERNAL_LINKS.googleMapsShare}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#141416] hover:bg-[#1B1B1F] border border-white/15 text-xs font-semibold uppercase tracking-widest text-white transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-[#D6282F]" />
              Open Google Maps
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/5 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#A1A1AA]">
          <p>© {new Date().getFullYear()} BURGERIZZ (بيرغرايز). All rights reserved.</p>
          <p>Prices shown in Jordanian Dinar (JOD) inclusive of sales tax.</p>
        </div>
      </div>
    </footer>
  );
};
