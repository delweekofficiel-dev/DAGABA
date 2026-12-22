import React, { useState } from 'react';
import {
  BadgeCheck,
  Check,
  Database,
  Eye,
  Flag,
  LogOut,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  AnimalListing,
  Conversation,
  Language,
  ListingReport,
  MigrationResult,
  SellerProfile,
} from '../types';
import { TRANSLATIONS } from '../i18n';
import { formatFcfa, formatMaliPhone, formatRelativeDate } from '../utils/format';

interface DashboardViewProps {
  lang: Language;
  currentUser: SellerProfile;
  allSellers: SellerProfile[];
  listings: AnimalListing[];
  conversations: Conversation[];
  favorites: string[];
  reports: ListingReport[];
  isSupabaseMode: boolean;
  localMigrationCount: number;
  onRunMigration: () => Promise<MigrationResult>;
  onClearLegacyLocal: () => void;
  onPublish: () => void;
  onEdit: (listing: AnimalListing) => void;
  onOpenListing: (id: string) => void;
  onToggleSold: (id: string) => void;
  onDelete: (id: string) => void;
  onRequestVerification: () => void;
  onApproveSeller: (sellerId: string) => void;
  onResolveReport: (reportId: string) => void;
  onRemoveReportedListing: (report: ListingReport) => void;
  onLogout: () => void;
  onGoRoadmap: () => void;
}

