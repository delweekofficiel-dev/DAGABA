import React, { useMemo, useRef, useState } from 'react';
import { RotateCcw, Search, ShieldAlert, SlidersHorizontal, X } from 'lucide-react';
import {
  AnimalCategory,
  AnimalListing,
  FilterState,
  HERO_IMAGE,
  inferRegionFromCity,
  Language,
  MALI_CITIES,
  MALI_REGIONS,
  PHASE1_CATEGORIES,
  SellerProfile,
  SexOption,
  SortOption,
} from '../types';
import { TRANSLATIONS } from '../i18n';
import { ListingCard } from './ListingCard';
import { PWAInstallButton } from './PWAInstallButton';

interface ExploreViewProps {
  listings: AnimalListing[];
  sellers: SellerProfile[];
  lang: Language;
  onChangeLang: (lang: Language) => void;
  filters: FilterState;
  onChangeFilters: (next: FilterState) => void;
  onResetFilters: () => void;
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onOpenListing: (id: string) => void;
  onGoPublish: () => void;
  onGoRoadmap: () => void;
  hasMoreListings?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  listings,
  sellers,
  lang,
  onChangeLang,
  filters,
  onChangeFilters,
  onResetFilters,
  favorites,
  onToggleFavorite,
  onOpenListing,
  onGoPublish,
  onGoRoadmap,
  hasMoreListings = false,
  loadingMore = false,
  onLoadMore,
}) => {
  const t = TRANSLATIONS[lang];
  const [showFilters, setShowFilters] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const catalogRef = useRef<HTMLElement>(null);

  const sellersById = useMemo(() => {
    const map = new Map<string, SellerProfile>();
    sellers.forEach((s) => map.set(s.id, s));
    return map;
  }, [sellers]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.region !== 'all') count++;
    if (filters.city !== 'all') count++;
    if (filters.sex !== 'all') count++;
    if (filters.breed.trim()) count++;
    if (filters.age.trim()) count++;
    if (filters.minPrice.trim()) count++;
    if (filters.maxPrice.trim()) count++;
    if (filters.vaccinatedOnly) count++;
    return count;
  }, [filters]);

  const filteredListings = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const minP = filters.minPrice ? Number(filters.minPrice) : null;
    const maxP = filters.maxPrice ? Number(filters.maxPrice) : null;
    const breedQ = filters.breed.trim().toLowerCase();
    const ageQ = filters.age.trim().toLowerCase();

    const list = listings.filter((item) => {
      if (item.status === 'retire' || item.status === 'en_attente') return false;
      if (filters.category !== 'all' && item.category !== filters.category) return false;
      const itemRegion = item.region ?? inferRegionFromCity(item.city);
      if (filters.region !== 'all' && itemRegion !== filters.region) return false;
      if (filters.city !== 'all' && item.city !== filters.city) return false;
      if (filters.sex !== 'all' && item.sex !== filters.sex) return false;
      if (filters.vaccinatedOnly && !item.vaccinated) return false;
      if (minP !== null && Number.isFinite(minP) && item.priceFcfa < minP) return false;
      if (maxP !== null && Number.isFinite(maxP) && item.priceFcfa > maxP) return false;
      if (breedQ && !item.breed.toLowerCase().includes(breedQ)) return false;
      if (ageQ && !item.age.toLowerCase().includes(ageQ)) return false;
      if (q) {
        const haystack = `${item.title} ${item.breed} ${itemRegion} ${item.city} ${item.neighborhood ?? ''} ${item.description} ${t.categoryLabels[item.category]}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (filters.sort === 'price_asc') {
      sorted.sort((a, b) => a.priceFcfa - b.priceFcfa);
    } else if (filters.sort === 'price_desc') {
      sorted.sort((a, b) => b.priceFcfa - a.priceFcfa);
    } else {
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return sorted;
  }, [listings, filters, t]);

  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-8 md:space-y-12">
      {/* Compact Storefront Hero (split on desktop, crisp on mobile) */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 pt-5 md:pt-8">
        <div className="bg-white border border-[#DDE4DD] rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-6 md:p-10 flex flex-col justify-center">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <span className="text-xs font-medium text-[#146C43]">
                {t.tagline} · Phase 1
              </span>
              <div className="flex items-center gap-2">
                {/* FR / BM Language Switch (in hero toolbar, NOT header) */}
                <div
                  className="inline-flex items-center p-0.5 rounded-lg bg-[#F0F4F0] border border-[#DDE4DD]"
                  role="group"
                  aria-label="Langue"
                >
                  <button
                    type="button"
                    onClick={() => onChangeLang('fr')}
                    className={`min-h-[34px] px-3 rounded-md text-xs font-semibold transition cursor-pointer ${
                      lang === 'fr'
                        ? 'bg-white text-[#146C43] shadow-sm'
                        : 'text-[#4A5D52] hover:text-[#14221A]'
                    }`}
                  >
                    FR
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeLang('bm')}
                    className={`min-h-[34px] px-3 rounded-md text-xs font-semibold transition cursor-pointer ${
                      lang === 'bm'
                        ? 'bg-white text-[#146C43] shadow-sm'
                        : 'text-[#4A5D52] hover:text-[#14221A]'
                    }`}
                  >
                    BM
                  </button>
                </div>
                <PWAInstallButton lang={lang} />
              </div>
            </div>

            <h1
              className="font-display text-3xl sm:text-4xl lg:text-[44px] font-bold leading-[1.12] tracking-tight text-[#14221A]"
              style={{ textWrap: 'balance' }}
            >
              {t.heroTitle}
            </h1>
            <p className="mt-4 text-[15px] md:text-base text-[#4A5D52] leading-relaxed max-w-xl">
              {t.heroSubtitle}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onGoPublish}
                className="min-h-[48px] px-6 rounded-xl bg-[#146C43] text-white text-sm font-semibold hover:bg-[#0F5333] active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
              >
                {t.heroPublishCta}
              </button>
              <button
                type="button"
                onClick={scrollToCatalog}
                className="min-h-[48px] px-6 rounded-xl border border-[#DDE4DD] bg-white text-[#14221A] text-sm font-semibold hover:bg-[#F6F8F5] active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
              >
                {t.heroBrowseCta}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[210px] sm:min-h-[260px] lg:min-h-[360px] bg-[#E7F3EC]">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE}
                alt="Élevage de moutons et zébus au Mali"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#146C43] to-[#0F5333] text-white font-display text-3xl font-bold">
                Dagaba
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Search, Categories & Listings Catalog */}
      <section ref={catalogRef} className="max-w-7xl mx-auto px-4 md:px-8 space-y-5 scroll-mt-20">
        {/* Search & Filter Row */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-[#4A5D52] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={filters.query}
              onChange={(e) => onChangeFilters({ ...filters, query: e.target.value })}
              placeholder={t.searchPlaceholder}
              className="w-full min-h-[50px] pl-12 pr-4 rounded-xl bg-white border border-[#DDE4DD] text-[15px] text-[#14221A] placeholder:text-[#6B7E73] focus:outline-none focus:ring-2 focus:ring-[#146C43] focus:border-[#146C43]"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
            <select
              value={filters.region}
              onChange={(e) => onChangeFilters({ ...filters, region: e.target.value })}
              aria-label={t.regionLabel}
              className="min-h-[50px] flex-1 sm:flex-none px-4 rounded-xl bg-white border border-[#DDE4DD] text-sm font-medium text-[#14221A] focus:outline-none focus:ring-2 focus:ring-[#146C43]"
            >
              <option value="all">{t.allRegions}</option>
              {MALI_REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              value={filters.city}
              onChange={(e) => onChangeFilters({ ...filters, city: e.target.value })}
              aria-label={t.location}
              className="min-h-[50px] flex-1 sm:flex-none px-4 rounded-xl bg-white border border-[#DDE4DD] text-sm font-medium text-[#14221A] focus:outline-none focus:ring-2 focus:ring-[#146C43]"
            >
              <option value="all">{t.allCities}</option>
              {MALI_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              className={`min-h-[50px] px-4 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition cursor-pointer ${
                showFilters || activeFilterCount > 0
                  ? 'bg-[#E7F3EC] border-[#146C43] text-[#146C43]'
                  : 'bg-white border-[#DDE4DD] text-[#14221A] hover:bg-[#F6F8F5]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>{t.filters}</span>
              {activeFilterCount > 0 && (
                <span className="tabular-nums text-xs font-bold">({activeFilterCount})</span>
              )}
            </button>
          </div>
        </div>

        {/* Category Filter Tabs (interactive buttons) */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => onChangeFilters({ ...filters, category: 'all' })}
            className={`min-h-[44px] px-5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
              filters.category === 'all'
                ? 'bg-[#146C43] text-white'
                : 'bg-white border border-[#DDE4DD] text-[#14221A] hover:bg-[#E7F3EC]/60'
            }`}
          >
            {t.allCategories}
          </button>
          {PHASE1_CATEGORIES.map((cat: AnimalCategory) => (
            <button
              key={cat}
              type="button"
              onClick={() => onChangeFilters({ ...filters, category: cat })}
              className={`min-h-[44px] px-5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                filters.category === cat
                  ? 'bg-[#146C43] text-white'
                  : 'bg-white border border-[#DDE4DD] text-[#14221A] hover:bg-[#E7F3EC]/60'
              }`}
            >
              {t.categoryLabels[cat]}
            </button>
          ))}
        </div>

        {/* Expandable Advanced Filters */}
        {showFilters && (
          <div className="bg-white border border-[#DDE4DD] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-base font-bold text-[#14221A]">{t.filters}</h2>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#4A5D52] hover:bg-[#F6F8F5] cursor-pointer"
                aria-label="Fermer les filtres"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#4A5D52]">{t.filterSex}</span>
                <select
                  value={filters.sex}
                  onChange={(e) => onChangeFilters({ ...filters, sex: e.target.value as SexOption | 'all' })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm text-[#14221A]"
                >
                  <option value="all">{t.sexAll}</option>
                  <option value="male">{t.sexLabels.male}</option>
                  <option value="femelle">{t.sexLabels.femelle}</option>
                  <option value="mixte">{t.sexLabels.mixte}</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#4A5D52]">{t.filterBreed}</span>
                <input
                  type="text"
                  value={filters.breed}
                  onChange={(e) => onChangeFilters({ ...filters, breed: e.target.value })}
                  placeholder="Ladoum, Cobb, Zébu…"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm text-[#14221A]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#4A5D52]">{t.filterAge}</span>
                <input
                  type="text"
                  value={filters.age}
                  onChange={(e) => onChangeFilters({ ...filters, age: e.target.value })}
                  placeholder="18 mois, 45 jours…"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm text-[#14221A]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#4A5D52]">{t.filterMinPrice}</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={filters.minPrice}
                  onChange={(e) => onChangeFilters({ ...filters, minPrice: e.target.value })}
                  placeholder="0"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm text-[#14221A] tabular-nums"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#4A5D52]">{t.filterMaxPrice}</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={filters.maxPrice}
                  onChange={(e) => onChangeFilters({ ...filters, maxPrice: e.target.value })}
                  placeholder="500000"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm text-[#14221A] tabular-nums"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F0F4F0]">
              <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.vaccinatedOnly}
                  onChange={(e) => onChangeFilters({ ...filters, vaccinatedOnly: e.target.checked })}
                  className="w-5 h-5 rounded accent-[#146C43]"
                />
                <span className="text-sm font-medium text-[#14221A]">{t.filterVaccinated}</span>
              </label>

              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#4A5D52] hover:bg-[#F6F8F5] hover:text-[#14221A] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.clearFilters}</span>
              </button>
            </div>
          </div>
        )}

        {/* Results Meta & Sort */}
        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="text-sm font-medium text-[#4A5D52] tabular-nums">
            {t.resultsCount(filteredListings.length)}
            {filters.category !== 'all' ? ` · ${t.categoryLabels[filters.category]}` : ''}
            {filters.region !== 'all' ? ` · ${filters.region}` : ''}
            {filters.city !== 'all' ? ` · ${filters.city}` : ''}
          </div>
          <select
            value={filters.sort}
            onChange={(e) => onChangeFilters({ ...filters, sort: e.target.value as SortOption })}
            aria-label="Trier"
            className="min-h-[40px] px-3 rounded-lg bg-white border border-[#DDE4DD] text-sm text-[#14221A] focus:outline-none focus:ring-2 focus:ring-[#146C43]"
          >
            <option value="recent">{t.sortRecent}</option>
            <option value="price_asc">{t.sortPriceAsc}</option>
            <option value="price_desc">{t.sortPriceDesc}</option>
          </select>
        </div>

        {/* Listings Grid */}
        {filteredListings.length > 0 ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredListings.map((item) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  seller={sellersById.get(item.sellerId)}
                  lang={lang}
                  isFavorite={favorites.includes(item.id)}
                  onOpen={onOpenListing}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
            {hasMoreListings && onLoadMore && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={onLoadMore}
                  className="min-h-[48px] px-7 rounded-xl border border-[#DDE4DD] bg-white text-sm font-semibold text-[#146C43] hover:bg-[#E7F3EC] disabled:opacity-50 cursor-pointer"
                >
                  {loadingMore
                    ? lang === 'bm'
                      ? 'A bɛ na…'
                      : 'Chargement…'
                    : lang === 'bm'
                    ? 'Anɔnsi wɛrɛw lajɛ'
                    : 'Charger plus d’annonces'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white border border-[#DDE4DD] rounded-2xl p-10 text-center">
            <h3 className="font-display text-lg font-bold text-[#14221A]">{t.noResultsTitle}</h3>
            <p className="mt-2 text-sm text-[#4A5D52] max-w-md mx-auto">{t.noResultsDesc}</p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-5 min-h-[46px] px-6 rounded-xl bg-[#146C43] text-white text-sm font-semibold hover:bg-[#0F5333] cursor-pointer"
            >
              {t.clearFilters}
            </button>
          </div>
        )}
      </section>

      {/* Quiet Legal & CITES Safety Section */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 pb-4">
        <div className="bg-white border border-[#DDE4DD] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5 max-w-3xl">
            <ShieldAlert className="w-5 h-5 text-[#92400E] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-base font-bold text-[#14221A]">
                {t.citesWarningTitle}
              </h2>
              <p className="mt-1 text-sm text-[#4A5D52] leading-relaxed">
                {t.citesWarningBody}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoRoadmap}
            className="min-h-[44px] px-5 rounded-xl border border-[#DDE4DD] bg-[#F6F8F5] text-sm font-semibold text-[#14221A] hover:bg-[#E7F3EC] hover:text-[#146C43] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.roadmapLink}
          </button>
        </div>
      </section>
    </div>
  );
};
