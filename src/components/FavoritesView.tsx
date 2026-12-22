import React, { useMemo } from 'react';
import { Heart } from 'lucide-react';
import { AnimalListing, Language, SellerProfile } from '../types';
import { TRANSLATIONS } from '../i18n';
import { ListingCard } from './ListingCard';

interface FavoritesViewProps {
  lang: Language;
  listings: AnimalListing[];
  sellers: SellerProfile[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onOpenListing: (id: string) => void;
  onExplore: () => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  lang,
  listings,
  sellers,
  favorites,
  onToggleFavorite,
  onOpenListing,
  onExplore,
}) => {
  const t = TRANSLATIONS[lang];
  const sellersById = useMemo(() => {
    const map = new Map<string, SellerProfile>();
    sellers.forEach((s) => map.set(s.id, s));
    return map;
  }, [sellers]);

  const savedListings = listings.filter(
    (l) => favorites.includes(l.id) && l.status !== 'retire'
  );

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 pt-6 pb-12 space-y-6">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="font-display text-2xl font-bold text-[#14221A]">
          {t.favoritesTitle}
        </h1>
        <span className="text-sm text-[#4A5D52] tabular-nums">
          {t.resultsCount(savedListings.length)}
        </span>
      </div>

      {savedListings.length === 0 ? (
        <div className="bg-white border border-[#DDE4DD] rounded-2xl p-10 text-center space-y-4">
          <Heart className="w-8 h-8 text-[#146C43] mx-auto" />
          <p className="text-sm text-[#4A5D52] max-w-md mx-auto leading-relaxed">
            {t.favoritesEmpty}
          </p>
          <button
            type="button"
            onClick={onExplore}
            className="min-h-[46px] px-6 rounded-xl bg-[#146C43] text-white text-sm font-semibold hover:bg-[#0F5333] cursor-pointer"
          >
            {t.heroBrowseCta}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedListings.map((item) => (
            <ListingCard
              key={item.id}
              listing={item}
              seller={sellersById.get(item.sellerId)}
              lang={lang}
              isFavorite={true}
              onOpen={onOpenListing}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
};