const ROLE_LABELS = {
  fr: {
    buyer: 'Acheteur',
    seller: 'Vendeur',
    admin: 'Administrateur',
  },
  bm: {
    buyer: 'San-na',
    seller: 'Feerela',
    admin: 'Kɔntɔrɔli tigi',
  },
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  currentUser,
  allSellers,
  listings,
  conversations,
  favorites,
  reports,
  isSupabaseMode,
  localMigrationCount,
  onRunMigration,
  onClearLegacyLocal,
  onPublish,
  onEdit,
  onOpenListing,
  onToggleSold,
  onDelete,
  onRequestVerification,
  onApproveSeller,
  onResolveReport,
  onRemoveReportedListing,
  onLogout,
  onGoRoadmap,
}) => {
  const t = TRANSLATIONS[lang];
  const [migrating, setMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState<MigrationResult | null>(null);

  const isAdmin = currentUser.role === 'admin';
  const canSell = currentUser.role === 'seller' || currentUser.role === 'admin';

  const myListings = listings.filter(
    (l) => l.sellerId === currentUser.id && l.status !== 'retire'
  );
  const activeCount = myListings.filter((l) => l.status === 'active').length;
  const totalViews = myListings.reduce((acc, l) => acc + l.views, 0);
  const receivedMsgCount = conversations.filter((c) => c.sellerId === currentUser.id).length;
  const myFavCount = favorites.length;
  const openReports = reports.filter((r) => !r.resolved);
  const pendingSellers = allSellers.filter((s) => s.verificationPending && !s.verified);

  const handleMigrate = async () => {
    setMigrating(true);
    try {
      const res = await onRunMigration();
      setMigrationResult(res);
    } finally {
      setMigrating(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 pt-6 pb-12 space-y-8">
      {/* Profile Header */}
      <div className="bg-white border border-[#DDE4DD] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-display text-2xl font-bold text-[#14221A]">
              {currentUser.farmName || currentUser.name}
            </h1>
            {currentUser.verified && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#146C43]">
                <BadgeCheck className="w-4 h-4" />
                {t.verifiedSeller}
              </span>
            )}
          </div>
          <div className="mt-1 text-sm text-[#4A5D52] tabular-nums">
            {currentUser.name} · {ROLE_LABELS[lang][currentUser.role]}
            {currentUser.phone ? ` · ${formatMaliPhone(currentUser.phone)}` : ''} · {currentUser.city}
          </div>
          {canSell && !currentUser.verified && (
            <div className="mt-3">
              {currentUser.verificationPending ? (
                <span className="text-xs font-medium text-[#92400E]">
                  {t.verificationPending}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onRequestVerification}
                  className="text-xs font-semibold text-[#146C43] hover:underline cursor-pointer"
                >
                  {t.requestVerification}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canSell && (
            <button
              type="button"
              onClick={onPublish}
              className="min-h-[46px] px-5 rounded-xl bg-[#146C43] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#0F5333] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.navPublish}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[46px] px-4 rounded-xl border border-[#DDE4DD] text-sm font-medium text-[#4A5D52] inline-flex items-center gap-2 hover:bg-[#F6F8F5] hover:text-[#14221A] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.logout}</span>
          </button>
        </div>
      </div>

      {/* Safe Non-Destructive LocalStorage -> Supabase Migration Panel */}
      {isSupabaseMode && localMigrationCount > 0 && (
        <section className="bg-white border border-[#DDE4DD] rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-[#146C43] shrink-0 mt-0.5" />
            <div className="flex-1">
              <h2 className="font-display text-base font-bold text-[#14221A]">
                Migration des données locales vers Supabase ({localMigrationCount} annonce(s) détectée(s))
              </h2>
              <p className="text-sm text-[#4A5D52] mt-1 leading-relaxed">
                Vos données locales sont conservées intactes tant que vous n’avez pas confirmé la migration réussie.
              </p>
            </div>
          </div>

          {migrationResult && (
            <div className="p-4 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm space-y-1">
              <div className="font-semibold text-[#14221A]">
                Résultat : {migrationResult.listingsMigrated} migrée(s), {migrationResult.listingsSkipped} déjà présente(s), {migrationResult.photosUploaded} photo(s) téléversée(s), {migrationResult.favoritesMigrated} favori(s).
              </div>
              {migrationResult.errors.length > 0 && (
                <ul className="list-disc pl-5 text-[#991B1B] text-xs space-y-0.5 pt-1">
                  {migrationResult.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={migrating}
              onClick={() => void handleMigrate()}
              className="min-h-[44px] px-5 rounded-xl bg-[#146C43] text-white text-sm font-semibold hover:bg-[#0F5333] disabled:opacity-50 cursor-pointer"
            >
              {migrating ? 'Migration en cours…' : 'Migrer vers Supabase'}
            </button>
            {migrationResult && migrationResult.errors.length === 0 && (
              <button
                type="button"
                onClick={onClearLegacyLocal}
                className="min-h-[44px] px-5 rounded-xl border border-[#DDE4DD] text-sm font-medium text-[#4A5D52] hover:bg-[#F6F8F5] cursor-pointer"
              >
                Nettoyer les anciennes données locales
              </button>
            )}
          </div>
        </section>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.activeListings, value: activeCount },
          { label: t.totalViews, value: totalViews },
          { label: t.receivedMessages, value: receivedMsgCount },
          { label: t.navFavorites, value: myFavCount },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white border border-[#DDE4DD] rounded-2xl p-5"
          >
            <div className="text-xs font-medium text-[#4A5D52]">{stat.label}</div>
            <div className="mt-2 font-display text-3xl font-bold text-[#14221A] tabular-nums">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Seller Listings */}
      {canSell && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-[#14221A]">
              {t.myListings} ({myListings.length})
            </h2>
            <button
              type="button"
              onClick={onGoRoadmap}
              className="text-sm font-medium text-[#146C43] hover:underline cursor-pointer"
            >
              {t.roadmapLink}
            </button>
          </div>

          {myListings.length === 0 ? (
            <div className="bg-white border border-[#DDE4DD] rounded-2xl p-10 text-center space-y-4">
              <p className="text-sm text-[#4A5D52]">
                {lang === 'bm'
                  ? 'I ma bagan bila fɔlɔ.'
                  : 'Vous n’avez pas encore publié d’annonce.'}
              </p>
              <button
                type="button"
                onClick={onPublish}
                className="min-h-[48px] px-6 rounded-xl bg-[#146C43] text-white text-sm font-semibold hover:bg-[#0F5333] cursor-pointer"
              >
                {t.heroPublishCta}
              </button>
            </div>
          ) : (
            <div className="bg-white border border-[#DDE4DD] rounded-2xl divide-y divide-[#F0F4F0]">
              {myListings.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center gap-4"
                >
                  <button
                    type="button"
                    onClick={() => onOpenListing(item.id)}
                    className="w-full sm:w-28 aspect-[4/3] rounded-xl overflow-hidden bg-[#E7F3EC] shrink-0 cursor-pointer"
                  >
                    {item.photos[0] && (
                      <img
                        src={item.photos[0]}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover ${
                          item.status === 'vendu' ? 'grayscale opacity-70' : ''
                        }`}
                      />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-[#4A5D52] flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-[#146C43]">
                        {t.categoryLabels[item.category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.city}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Eye className="w-3.5 h-3.5" />
                        {item.views}
                      </span>
                      {item.status === 'vendu' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#92400E]">{t.soldBadge}</span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenListing(item.id)}
                      className="mt-1 font-display text-base font-bold text-[#14221A] hover:text-[#146C43] text-left truncate block w-full cursor-pointer"
                    >
                      {item.title}
                    </button>
                    <div className="mt-0.5 text-sm font-bold text-[#146C43] tabular-nums">
                      {formatFcfa(item.priceFcfa)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleSold(item.id)}
                      className="min-h-[40px] px-3.5 rounded-xl border border-[#DDE4DD] text-xs font-semibold text-[#14221A] hover:bg-[#E7F3EC] hover:text-[#146C43] cursor-pointer"
                    >
                      {item.status === 'vendu' ? t.markActive : t.markSold}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      aria-label={t.edit}
                      className="min-h-[40px] min-w-[40px] rounded-xl border border-[#DDE4DD] flex items-center justify-center text-[#14221A] hover:bg-[#F6F8F5] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={t.remove}
                      className="min-h-[40px] min-w-[40px] rounded-xl border border-[#DDE4DD] flex items-center justify-center text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Admin Moderation Section (restricted strictly to role === 'admin') */}
      {isAdmin && (
        <div className="space-y-8">
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#146C43]" />
              <h2 className="font-display text-lg font-bold text-[#14221A]">
                Demandes de vérification vendeur ({pendingSellers.length})
              </h2>
            </div>

            {pendingSellers.length === 0 ? (
              <div className="bg-white border border-[#DDE4DD] rounded-2xl p-6 text-sm text-[#4A5D52]">
                Aucune demande en attente.
              </div>
            ) : (
              <div className="bg-white border border-[#DDE4DD] rounded-2xl divide-y divide-[#F0F4F0]">
                {pendingSellers.map((s) => (
                  <div key={s.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-sm text-[#14221A]">
                        {s.farmName || s.name}
                      </div>
                      <div className="text-xs text-[#4A5D52]">
                        {s.name} · {s.city}
                        {s.phone ? ` · ${formatMaliPhone(s.phone)}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onApproveSeller(s.id)}
                      className="min-h-[40px] px-4 rounded-xl bg-[#146C43] text-white text-xs font-semibold hover:bg-[#0F5333] cursor-pointer"
                    >
                      Valider le vendeur
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Flag className="w-5 h-5 text-[#92400E]" />
              <h2 className="font-display text-lg font-bold text-[#14221A]">
                {t.moderationTitle} ({openReports.length})
              </h2>
            </div>

            {openReports.length === 0 ? (
              <div className="bg-white border border-[#DDE4DD] rounded-2xl p-6 text-sm text-[#4A5D52]">
                {t.noReports}
              </div>
            ) : (
              <div className="bg-white border border-[#DDE4DD] rounded-2xl divide-y divide-[#F0F4F0]">
                {openReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#14221A]">{rep.listingTitle}</div>
                      <div className="text-xs text-[#92400E] font-medium mt-0.5">
                        {t.reportReasons[rep.reason]} · {formatRelativeDate(rep.createdAt, lang)}
                      </div>
                      {rep.details && (
                        <p className="text-xs text-[#4A5D52] mt-1">{rep.details}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onResolveReport(rep.id)}
                        className="min-h-[40px] px-3.5 rounded-xl border border-[#DDE4DD] text-xs font-semibold text-[#14221A] inline-flex items-center gap-1.5 hover:bg-[#F6F8F5] cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        {t.resolveReport}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveReportedListing(rep)}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#991B1B] text-white text-xs font-semibold hover:bg-[#7F1D1D] cursor-pointer"
                      >
                        {t.removeReported}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
