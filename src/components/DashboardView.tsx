import React, { useState } from 'react';
import {
  BadgeCheck,
  Ban,
  Camera,
  Check,
  Database,
  Eye,
  Flag,
  LogOut,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  AnimalListing,
  Conversation,
  Language,
  ListingReport,
  ListingStatus,
  MALI_CITIES,
  MigrationResult,
  SellerProfile,
} from '../types';
import { TRANSLATIONS } from '../i18n';
import {
  cleanMaliPhone,
  compressImageFile,
  formatFcfa,
  formatMaliPhone,
  formatRelativeDate,
} from '../utils/format';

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
  onChangeStatus?: (id: string, status: Exclude<ListingStatus, 'retire'>) => void;
  onDelete: (id: string) => void;
  onRequestVerification: () => void;
  onApproveSeller: (sellerId: string) => void;
  onToggleSuspendUser: (userId: string, suspended: boolean) => void;
  onResolveReport: (reportId: string) => void;
  onRemoveReportedListing: (report: ListingReport) => void;
  onUpdateProfile: (patch: {
    name: string;
    farmName: string;
    avatarUrl?: string;
    phone: string;
    city: string;
    neighborhood: string;
  }) => Promise<boolean>;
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
  onChangeStatus,
  onDelete,
  onRequestVerification,
  onApproveSeller,
  onToggleSuspendUser,
  onResolveReport,
  onRemoveReportedListing,
  onUpdateProfile,
  onLogout,
  onGoRoadmap,
}) => {
  const t = TRANSLATIONS[lang];
  const [migrating, setMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState<MigrationResult | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmAdminDeleteId, setConfirmAdminDeleteId] = useState<string | null>(null);
  const [adminTab, setAdminTab] = useState<'reports' | 'users' | 'listings'>('reports');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState(currentUser.name);
  const [profileFarmName, setProfileFarmName] = useState(currentUser.farmName ?? '');
  const [profileAvatarUrl, setProfileAvatarUrl] = useState(currentUser.avatarUrl ?? '');
  const [avatarChanged, setAvatarChanged] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profilePhone, setProfilePhone] = useState(currentUser.phone);
  const [profileCity, setProfileCity] = useState(currentUser.city);
  const [profileNeighborhood, setProfileNeighborhood] = useState(currentUser.neighborhood ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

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
  const visibleAdminListings = listings.filter((l) => l.status !== 'retire');

  const handleMigrate = async () => {
    setMigrating(true);
    try {
      const res = await onRunMigration();
      setMigrationResult(res);
    } finally {
      setMigrating(false);
    }
  };

  const openProfileEditor = () => {
    setProfileName(currentUser.name);
    setProfileFarmName(currentUser.farmName ?? '');
    setProfileAvatarUrl(currentUser.avatarUrl ?? '');
    setAvatarChanged(false);
    setProfilePhone(currentUser.phone);
    setProfileCity(currentUser.city);
    setProfileNeighborhood(currentUser.neighborhood ?? '');
    setProfileError(null);
    setEditingProfile(true);
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileError(null);
    setUploadingAvatar(true);
    try {
      const compressed = await compressImageFile(file, 420, 0.78);
      setProfileAvatarUrl(compressed);
      setAvatarChanged(true);
    } catch {
      setProfileError('Impossible de traiter cette photo. Utilisez un fichier JPG, PNG ou WebP.');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    if (!profileName.trim()) {
      setProfileError(lang === 'bm' ? 'I tɔgɔ sɛbɛn.' : 'Veuillez indiquer votre nom.');
      return;
    }
    const cleaned = profilePhone.trim() ? cleanMaliPhone(profilePhone) : '';
    if (profilePhone.trim() && cleaned.length !== 8) {
      setProfileError(
        lang === 'bm'
          ? 'Telefɔni nimɔrɔ 8 sɛbɛn (+223 kɔfɛ).'
          : 'Le numéro malien (+223) doit contenir 8 chiffres.'
      );
      return;
    }
    setSavingProfile(true);
    try {
      const ok = await onUpdateProfile({
        name: profileName.trim(),
        farmName: profileFarmName.trim(),
        ...(avatarChanged ? { avatarUrl: profileAvatarUrl } : {}),
        phone: cleaned,
        city: profileCity,
        neighborhood: profileNeighborhood.trim(),
      });
      if (ok) {
        setEditingProfile(false);
      } else {
        setProfileError(
          lang === 'bm'
            ? 'Kibaru ma se ka mara.'
            : 'Impossible de mettre à jour le profil.'
        );
      }
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 pt-6 pb-12 space-y-8">
      {/* Suspended Notice */}
      {currentUser.suspended && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-2xl p-4 flex items-center gap-3 text-sm font-medium text-[#991B1B]">
          <Ban className="w-5 h-5 shrink-0" />
          <span>
            {lang === 'bm'
              ? 'I ka kɔnti jɔra kɔntɔrɔli fɛ.'
              : 'Votre compte est actuellement suspendu par la modération. La publication d’annonces est désactivée.'}
          </span>
        </div>
      )}

      {/* Profile Header */}
      <div className="bg-white border border-[#DDE4DD] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          {currentUser.avatarUrl ? (
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.farmName || currentUser.name}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-[#DDE4DD] shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-[#E7F3EC] text-[#146C43] font-display font-bold text-xl flex items-center justify-center shrink-0">
              {(currentUser.farmName || currentUser.name).slice(0, 2).toUpperCase()}
            </div>
          )}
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
              <div className="mt-2">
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
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openProfileEditor}
            className="min-h-[46px] px-4 rounded-xl border border-[#DDE4DD] text-sm font-medium text-[#14221A] inline-flex items-center gap-2 hover:bg-[#F6F8F5] cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
            <span>{lang === 'bm' ? 'N ka kibaru yɛlɛma' : 'Modifier mon profil'}</span>
          </button>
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

      {/* Missing phone hint for sellers */}
      {canSell && !currentUser.phone && !editingProfile && (
        <div className="bg-[#FEF9EC] border border-[#F2DFB3] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#4A3B12]">
          <span>
            {lang === 'bm'
              ? 'I ka telefɔni nimɔrɔ (+223) fara a kan walasa san-naw ka i wele ani WhatsApp ci i ma.'
              : 'Ajoutez votre numéro malien (+223) dans votre profil pour que les acheteurs puissent vous appeler ou écrire sur WhatsApp.'}
          </span>
          <button
            type="button"
            onClick={openProfileEditor}
            className="min-h-[40px] px-4 rounded-xl bg-white border border-[#F2DFB3] text-xs font-semibold text-[#4A3B12] hover:bg-[#FFFDF6] shrink-0 cursor-pointer"
          >
            {lang === 'bm' ? 'Nimɔrɔ bila' : 'Ajouter mon numéro'}
          </button>
        </div>
      )}

      {/* Edit Profile Form */}
      {editingProfile && (
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="bg-white border border-[#DDE4DD] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#14221A]">
            {lang === 'bm' ? 'N ka kibaruw yɛlɛma' : 'Modifier mon profil'}
          </h2>
          {/* Avatar Photo Upload */}
          <div className="flex items-center gap-4 pb-2">
            {profileAvatarUrl ? (
              <img
                src={profileAvatarUrl}
                alt=""
                className="w-16 h-16 rounded-full object-cover border border-[#DDE4DD] shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#E7F3EC] text-[#146C43] font-display font-bold text-lg flex items-center justify-center shrink-0">
                {(profileFarmName || profileName || 'DG').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <label className="min-h-[40px] px-4 rounded-xl border border-[#DDE4DD] bg-[#F6F8F5] text-xs font-semibold text-[#14221A] inline-flex items-center gap-2 hover:bg-[#E7F3EC] cursor-pointer">
                <Camera className="w-4 h-4 text-[#146C43]" />
                <span>{uploadingAvatar ? 'Compression…' : 'Photo de profil'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleAvatarFile(e)}
                  className="hidden"
                />
              </label>
              {profileAvatarUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileAvatarUrl('');
                    setAvatarChanged(true);
                  }}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                >
                  Retirer
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#14221A]">{t.nameLabel} *</span>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                maxLength={120}
                required
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm"
              />
            </label>
            {canSell && (
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#14221A]">{t.farmNameLabel}</span>
                <input
                  type="text"
                  value={profileFarmName}
                  onChange={(e) => setProfileFarmName(e.target.value)}
                  maxLength={120}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm"
                />
              </label>
            )}
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#14221A]">{t.phoneLabel}</span>
              <input
                type="tel"
                inputMode="numeric"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                placeholder="76 00 00 00"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm tabular-nums"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#14221A]">{t.cityLabel}</span>
              <select
                value={profileCity}
                onChange={(e) => setProfileCity(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm"
              >
                {MALI_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold text-[#14221A]">Quartier / Marché (optionnel)</span>
              <input
                type="text"
                value={profileNeighborhood}
                onChange={(e) => setProfileNeighborhood(e.target.value)}
                maxLength={120}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F8F5] border border-[#DDE4DD] text-sm"
              />
            </label>
          </div>
          {profileError && <p className="text-xs font-medium text-[#991B1B]">{profileError}</p>}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="submit"
              disabled={savingProfile}
              className="min-h-[44px] px-5 rounded-xl bg-[#146C43] text-white text-sm font-semibold hover:bg-[#0F5333] disabled:opacity-50 cursor-pointer"
            >
              {savingProfile ? 'Enregistrement…' : t.saveChanges}
            </button>
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="min-h-[44px] px-4 rounded-xl border border-[#DDE4DD] text-sm font-medium text-[#4A5D52] hover:bg-[#F6F8F5] cursor-pointer"
            >
              Annuler
            </button>
          </div>
        </form>
      )}

      {/* Safe Non-Destructive LocalStorage -> Supabase Migration Panel (sellers/admins only) */}
      {isSupabaseMode && canSell && localMigrationCount > 0 && (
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
                    {onChangeStatus ? (
                      <select
                        value={item.status === 'retire' ? 'vendu' : item.status}
                        onChange={(e) =>
                          onChangeStatus(item.id, e.target.value as Exclude<ListingStatus, 'retire'>)
                        }
                        aria-label="Statut"
                        className="min-h-[40px] px-3 rounded-xl border border-[#DDE4DD] bg-[#F6F8F5] text-xs font-semibold text-[#14221A] cursor-pointer"
                      >
                        <option value="active">{t.statusLabels.active}</option>
                        <option value="en_attente">{t.statusLabels.en_attente}</option>
                        <option value="vendu">{t.statusLabels.vendu}</option>
                      </select>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onToggleSold(item.id)}
                        className="min-h-[40px] px-3.5 rounded-xl border border-[#DDE4DD] text-xs font-semibold text-[#14221A] hover:bg-[#E7F3EC] hover:text-[#146C43] cursor-pointer"
                      >
                        {item.status === 'vendu' ? t.markActive : t.markSold}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      aria-label={t.edit}
                      className="min-h-[40px] min-w-[40px] rounded-xl border border-[#DDE4DD] flex items-center justify-center text-[#14221A] hover:bg-[#F6F8F5] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(item.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[40px] px-3 rounded-xl bg-[#991B1B] text-white text-xs font-semibold hover:bg-[#7F1D1D] cursor-pointer"
                        >
                          {lang === 'bm' ? 'A bɔ tiɲɛ' : 'Confirmer'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] px-3 rounded-xl border border-[#DDE4DD] text-xs font-medium text-[#4A5D52] hover:bg-[#F6F8F5] cursor-pointer"
                        >
                          {lang === 'bm' ? 'A to' : 'Annuler'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={t.remove}
                        className="min-h-[40px] min-w-[40px] rounded-xl border border-[#DDE4DD] flex items-center justify-center text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Admin Moderation Section (restricted strictly to role === 'admin') */}
      {isAdmin && (
        <section className="space-y-5 pt-4 border-t border-[#DDE4DD]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#146C43]" />
              <h2 className="font-display text-xl font-bold text-[#14221A]">
                Administration
              </h2>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-[#F0F4F0] border border-[#DDE4DD] overflow-x-auto">
              <button
                type="button"
                onClick={() => setAdminTab('reports')}
                className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  adminTab === 'reports' ? 'bg-white text-[#146C43] shadow-sm' : 'text-[#4A5D52]'
                }`}
              >
                Signalements ({openReports.length})
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('users')}
                className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  adminTab === 'users' ? 'bg-white text-[#146C43] shadow-sm' : 'text-[#4A5D52]'
                }`}
              >
                Utilisateurs ({allSellers.length})
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('listings')}
                className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  adminTab === 'listings' ? 'bg-white text-[#146C43] shadow-sm' : 'text-[#4A5D52]'
                }`}
              >
                Annonces ({visibleAdminListings.length})
              </button>
            </div>
          </div>

          {adminTab === 'reports' && (
            <div className="space-y-4">
              {pendingSellers.length > 0 && (
                <div className="bg-white border border-[#DDE4DD] rounded-2xl divide-y divide-[#F0F4F0]">
                  <div className="px-4 py-3 text-xs font-semibold text-[#146C43]">
                    Demandes de vérification vendeur ({pendingSellers.length})
                  </div>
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

              {openReports.length === 0 ? (
                <div className="bg-white border border-[#DDE4DD] rounded-2xl p-6 text-sm text-[#4A5D52] flex items-center gap-2">
                  <Flag className="w-4 h-4 text-[#92400E]" />
                  <span>{t.noReports}</span>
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
            </div>
          )}

          {adminTab === 'users' && (
            <div className="bg-white border border-[#DDE4DD] rounded-2xl divide-y divide-[#F0F4F0]">
              {allSellers.length === 0 ? (
                <div className="p-6 text-sm text-[#4A5D52] flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>Aucun utilisateur chargé.</span>
                </div>
              ) : (
                allSellers.map((u) => (
                  <div
                    key={u.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-[#14221A]">
                          {u.farmName || u.name}
                        </span>
                        <span className="text-xs font-medium text-[#4A5D52]">
                          {ROLE_LABELS[lang][u.role]}
                        </span>
                        {u.verified && (
                          <BadgeCheck className="w-4 h-4 text-[#146C43]" />
                        )}
                        {u.suspended && (
                          <span className="text-xs font-semibold text-[#991B1B]">
                            Suspendu
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#4A5D52] mt-0.5 tabular-nums">
                        {u.name} · {u.city}
                        {u.phone ? ` · ${formatMaliPhone(u.phone)}` : ''}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!u.verified && u.role !== 'buyer' && (
                        <button
                          type="button"
                          onClick={() => onApproveSeller(u.id)}
                          className="min-h-[38px] px-3 rounded-xl border border-[#DDE4DD] text-xs font-semibold text-[#146C43] hover:bg-[#E7F3EC] cursor-pointer"
                        >
                          Vérifier
                        </button>
                      )}
                      {u.id !== currentUser.id && u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => onToggleSuspendUser(u.id, !u.suspended)}
                          className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                            u.suspended
                              ? 'bg-[#146C43] text-white hover:bg-[#0F5333]'
                              : 'border border-[#FECACA] text-[#991B1B] hover:bg-[#FEF2F2]'
                          }`}
                        >
                          {u.suspended ? 'Réactiver' : 'Suspendre'}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {adminTab === 'listings' && (
            <div className="bg-white border border-[#DDE4DD] rounded-2xl divide-y divide-[#F0F4F0]">
              {visibleAdminListings.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenListing(item.id)}
                      className="font-semibold text-sm text-[#14221A] hover:text-[#146C43] text-left truncate block max-w-full cursor-pointer"
                    >
                      {item.title}
                    </button>
                    <div className="text-xs text-[#4A5D52] mt-0.5 tabular-nums">
                      {t.categoryLabels[item.category]} · {item.city} · {formatFcfa(item.priceFcfa)} · {t.statusLabels[item.status]}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {confirmAdminDeleteId === item.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(item.id);
                            setConfirmAdminDeleteId(null);
                          }}
                          className="min-h-[38px] px-3 rounded-xl bg-[#991B1B] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirmer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmAdminDeleteId(null)}
                          className="min-h-[38px] px-3 rounded-xl border border-[#DDE4DD] text-xs font-medium text-[#4A5D52] cursor-pointer"
                        >
                          Annuler
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmAdminDeleteId(item.id)}
                        className="min-h-[38px] px-3 rounded-xl border border-[#FECACA] text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        Supprimer
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
