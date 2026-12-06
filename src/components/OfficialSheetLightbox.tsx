import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { MenuSheet } from '../types/burgerizz';

interface Props {
  sheets: MenuSheet[];
  activeIndex: number | null;
  onChangeIndex: (index: number | null) => void;
}

export const OfficialSheetLightbox: React.FC<Props> = ({
  sheets,
  activeIndex,
  onChangeIndex,
}) => {
  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChangeIndex(null);
      if (e.key === 'ArrowRight')
        onChangeIndex((activeIndex + 1) % sheets.length);
      if (e.key === 'ArrowLeft')
        onChangeIndex((activeIndex - 1 + sheets.length) % sheets.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, sheets.length, onChangeIndex]);

  if (activeIndex === null || !sheets[activeIndex]) return null;
  const active = sheets[activeIndex];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={active.title}
    >
      <div className="px-4 sm:px-8 py-4 border-b border-white/10 flex items-center justify-between bg-[#0B0B0C]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#D6282F] font-semibold">
            {active.category} • Sheet {activeIndex + 1} of {sheets.length}
          </p>
          <h2 className="font-display text-xl sm:text-2xl text-white tracking-wide">
            {active.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onChangeIndex(null)}
          aria-label="Close full menu sheet viewer"
          className="p-2.5 bg-[#141416] border border-white/15 text-white hover:bg-[#B51E24] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 relative flex items-center justify-center p-4 sm:p-8 overflow-auto">
        {sheets.length > 1 && (
          <button
            type="button"
            onClick={() =>
              onChangeIndex((activeIndex - 1 + sheets.length) % sheets.length)
            }
            aria-label="Previous menu sheet"
            className="fixed left-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-[#141416]/90 border border-white/20 text-white hover:bg-[#B51E24] transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <img
          src={active.imageUrl}
          alt={active.title}
          className="max-h-[84vh] w-auto max-w-full object-contain border border-white/10 shadow-2xl"
        />

        {sheets.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex + 1) % sheets.length)}
            aria-label="Next menu sheet"
            className="fixed right-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-[#141416]/90 border border-white/20 text-white hover:bg-[#B51E24] transition-colors"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>
    </div>
  );
};
