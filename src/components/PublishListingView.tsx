import React, { useState } from 'react';
import { ArrowLeft, Camera, Trash2 } from 'lucide-react';
import {
  AnimalCategory,
  AnimalListing,
  CATEGORY_IMAGES,
  inferRegionFromCity,
  Language,
  ListingStatus,
  MALI_CITIES,
  MALI_REGIONS,
  PHASE1_CATEGORIES,
  SaleMode,
  SellerProfile,
  SexOption,
} from '../types';
import { TRANSLATIONS } from '../i18n';
import { compressImageFile, formatFcfa } from '../utils/format';

interface PublishListingViewProps {
  lang: Language;
  currentUser: SellerProfile;
  editingListing?: AnimalListing | null;
  onCancel: () => void;
  onSave: (
    data: Omit<AnimalListing, 'id' | 'views' | 'createdAt' | 'updatedAt' | 'status' | 'sellerId'> & {
      status?: Exclude<ListingStatus, 'retire'>;
    },
    editingId?: string
  ) => Promise<boolean>;
}

export const PublishListingView: React.FC<PublishListingViewProps> = ({
  lang,
  currentUser,
  editingListing,
  onCancel,
  onSave,
}) => {
  const t = TRANSLATIONS[lang];

  const [category, setCategory] = useState<AnimalCategory>(editingListing?.category ?? 'mouton');
  const [title, setTitle] = useState(editingListing?.title ?? '');
  const [breed, setBreed] = useState(editingListing?.breed ?? '');
  const [age, setAge] = useState(editingListing?.age ?? '');
  const [sex, setSex] = useState<SexOption>(editingListing?.sex ?? 'male');
  const [weightKg, setWeightKg] = useState(editingListing?.weightKg ? String(editingListing.weightKg) : '');
  const [saleMode, setSaleMode] = useState<SaleMode>(editingListing?.saleMode ?? 'unite');
  const [quantity, setQuantity] = useState(String(editingListing?.quantity ?? 1));
  const [priceFcfa, setPriceFcfa] = useState(editingListing ? String(editingListing.priceFcfa) : '');
  const initialCity = editingListing?.city ?? currentUser.city ?? 'Bamako';
  const [city, setCity] = useState(initialCity);
  const [region, setRegion] = useState(editingListing?.region ?? inferRegionFromCity(initialCity));
  const [neighborhood, setNeighborhood] = useState(editingListing?.neighborhood ?? currentUser.neighborhood ?? '');
  const [listingStatus, setListingStatus] = useState<Exclude<ListingStatus, 'retire'>>(
    editingListing && editingListing.status !== 'retire' ? editingListing.status : 'active'
  );
  const [description, setDescription] = useState(editingListing?.description ?? '');
  const [photos, setPhotos] = useState<string[]>(editingListing?.photos ?? []);
  const [videoUrl, setVideoUrl] = useState(editingListing?.videoUrl ?? '');
  const [vaccinated, setVaccinated] = useState(editingListing?.vaccinated ?? false);
  const [vetCertificate, setVetCertificate] = useState(editingListing?.vetCertificate ?? false);
  const [legalAccepted, setLegalAccepted] = useState(Boolean(editingListing));
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const qtyNum = Math.max(1, parseInt(quantity, 10) || 1);
  const priceNum = Math.max(0, parseInt(priceFcfa, 10) || 0);
  const unitPreview = saleMode === 'lot' && qtyNum > 1 && priceNum > 0 ? Math.round(priceNum / qtyNum) : null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setError(null);
    setUploading(true);
    try {
      const remaining = Math.max(0, 4 - photos.length);
      const compressed = await Promise.all(
        files.slice(0, remaining).map((f) => compressImageFile(f, 880, 0.72))
      );
      setPhotos((prev) => [...prev, ...compressed].slice(0, 4));
    } catch {
      setError('Impossible de traiter cette image. Choisissez un fichier JPG ou PNG.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddSamplePhoto = () => {
    const sample = CATEGORY_IMAGES[category];
    if (!photos.includes(sample)) {
      setPhotos((prev) => [...prev, sample].slice(0, 4));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || uploading) return;
    setError(null);
    if (!title.trim() || !breed.trim() || !age.trim() || priceNum <= 0) {
      setError(
        lang === 'bm'
          ? 'Tɔgɔ, siya, si ani sɔngɔ sɛbɛn ka ɲɛ.'
          : 'Veuillez renseigner le titre, la race, l’âge et un prix valide en FCFA.'
      );
      return;
    }
    if (!legalAccepted) {
      setError(
        lang === 'bm'
          ? 'Sariya kɔnɔna yamaruya digi sani i ka bila.'
          : 'Veuillez confirmer la déclaration légale (espèces protégées et bien-être animal).'
      );
      return;
    }

    const cleanedVideoUrl = videoUrl.trim();
    if (cleanedVideoUrl && !/^https?:\/\//i.test(cleanedVideoUrl)) {
      setError('Le lien vidéo doit commencer par https:// ou http://.');
      return;
    }

    const finalPhotos = photos.length > 0 ? photos : [CATEGORY_IMAGES[category]];

    setSubmitting(true);
    try {
      const ok = await onSave(
        {
          category,
          title: title.trim(),
          breed: breed.trim(),
          age: age.trim(),
          sex,
          weightKg: weightKg ? Number(weightKg) : undefined,
          saleMode,
          quantity: qtyNum,
          priceFcfa: priceNum,
          region,
          city,
          neighborhood: neighborhood.trim() || undefined,
          description:
            description.trim() ||
            `${t.categoryLabels[category]} ${breed.trim()}, ${age.trim()}, disponible à ${city} (${region}).`,
          photos: finalPhotos,
          videoUrl: cleanedVideoUrl || undefined,
          vaccinated,
          vetCertificate,
          status: listingStatus,
        },
        editingListing?.id
      );
      if (!ok) {
        setError(
          lang === 'bm'
            ? 'Anɔnsi ma se ka mara. A lajɛ kokura.'
            : 'Impossible d’enregistrer l’annonce. Vérifiez votre connexion et réessayez.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 pt-5 pb-12">
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex items-center gap-2 min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-semibold text-[#14221A] hover:bg-white cursor-pointer"
      >
        <ArrowLeft className="w-5 h-5" />
        <span>{t.back}</span>
      </button>

      <div className="mt-3 bg-white border border-[#DDE4DD] rounded-2xl p-6 md:p-8">
        <h1 className="font-display text-2xl md:text-3xl font-bold text-[#14221A]">
          {editingListing ? t.editListingTitle : t.publishTitle}
        </h1>
        <p className="mt-2 text-sm text-[#4A5D52] leading-relaxed">{t.publishSubtitle}</p>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-6">
          {/* Category Picker */}
          <div className="space-y-2">
            <span className="text-sm font-semibold text-[#14221A]">Catégorie</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PHASE1_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[48px] px-3 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                    category === cat
                      ? 'bg-[#146C43] border-[#146C43] text-white'
                      : 'bg-[#F6F8F5] border-[#DDE4DD] text-[#14221A] hover:border-[#146C43]'
                  }`}
                >
                  {t.categoryLabels[cat]}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#4A5D52]">{t.categoryExamples[category]}</p>
          </div>

          {/* Title & Breed */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-sm font-semibold text-[#14221A]">Titre de l’annonce *</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                placeholder="Ex : Bélier Ladoum prêt pour Tabaski"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px] focus:outline-none focus:ring-2 focus:ring-[#146C43]"
                required
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#14221A]">{t.breed} *</span>
              <input
                type="text"
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder="Ladoum, Sahel, Cobb 500…"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px] focus:outline-none focus:ring-2 focus:ring-[#146C43]"
                required
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#14221A]">{t.age} *</span>
              <input
                type="text"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Ex : 18 mois, 45 jours"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px] focus:outline-none focus:ring-2 focus:ring-[#146C43]"
                required
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#14221A]">{t.sex}</span>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as SexOption)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px]"
              >
                <option value="male">{t.sexLabels.male}</option>
                <option value="femelle">{t.sexLabels.femelle}</option>
                <option value="mixte">{t.sexLabels.mixte}</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#14221A]">{t.weight} (kg, optionnel)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                inputMode="decimal"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="Ex : 45"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px] tabular-nums"
              />
            </label>
          </div>

          {/* Unit or Lot Pricing */}
          <div className="space-y-3 pt-4 border-t border-[#F0F4F0]">
            <div className="inline-flex p-1 rounded-xl bg-[#F0F4F0] border border-[#DDE4DD]">
              <button
                type="button"
                onClick={() => {
                  setSaleMode('unite');
                  setQuantity('1');
                }}
                className={`min-h-[40px] px-5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  saleMode === 'unite' ? 'bg-white text-[#146C43] shadow-sm' : 'text-[#4A5D52]'
                }`}
              >
                {t.saleModeUnit}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSaleMode('lot');
                  if (qtyNum < 2) setQuantity('10');
                }}
                className={`min-h-[40px] px-5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  saleMode === 'lot' ? 'bg-white text-[#146C43] shadow-sm' : 'text-[#4A5D52]'
                }`}
              >
                {t.saleModeLot}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-[#14221A]">
                  {saleMode === 'lot' ? `${t.quantity} disponible (lot) *` : `${t.quantity} disponible *`}
                </span>
                <input
                  type="number"
                  min={saleMode === 'lot' ? 2 : 1}
                  inputMode="numeric"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px] tabular-nums"
                  required
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-[#14221A]">
                  {saleMode === 'lot' ? 'Prix total du lot (FCFA) *' : 'Prix en FCFA *'}
                </span>
                <input
                  type="number"
                  min="100"
                  inputMode="numeric"
                  value={priceFcfa}
                  onChange={(e) => setPriceFcfa(e.target.value)}
                  placeholder="Ex : 125000"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px] font-semibold tabular-nums"
                  required
                />
                {unitPreview !== null && (
                  <span className="text-xs font-medium text-[#146C43] tabular-nums">
                    Soit {formatFcfa(unitPreview)} {t.perUnit}
                  </span>
                )}
              </label>
            </div>
          </div>

          {/* Location (Region + City + Neighborhood) & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#F0F4F0]">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#14221A]">{t.regionLabel} *</span>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px]"
              >
                {MALI_REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#14221A]">{t.cityLabel} *</span>
              <select
                value={city}
                onChange={(e) => {
                  const nextCity = e.target.value;
                  setCity(nextCity);
                  setRegion(inferRegionFromCity(nextCity));
                }}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px]"
              >
                {MALI_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#14221A]">Quartier / Marché (optionnel)</span>
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="Ex : Kalaban-Coro"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#14221A]">Statut de l’annonce</span>
              <select
                value={listingStatus}
                onChange={(e) => setListingStatus(e.target.value as Exclude<ListingStatus, 'retire'>)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px]"
              >
                <option value="active">{t.statusLabels.active}</option>
                <option value="en_attente">{t.statusLabels.en_attente}</option>
                {editingListing && <option value="vendu">{t.statusLabels.vendu}</option>}
              </select>
            </label>
          </div>

          {/* Photos (client-side compression) */}
          <div className="space-y-3 pt-4 border-t border-[#F0F4F0]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#14221A]">
                {t.photosLabel} (max 4, compressées automatiquement)
              </span>
              <button
                type="button"
                onClick={handleAddSamplePhoto}
                className="text-xs font-semibold text-[#146C43] hover:underline cursor-pointer"
              >
                + {t.useSamplePhoto}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {photos.map((src, idx) => (
                <div key={`${idx}-${src.slice(0, 16)}`} className="relative aspect-[4/3] rounded-xl overflow-hidden border border-[#DDE4DD] bg-[#F6F8F5]">
                  <img src={src} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Retirer la photo"
                    className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-white/95 text-[#B91C1C] flex items-center justify-center shadow cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {photos.length < 4 && (
                <label className="aspect-[4/3] rounded-xl border-2 border-dashed border-[#C7D3C7] bg-[#F6F8F5] flex flex-col items-center justify-center gap-1.5 text-center p-2 text-xs font-semibold text-[#146C43] hover:bg-[#E7F3EC] cursor-pointer transition">
                  <Camera className="w-6 h-6" />
                  <span>{uploading ? 'Compression…' : t.addPhoto}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => void handlePhotoUpload(e)}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            <label className="block space-y-1.5 pt-2">
              <span className="text-sm font-medium text-[#4A5D52]">{t.videoLabel}</span>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm"
              />
            </label>
          </div>

          {/* Description & Health */}
          <div className="space-y-4 pt-4 border-t border-[#F0F4F0]">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#14221A]">{t.description}</span>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1200}
                placeholder="État de santé, alimentation, disponibilité pour la visite…"
                className="w-full p-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-[15px] focus:outline-none focus:ring-2 focus:ring-[#146C43]"
              />
            </label>

            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={vaccinated}
                  onChange={(e) => setVaccinated(e.target.checked)}
                  className="w-5 h-5 accent-[#146C43]"
                />
                <span className="text-sm font-medium text-[#14221A]">{t.vaccinated}</span>
              </label>

              <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={vetCertificate}
                  onChange={(e) => setVetCertificate(e.target.checked)}
                  className="w-5 h-5 accent-[#146C43]"
                />
                <span className="text-sm font-medium text-[#14221A]">{t.vetCertificate}</span>
              </label>
            </div>
          </div>

          {/* Mandatory Legal Confirmation */}
          <label className="flex items-start gap-3 p-4 rounded-xl bg-[#FEF9EC] border border-[#F2DFB3] cursor-pointer">
            <input
              type="checkbox"
              checked={legalAccepted}
              onChange={(e) => setLegalAccepted(e.target.checked)}
              className="w-5 h-5 mt-0.5 accent-[#146C43] shrink-0"
            />
            <span className="text-xs sm:text-sm text-[#4A3B12] leading-relaxed">{t.legalConfirm}</span>
          </label>

          {error && (
            <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm font-medium text-[#991B1B]">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[50px] px-6 rounded-xl border border-[#DDE4DD] text-sm font-semibold text-[#14221A] hover:bg-[#F6F8F5] cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting || uploading}
              className="flex-1 min-h-[52px] px-6 rounded-xl bg-[#146C43] text-white text-base font-semibold hover:bg-[#0F5333] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
            >
              {submitting
                ? lang === 'bm'
                  ? 'A bɛ mara…'
                  : 'Enregistrement…'
                : editingListing
                ? t.saveChanges
                : t.publishSubmit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
