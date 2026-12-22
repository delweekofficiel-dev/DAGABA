import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Play,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AnimalListing,
  Language,
  ReportReason,
  SellerProfile,
} from '../types';
import { TRANSLATIONS } from '../i18n';
import {
  buildWhatsAppUrl,
  cleanMaliPhone,
  formatFcfa,
  formatMaliPhone,
  formatRelativeDate,
  isSafeHttpUrl,
} from '../utils/format';
import { ListingCard } from './ListingCard';

interface ListingDetailViewProps {
  listing: AnimalListing;
  seller?: SellerProfile;
  allListings: AnimalListing[];
  sellers: SellerProfile[];
  lang: Language;
  isFavorite: boolean;
  isOwner: boolean;
  favorites: string[];
  onBack: () => void;
  onToggleFavorite: (id: string) => void;
  onStartMessage: (listing: AnimalListing) => void;
  onSubmitReport: (listing: AnimalListing, reason: ReportReason, details: string) => Promise<boolean>;
  onOpenListing: (id: string) => void;
  onEditListing: (listing: AnimalListing) => void;
}

const REPORT_REASONS: ReportReason[] = [
  'espece_protegee',
  'maltraitance',
  'fausse_annonce',
  'arnaque',
  'autre',
];

export const ListingDetailView: React.FC<ListingDetailViewProps> = ({
  listing,
  seller,
  allListings,
  sellers,
  lang,
  isFavorite,
  isOwner,
  favorites,
  onBack,
  onToggleFavorite,
  onStartMessage,
  onSubmitReport,
  onOpenListing,
  onEditListing,
}) => {
  const t = TRANSLATIONS[lang];
  const [photoIdx, setPhotoIdx] = useState(0);
  const [failedPhotoIdxs, setFailedPhotoIdxs] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('espece_protegee');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const photos = listing.photos.length > 0 ? listing.photos : [];
  const safeVideoUrl = listing.videoUrl && isSafeHttpUrl(listing.videoUrl) ? listing.videoUrl : null;
  const unitPrice =
    listing.saleMode === 'lot' && listing.quantity > 1
      ? Math.round(listing.priceFcfa / listing.quantity)
      : null;

  const sellersById = useMemo(() => {
    const map = new Map<string, SellerProfile>();
    sellers.forEach((s) => map.set(s.id, s));
    return map;
  }, [sellers]);

  const similar = useMemo(
    () =>
      allListings
        .filter((l) => l.id !== listing.id && l.status === 'active' && l.category === listing.category)
        .slice(0, 3),
    [allListings, listing.id, listing.category]
  );

  const handleShare = async () => {
    const text = `${listing.title} — ${formatFcfa(listing.priceFcfa)} (${listing.city}) sur Dagaba`;
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.title, text });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${window.location.href}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // User cancelled share sheet
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reportSubmitting) return;
    setReportSubmitting(true);
    try {
      const ok = await onSubmitReport(listing, reportReason, reportDetails.trim());
      if (ok) {
        setReportSent(true);
        window.setTimeout(() => {
          setShowReport(false);
          setReportSent(false);
          setReportDetails('');
        }, 1500);
      }
    } finally {
      setReportSubmitting(false);
    }
  };

  const cleanedPhone = seller?.phone ? cleanMaliPhone(seller.phone) : '';
  const validSellerPhone = cleanedPhone.length === 8 ? cleanedPhone : null;
  const isSold = listing.status === 'vendu';
  const waUrl = validSellerPhone
    ? buildWhatsAppUrl(validSellerPhone, listing.title, listing.priceFcfa, lang)
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 pt-5 pb-10 space-y-8">
      {/* Top action bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-semibold text-[#14221A] hover:bg-white cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{t.back}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleShare()}
            className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#DDE4DD] text-sm font-medium text-[#14221A] hover:bg-[#F6F8F5] cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#146C43]" /> : <Share2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{copied ? t.copiedLink : t.shareListing}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(listing.id)}
            aria-pressed={isFavorite}
            className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#DDE4DD] text-sm font-medium text-[#14221A] hover:bg-[#F6F8F5] cursor-pointer"
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#B91C1C] text-[#B91C1C]' : ''}`} />
            <span className="hidden sm:inline">{isFavorite ? t.savedFavorite : t.saveFavorite}</span>
          </button>
        </div>
      </div>

      {/* Main split layout: Gallery left, Contiguous purchase/contact module right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Photos & Description */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#DDE4DD] rounded-2xl overflow-hidden">
            <div className="relative aspect-[4/3] bg-[#E7F3EC]">
              {photos[photoIdx] && !failedPhotoIdxs.includes(photoIdx) ? (
                <img
                  src={photos[photoIdx]}
                  alt={`${listing.title} — photo ${photoIdx + 1}`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedPhotoIdxs((prev) =>
                      prev.includes(photoIdx) ? prev : [...prev, photoIdx]
                    )
                  }
                  className={`w-full h-full object-cover ${isSold ? 'grayscale opacity-75' : ''}`}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#146C43] font-display text-2xl font-bold">
                  {t.categoryLabels[listing.category]}
                </div>
              )}

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setPhotoIdx((i) => (i - 1 + photos.length) % photos.length)}
                    aria-label="Photo précédente"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/95 shadow flex items-center justify-center text-[#14221A] cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)}
                    aria-label="Photo suivante"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/95 shadow flex items-center justify-center text-[#14221A] cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {listing.status === 'vendu' && (
                <div className="absolute top-4 left-4 bg-[#14221A]/85 text-white text-sm font-semibold px-4 py-1.5 rounded-lg">
                  {t.soldBadge}
                </div>
              )}
            </div>

            {photos.length > 1 && (
              <div className="p-3 flex gap-2 overflow-x-auto no-scrollbar border-t border-[#F0F4F0]">
                {photos.map((src, idx) => (
                  <button
                    key={`${src.slice(0, 24)}-${idx}`}
                    type="button"
                    onClick={() => setPhotoIdx(idx)}
                    className={`w-20 h-16 rounded-lg overflow-hidden shrink-0 border-2 cursor-pointer ${
                      idx === photoIdx ? 'border-[#146C43]' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={src} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {safeVideoUrl && (
            <a
              href={safeVideoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-[#DDE4DD] hover:border-[#146C43] transition"
            >
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-xl bg-[#E7F3EC] text-[#146C43] flex items-center justify-center shrink-0">
                  <Play className="w-5 h-5" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-[#14221A]">{t.watchVideo}</div>
                  <div className="text-xs text-[#4A5D52] truncate max-w-[260px] sm:max-w-md">
                    {safeVideoUrl}
                  </div>
                </div>
              </div>
            </a>
          )}

          {/* Description */}
          <div className="bg-white border border-[#DDE4DD] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#14221A]">{t.description}</h2>
            <p className="text-[15px] text-[#14221A]/90 leading-relaxed whitespace-pre-line">
              {listing.description}
            </p>

            {/* Unboxed Specifications Grid */}
            <div className="pt-5 border-t border-[#F0F4F0]">
              <h3 className="font-display text-base font-bold text-[#14221A] mb-3">{t.details}</h3>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6 text-sm">
                <div>
                  <dt className="text-[#4A5D52]">{t.breed}</dt>
                  <dd className="font-semibold text-[#14221A] mt-0.5">{listing.breed}</dd>
                </div>
                <div>
                  <dt className="text-[#4A5D52]">{t.age}</dt>
                  <dd className="font-semibold text-[#14221A] mt-0.5">{listing.age}</dd>
                </div>
                <div>
                  <dt className="text-[#4A5D52]">{t.sex}</dt>
                  <dd className="font-semibold text-[#14221A] mt-0.5">{t.sexLabels[listing.sex]}</dd>
                </div>
                {listing.weightKg ? (
                  <div>
                    <dt className="text-[#4A5D52]">{t.weight}</dt>
                    <dd className="font-semibold text-[#14221A] mt-0.5 tabular-nums">
                      {listing.weightKg} kg
                    </dd>
                  </div>
                ) : null}
                <div>
                  <dt className="text-[#4A5D52]">{t.quantity}</dt>
                  <dd className="font-semibold text-[#14221A] mt-0.5 tabular-nums">
                    {listing.quantity} {listing.saleMode === 'lot' ? `(${t.saleModeLot})` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4A5D52]">{t.location}</dt>
                  <dd className="font-semibold text-[#14221A] mt-0.5">
                    {listing.city}
                    {listing.region && listing.region !== listing.city ? ` (${listing.region})` : ''}
                    {listing.neighborhood ? `, ${listing.neighborhood}` : ''}
                  </dd>
                </div>
              </dl>

              {(listing.vaccinated || listing.vetCertificate) && (
                <div className="mt-5 pt-4 border-t border-[#F0F4F0] flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#146C43] font-medium">
                  {listing.vaccinated && (
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      {t.vaccinated}
                    </span>
                  )}
                  {listing.vetCertificate && (
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      {t.vetCertificate}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Sticky Contact & Seller Module */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
          <div className="bg-white border border-[#DDE4DD] rounded-2xl p-6 space-y-5">
            <div>
              <div className="text-xs text-[#4A5D52] flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold text-[#146C43]">{t.categoryLabels[listing.category]}</span>
                <span aria-hidden="true">·</span>
                <span>{formatRelativeDate(listing.createdAt, lang)}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{listing.views} {t.views}</span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold text-[#14221A] leading-tight">
                {listing.title}
              </h1>
              <div className="mt-3 flex items-baseline gap-3 flex-wrap">
                <span className="text-3xl font-bold text-[#146C43] tabular-nums">
                  {formatFcfa(listing.priceFcfa)}
                </span>
                {unitPrice !== null && (
                  <span className="text-sm font-medium text-[#4A5D52] tabular-nums">
                    {t.lotLabel(listing.quantity)} · {formatFcfa(unitPrice)} {t.perUnit}
                  </span>
                )}
              </div>
              <div className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#4A5D52]">
                <MapPin className="w-4 h-4 text-[#146C43] shrink-0" />
                <span>
                  {listing.city}
                  {listing.neighborhood ? ` — ${listing.neighborhood}` : ''}
                </span>
              </div>
            </div>

            {/* Big Thumb-Friendly Direct Contact Buttons (blocked when sold) */}
            {isOwner ? (
              <button
                type="button"
                onClick={() => onEditListing(listing)}
                className="w-full min-h-[52px] rounded-xl bg-[#146C43] text-white text-base font-semibold hover:bg-[#0F5333] cursor-pointer"
              >
                {t.editListingTitle}
              </button>
            ) : isSold ? (
              <div className="p-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm font-medium text-[#4A5D52]">
                {lang === 'bm'
                  ? 'Bagan in feerera kaban, a tɛ yen tugun.'
                  : 'Cet animal a déjà été vendu et n’est plus disponible à l’achat.'}
              </div>
            ) : (
              <div className="space-y-2.5">
                {validSellerPhone && (
                  <a
                    href={`tel:+223${validSellerPhone}`}
                    className="w-full min-h-[52px] px-5 rounded-xl bg-[#146C43] text-white text-base font-semibold flex items-center justify-center gap-2.5 hover:bg-[#0F5333] active:scale-[0.98] transition"
                  >
                    <Phone className="w-5 h-5" />
                    <span>{t.callSeller} · {formatMaliPhone(validSellerPhone)}</span>
                  </a>
                )}

                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[52px] px-5 rounded-xl bg-[#168A47] text-white text-base font-semibold flex items-center justify-center gap-2.5 hover:bg-[#12723B] active:scale-[0.98] transition"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>{t.whatsappSeller}</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => onStartMessage(listing)}
                  className="w-full min-h-[50px] px-5 rounded-xl border border-[#DDE4DD] bg-[#F6F8F5] text-[#14221A] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#E7F3EC] hover:text-[#146C43] transition cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>{t.messageSeller}</span>
                </button>

                {!validSellerPhone && (
                  <p className="text-xs text-[#4A5D52] leading-relaxed">
                    {lang === 'bm'
                      ? 'Feerela ma telefɔni nimɔrɔ bila fɔlɔ. Bataki ci a ma.'
                      : 'Le vendeur n’a pas affiché de numéro de téléphone. Contactez-le via la messagerie interne.'}
                  </p>
                )}
              </div>
            )}

            {/* Seller Info */}
            {seller && (
              <div className="pt-5 border-t border-[#F0F4F0] space-y-2">
                <div className="text-xs font-medium text-[#4A5D52]">{t.seller}</div>
                <div className="flex items-start gap-3">
                  {seller.avatarUrl ? (
                    <img
                      src={seller.avatarUrl}
                      alt={seller.farmName || seller.name}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-full object-cover border border-[#DDE4DD] shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-[#E7F3EC] text-[#146C43] font-display font-bold text-sm flex items-center justify-center shrink-0">
                      {(seller.farmName || seller.name).slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-display text-base font-bold text-[#14221A] flex items-center gap-1.5">
                      <span className="truncate">{seller.farmName || seller.name}</span>
                      {seller.verified && (
                        <BadgeCheck className="w-5 h-5 text-[#146C43] shrink-0" aria-label={t.verifiedSeller} />
                      )}
                    </div>
                    <div className="text-xs text-[#4A5D52] mt-0.5">
                      {seller.farmName ? `${seller.name} · ` : ''}
                      {seller.city}
                      {seller.verified ? ` · ${t.verifiedSeller}` : ''}
                    </div>
                    <div className="text-xs text-[#4A5D52] mt-0.5">
                      {t.memberSince}{' '}
                      {new Date(seller.memberSince).toLocaleDateString('fr-FR', {
                        month: 'long',
                        year: 'numeric',
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Phase 1 Direct Payment Notice */}
            <div className="pt-4 border-t border-[#F0F4F0] text-xs text-[#4A5D52] leading-relaxed">
              <div className="font-semibold text-[#14221A] mb-1">{t.phase1NoticeTitle}</div>
              <p>{t.phase1NoticeBody}</p>
            </div>

            {/* Report button */}
            {!isOwner && (
              <button
                type="button"
                onClick={() => setShowReport(true)}
                className="inline-flex items-center gap-2 min-h-[44px] text-xs font-medium text-[#92400E] hover:underline cursor-pointer"
              >
                <Flag className="w-4 h-4" />
                <span>{t.reportListing}</span>
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Similar Listings */}
      {similar.length > 0 && (
        <section className="pt-4 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#14221A]">{t.similarListings}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {similar.map((item) => (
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
        </section>
      )}

      {/* Report Modal */}
      {showReport && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#DDE4DD] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-lg font-bold text-[#14221A]">{t.reportListing}</h3>
              <button
                type="button"
                onClick={() => setShowReport(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#4A5D52] hover:bg-[#F6F8F5] cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reportSent ? (
              <div className="py-8 text-center">
                <div className="w-12 h-12 rounded-full bg-[#E7F3EC] text-[#146C43] flex items-center justify-center mx-auto mb-3">
                  <Check className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-[#14221A]">
                  {lang === 'bm'
                    ? 'I ni ce! An bɛna i ka fɔli lajɛ.'
                    : 'Merci, votre signalement a été transmis à la modération.'}
                </p>
              </div>
            ) : (
              <form onSubmit={(e) => void handleReportSubmit(e)} className="mt-4 space-y-4">
                <div className="space-y-2">
                  {REPORT_REASONS.map((r) => (
                    <label
                      key={r}
                      className="flex items-center gap-3 p-3 rounded-xl border border-[#DDE4DD] cursor-pointer hover:bg-[#F6F8F5]"
                    >
                      <input
                        type="radio"
                        name="reason"
                        checked={reportReason === r}
                        onChange={() => setReportReason(r)}
                        className="w-4 h-4 accent-[#146C43]"
                      />
                      <span className="text-sm text-[#14221A]">{t.reportReasons[r]}</span>
                    </label>
                  ))}
                </div>

                <textarea
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  rows={3}
                  placeholder={
                    lang === 'bm'
                      ? 'Ɲɛfɔli dɔɔnin (n’a b’i fɛ)…'
                      : 'Précisions utiles (optionnel)…'
                  }
                  className="w-full p-3 rounded-xl border border-[#DDE4DD] bg-[#F6F8F5] text-sm text-[#14221A] focus:outline-none focus:ring-2 focus:ring-[#146C43]"
                />

                <button
                  type="submit"
                  disabled={reportSubmitting}
                  className="w-full min-h-[48px] rounded-xl bg-[#92400E] text-white text-sm font-semibold hover:bg-[#78350F] disabled:opacity-50 cursor-pointer"
                >
                  {reportSubmitting
                    ? lang === 'bm'
                      ? 'A bɛ ci…'
                      : 'Envoi…'
                    : t.send}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
