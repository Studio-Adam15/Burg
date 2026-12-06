import React from 'react';
import { Clock, ExternalLink, MapPin, Navigation, Phone } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import {
  VERIFIED_BRANCHES,
  VERIFIED_EXTERNAL_LINKS,
} from '../data/verifiedBurgerizzData';

export const ContactPage: React.FC = () => {
  const { settings } = useRestaurant();
  const cleanPhone = settings.phone ? settings.phone.replace(/\s+/g, '') : '';
  const mapsUrl = settings.mapsUrl || VERIFIED_EXTERNAL_LINKS.googleMapsShare;

  return (
    <div className="bg-[#0B0B0C] text-white min-h-screen pt-24 pb-20">
      {/* Header */}
      <section className="border-b border-white/10 bg-[#141416] py-14 sm:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#D6282F]">
            Locations &amp; Direct Contact
          </p>
          <h1 className="font-display text-5xl sm:text-7xl leading-[0.95] text-white uppercase">
            VISIT BURGERIZZ
          </h1>
          <p className="text-sm sm:text-base text-[#A1A1AA] max-w-2xl">
            Verified contact details, flagship headquarters, Amman branches, and
            Google Maps navigation for BURGERIZZ (بيرغرايز).
          </p>
        </div>
      </section>

      {/* Contact Cards + Interactive Map */}
      <section className="py-16 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-5">
            {/* Phone Card */}
            <div className="bg-[#141416] border border-white/10 p-6 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D6282F]">
                Official Restaurant Phone
              </p>
              <p className="font-display text-3xl text-white tracking-wide">
                {settings.phone || '+962 6 590 0333'}
              </p>
              <p className="text-xs text-[#A1A1AA]">
                Direct line for customer inquiries, pickup timing, and branch
                information.
              </p>
              {settings.phone && (
                <a
                  href={`tel:${cleanPhone}`}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-widest transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  Call Us Now
                </a>
              )}
            </div>

            {/* Headquarters & Primary Branch */}
            <div className="bg-[#141416] border border-white/10 p-6 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D6282F]">
                Headquarters &amp; Primary Pin
              </p>
              <h2 className="font-display text-2xl text-white tracking-wide">
                {settings.branchName || 'Um Uthaina HQ & Amman Branches'}
              </h2>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                {settings.address ||
                  'Complex No. 24, Shatt Al-Arab Street, Um Uthaina, Amman, Jordan'}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-widest transition-colors"
                >
                  <MapPin className="w-4 h-4" />
                  Pin Location
                </a>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#0B0B0C] hover:bg-[#1B1B1F] border border-white/20 text-white text-xs font-bold uppercase tracking-widest transition-colors"
                >
                  <Navigation className="w-4 h-4 text-[#D6282F]" />
                  Get Directions
                </a>
              </div>
            </div>

            {/* Opening Hours & Official Channels */}
            <div className="bg-[#141416] border border-white/10 p-6 space-y-4">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#D6282F] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white">
                    Opening Hours
                  </h3>
                  <p className="text-sm text-[#A1A1AA] mt-1">
                    {settings.openingHours && settings.openingHours.trim()
                      ? settings.openingHours
                      : 'Opening hours have not been published here yet and can be updated anytime in Admin Settings. Please call +962 6 590 0333 for specific branch hours.'}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-wrap gap-3">
                <a
                  href={VERIFIED_EXTERNAL_LINKS.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B0B0C] border border-white/15 text-xs uppercase tracking-wider text-white hover:border-[#B51E24]"
                >
                  burgerizz.com <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={VERIFIED_EXTERNAL_LINKS.linktree}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B0B0C] border border-white/15 text-xs uppercase tracking-wider text-white hover:border-[#B51E24]"
                >
                  Official Linktree <ExternalLink className="w-3.5 h-3.5" />
                </a>
                {settings.instagramUrl && (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B0B0C] border border-white/15 text-xs uppercase tracking-wider text-white hover:border-[#B51E24]"
                  >
                    Instagram <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {settings.facebookUrl && (
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B0B0C] border border-white/15 text-xs uppercase tracking-wider text-white hover:border-[#B51E24]"
                  >
                    Facebook <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Google Maps */}
          <div className="lg:col-span-7 bg-[#141416] border border-white/10 min-h-[460px] flex flex-col">
            <iframe
              title="BURGERIZZ Location Map"
              src={VERIFIED_EXTERNAL_LINKS.googleMapsSearchEmbed}
              loading="lazy"
              className="w-full h-full min-h-[460px] border-0 grayscale contrast-125 opacity-95"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>

      {/* Verified Branches Grid */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D6282F]">
              Amman Directory
            </p>
            <h2 className="font-display text-3xl sm:text-5xl text-white uppercase mt-1">
              VERIFIED BURGERIZZ BRANCHES
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {VERIFIED_BRANCHES.map((branch) => (
              <div
                key={branch.id}
                className="bg-[#141416] border border-white/10 p-6 space-y-2"
              >
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#D6282F] font-semibold">
                  {branch.note || branch.area}
                </p>
                <h3 className="font-display text-2xl text-white tracking-wide">
                  {branch.name}
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">
                  {branch.address}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
