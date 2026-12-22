import React, { useState } from 'react';
import { BadgeCheck, Heart, MapPin } from 'lucide-react';
import { AnimalListing, Language, SellerProfile } from '../types';
import { TRANSLATIONS } from '../i18n';
import { formatFcfa, formatRelativeDate } from '../utils/format';

interface ListingCardProps {
  listing: AnimalListing;
  seller?: SellerProfile;
  lang: Language;
  isFavorite: boolean;
  onOpen: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

export const ListingCard: React.FC<ListingCardProps> = ({
  listing,
  seller,
  lang,
  isFavorite,
  onOpen,
  onToggleFavorite,
}) => {
  const t = TRANSLATIONS[lang];
  const [imgFailed, setImgFailed] = useState(false);
  const unitPrice =
    listing.saleMode === 'lot' && listing.quantity > 1
      ? Math.round(listing.priceFcfa / listing.quantity)
      : null;

  return (
    <article className="group bg-white rounded-2xl border border-[#DDE4DD] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Image frame (strict 4:3 aspect ratio across cards) */}
      <div className="relative aspect-[4/3] w-full bg-[#E7F3EC] overflow-hidden">
        <button
          type="button"
          onClick={() => onOpen(listing.id)}
          className="w-full h-full block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#146C43]"
          aria-label={listing.title}
        >
          {!imgFailed && listing.photos[0] ? (
            <img
              src={listing.photos[0]}
              alt={listing.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgFailed(true)}
              className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                listing.status === 'vendu' ? 'grayscale opacity-70' : ''
              }`}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#E7F3EC] to-[#D4E6DB]">
              <span className="font-display text-lg font-bold text-[#146C43]">
                {t.categoryLabels[listing.category]}
              </span>
              <span className="text-xs text-[#4A5D52] mt-1 line-clamp-2">{listing.title}</span>
            </div>
          )}
        </button>

        {/* Favorite button (>=44px touch target) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(listing.id);
          }}
          aria-label={isFavorite ? t.savedFavorite : t.saveFavorite}
          aria-pressed={isFavorite}
          className="absolute top-2.5 right-2.5 w-11 h-11 rounded-full bg-white/95 backdrop-blur-sm flex items-center justify-center text-[#14221A] shadow-sm hover:bg-white active:scale-95 transition cursor-pointer"
        >
          <Heart
            className={`w-5 h-5 ${
              isFavorite ? 'fill-[#B91C1C] text-[#B91C1C]' : 'text-[#4A5D52]'
            }`}
          />
        </button>

        {/* Single status overlay when sold or pending */}
        {listing.status === 'vendu' && (
          <div className="absolute bottom-3 left-3 bg-[#14221A]/85 text-white text-xs font-semibold px-3 py-1 rounded-md">
            {t.soldBadge}
          </div>
        )}
        {listing.status === 'en_attente' && (
          <div className="absolute bottom-3 left-3 bg-[#92400E]/90 text-white text-xs font-semibold px-3 py-1 rounded-md">
            {t.statusLabels.en_attente}
          </div>
        )}
      </div>

      {/* Card body: unboxed clean metadata with typographic separators */}
      <button
        type="button"
        onClick={() => onOpen(listing.id)}
        className="flex-1 p-4 text-left flex flex-col cursor-pointer"
      >
        <div className="text-xs text-[#4A5D52] flex items-center gap-1.5 flex-wrap">
          <span className="font-medium text-[#146C43]">{t.categoryLabels[listing.category]}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate max-w-[140px]">{listing.breed}</span>
          {listing.saleMode === 'lot' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#14221A]">{t.lotLabel(listing.quantity)}</span>
            </>
          )}
        </div>

        <h3 className="mt-1.5 font-display text-[17px] font-semibold leading-snug text-[#14221A] line-clamp-2">
          {listing.title}
        </h3>

        <div className="mt-auto pt-3 flex items-baseline justify-between gap-2 border-t border-[#F0F4F0]">
          <div>
            <div className="text-lg font-bold text-[#146C43] tabular-nums">
              {formatFcfa(listing.priceFcfa)}
            </div>
            {unitPrice !== null && (
              <div className="text-xs text-[#4A5D52] tabular-nums">
                {formatFcfa(unitPrice)} {t.perUnit}
              </div>
            )}
          </div>
          <div className="text-right text-xs text-[#4A5D52] shrink-0">
            <div className="inline-flex items-center gap-1 justify-end font-medium text-[#14221A]">
              <MapPin className="w-3.5 h-3.5 text-[#146C43] shrink-0" />
              <span>{listing.city}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-1 justify-end">
              {seller?.verified && (
                <BadgeCheck className="w-3.5 h-3.5 text-[#146C43] shrink-0" aria-label={t.verifiedSeller} />
              )}
              <span>{formatRelativeDate(listing.createdAt, lang)}</span>
            </div>
          </div>
        </div>
      </button>
    </article>
  );
};
