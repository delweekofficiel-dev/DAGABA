/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import {
  AnimalListing,
  AppView,
  Conversation,
  FilterState,
  Language,
  ListingReport,
  MigrationResult,
  ReportReason,
  SellerProfile,
} from './types';
import { TRANSLATIONS } from './i18n';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  adminApproveSeller,
  clearLegacyLocalStorage,
  createListingInSupabase,
  createOrOpenConversation,
  deleteListingInSupabase,
  fetchAdminProfiles,
  fetchAllProfiles,
  fetchConversations,
  fetchFavorites,
  fetchListings,
  fetchProfileById,
  fetchReports,
  incrementListingViews,
  inspectLocalMigrationData,
  markConversationRead,
  migrateLocalDataToSupabase,
  requestSellerVerification,
  resolveReportInSupabase,
  sendMessageInSupabase,
  signOutSupabase,
  submitReportInSupabase,
  subscribeToMessages,
  toggleFavoriteInSupabase,
  updateListingInSupabase,
  updateListingStatus,
} from './services/supabaseService';
import {
  loadLanguage,
  loadListings,
  loadSellers,
  saveLanguage,
} from './utils/storage';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { OfflineBanner } from './components/OfflineBanner';
import { ExploreView } from './components/ExploreView';
import { ListingDetailView } from './components/ListingDetailView';
import { FavoritesView } from './components/FavoritesView';
import { PublishListingView } from './components/PublishListingView';
import { AuthMode, AuthView } from './components/AuthView';
import { MessagesView } from './components/MessagesView';
import { DashboardView } from './components/DashboardView';
import { RoadmapView } from './components/RoadmapView';

const DEFAULT_FILTERS: FilterState = {
  query: '',
  category: 'all',
  city: 'all',
  sex: 'all',
  breed: '',
  age: '',
  minPrice: '',
  maxPrice: '',
  vaccinatedOnly: false,
  sort: 'recent',
};

export default function App() {
  const [lang, setLang] = useState<Language>(() => loadLanguage());
  const [listings, setListings] = useState<AnimalListing[]>(() =>
    isSupabaseConfigured ? [] : loadListings()
  );
  const [sellers, setSellers] = useState<SellerProfile[]>(() =>
    isSupabaseConfigured ? [] : loadSellers()
  );
  const [adminProfiles, setAdminProfiles] = useState<SellerProfile[]>([]);
  const [currentUser, setCurrentUser] = useState<SellerProfile | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(isSupabaseConfigured);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [view, setView] = useState<AppView>('explore');
  const [authInitialMode, setAuthInitialMode] = useState<AuthMode>('login');
  const [pendingViewAfterAuth, setPendingViewAfterAuth] = useState<AppView | null>(null);
  const [pendingMessageListing, setPendingMessageListing] = useState<AnimalListing | null>(null);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [editingListing, setEditingListing] = useState<AnimalListing | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [toast, setToast] = useState<string | null>(null);
  const [localMigrationCount, setLocalMigrationCount] = useState<number>(
    () => inspectLocalMigrationData().listings.length
  );

  const t = TRANSLATIONS[lang];

  useEffect(() => saveLanguage(lang), [lang]);
  useEffect(() => {
    document.documentElement.lang = lang === 'bm' ? 'bm' : 'fr';
  }, [lang]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  }, []);

  const refreshPublicData = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const remoteListings = await fetchListings();
    const sellerIds = Array.from(new Set(remoteListings.map((l) => l.sellerId)));
    const remoteProfiles = await fetchAllProfiles(sellerIds);
    setListings(remoteListings);
    setSellers(remoteProfiles);
  }, []);

  const refreshUserData = useCallback(async (userId: string) => {
    if (!isSupabaseConfigured) return;
    const profile = await fetchProfileById(userId);
    setCurrentUser(profile);
    const [userFavs, userConvs] = await Promise.all([
      fetchFavorites(userId),
      fetchConversations(),
    ]);
    setFavorites(userFavs);
    setConversations(userConvs);
    if (profile?.role === 'admin') {
      const [adminReports, allProfiles] = await Promise.all([
        fetchReports(),
        fetchAdminProfiles(),
      ]);
      setReports(adminReports);
      setAdminProfiles(allProfiles);
    } else {
      setReports([]);
      setAdminProfiles([]);
    }
  }, []);

  // Bootstrap Supabase session & data
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoadingData(false);
      return;
    }
    const client = supabase;

    let mounted = true;
    const init = async () => {
      try {
        setLoadError(null);
        await refreshPublicData();
        const { data } = await client.auth.getSession();
        if (mounted && data.session?.user) {
          await refreshUserData(data.session.user.id);
        }
      } catch (err) {
        if (mounted) {
          setLoadError(err instanceof Error ? err.message : 'Erreur de chargement Supabase.');
        }
      } finally {
        if (mounted) setLoadingData(false);
      }
    };

    void init();

    const { data: authListener } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setAuthInitialMode('update-password');
        setView('auth');
        return;
      }
      if (!session?.user) {
        setCurrentUser(null);
        setAdminProfiles([]);
        setFavorites([]);
        setConversations([]);
        setReports([]);
        return;
      }
      void refreshUserData(session.user.id).catch((err) => {
        showToast(err instanceof Error ? err.message : 'Erreur session');
      });
    });

    const unsubscribeMessages = subscribeToMessages(() => {
      void fetchConversations()
        .then(setConversations)
        .catch(() => {});
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
      unsubscribeMessages();
    };
  }, [refreshPublicData, refreshUserData, showToast]);

  const unreadCount = useMemo(() => {
    if (!currentUser) return 0;
    return conversations.filter((c) => {
      if (c.sellerId === currentUser.id && c.unreadBySeller) return true;
      if (c.buyerId === currentUser.id && c.unreadByBuyer) return true;
      return false;
    }).length;
  }, [conversations, currentUser]);

  const navigate = (next: AppView) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if ((next === 'publish' || next === 'dashboard' || next === 'messages' || next === 'favorites') && !currentUser) {
      setPendingViewAfterAuth(next);
      setView('auth');
      return;
    }
    if (next === 'publish') {
      if (currentUser && currentUser.role === 'buyer') {
        showToast('Compte Vendeur requis pour publier une annonce.');
        setView('dashboard');
        return;
      }
      setEditingListing(null);
    }
    setView(next);
  };

  const handleOpenListing = (id: string) => {
    setSelectedListingId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setView('detail');
    if (isSupabaseConfigured) {
      void incrementListingViews(id).then(() => {
        setListings((prev) => prev.map((l) => (l.id === id ? { ...l, views: l.views + 1 } : l)));
      });
    }
  };

  const handleToggleFavorite = async (id: string) => {
    if (!isSupabaseConfigured || !currentUser) {
      setPendingViewAfterAuth('favorites');
      setView('auth');
      showToast('Connectez-vous pour enregistrer vos favoris.');
      return;
    }
    const currentlyFav = favorites.includes(id);
    try {
      await toggleFavoriteInSupabase(currentUser.id, id, currentlyFav);
      setFavorites((prev) =>
        currentlyFav ? prev.filter((x) => x !== id) : [...prev, id]
      );
      showToast(currentlyFav ? 'Retiré des favoris' : 'Ajouté aux favoris');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erreur favoris');
    }
  };

  const handleStartMessage = async (listing: AnimalListing) => {
    if (!currentUser) {
      setPendingMessageListing(listing);
      setPendingViewAfterAuth('messages');
      setView('auth');
      return;
    }
    try {
      const initial =
        lang === 'bm'
          ? `Aw ni ce! "${listing.title}" bɛ yen fɔlɔ wa?`
          : `Bonjour, votre annonce « ${listing.title} » est-elle toujours disponible ?`;
      const convId = await createOrOpenConversation(listing, currentUser.id, initial);
      setConversations(await fetchConversations());
      setActiveConversationId(convId);
      setView('messages');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Impossible d’ouvrir la conversation');
    }
  };

  const handleAuthenticated = async (userId: string) => {
    try {
      await Promise.all([refreshPublicData(), refreshUserData(userId)]);
      if (pendingMessageListing) {
        const listing = pendingMessageListing;
        setPendingMessageListing(null);
        setPendingViewAfterAuth(null);
        const initial =
          lang === 'bm'
            ? `Aw ni ce! "${listing.title}" bɛ yen fɔlɔ wa?`
            : `Bonjour, votre annonce « ${listing.title} » est-elle toujours disponible ?`;
        const convId = await createOrOpenConversation(listing, userId, initial);
        setConversations(await fetchConversations());
        setActiveConversationId(convId);
        setView('messages');
        return;
      }
      const next = pendingViewAfterAuth ?? 'dashboard';
      setPendingViewAfterAuth(null);
      setView(next);
      showToast('Connexion réussie');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erreur de chargement du profil');
    }
  };

  const handleSaveListing = async (
    data: Omit<AnimalListing, 'id' | 'views' | 'createdAt' | 'updatedAt' | 'status' | 'sellerId'>,
    editingId?: string
  ) => {
    if (!currentUser || !isSupabaseConfigured) return;
    try {
      if (editingId) {
        const updated = await updateListingInSupabase(editingId, currentUser.id, data);
        setListings((prev) => prev.map((l) => (l.id === editingId ? updated : l)));
        setEditingListing(null);
        setSelectedListingId(editingId);
        setView('detail');
        showToast('Annonce mise à jour');
      } else {
        const created = await createListingInSupabase(currentUser.id, data);
        setListings((prev) => [created, ...prev]);
        setSelectedListingId(created.id);
        setView('detail');
        showToast('Annonce publiée dans Supabase');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    }
  };

  const handleSendMessage = async (conversationId: string, text: string) => {
    if (!currentUser) return;
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return;
    try {
      await sendMessageInSupabase(conversationId, currentUser.id, text, conv.buyerId === currentUser.id);
      setConversations(await fetchConversations());
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erreur envoi message');
    }
  };

  const handleSelectConversation = (id: string | null) => {
    setActiveConversationId(id);
    if (!id || !currentUser) return;
    const conv = conversations.find((c) => c.id === id);
    if (!conv) return;
    void markConversationRead(id, conv.buyerId === currentUser.id).then(() => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                unreadByBuyer: c.buyerId === currentUser.id ? false : c.unreadByBuyer,
                unreadBySeller: c.sellerId === currentUser.id ? false : c.unreadBySeller,
              }
            : c
        )
      );
    });
  };

  const handleSubmitReport = async (listing: AnimalListing, reason: ReportReason, details: string) => {
    if (!currentUser) {
      showToast('Connectez-vous pour signaler une annonce.');
      setView('auth');
      return;
    }
    try {
      await submitReportInSupabase(listing.id, currentUser.id, reason, details);
      if (currentUser.role === 'admin') {
        setReports(await fetchReports());
      }
      showToast('Signalement envoyé');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erreur signalement');
    }
  };

  const handleResolveReport = async (reportId: string) => {
    if (!currentUser || currentUser.role !== 'admin') return;
    try {
      await resolveReportInSupabase(reportId, currentUser.id);
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, resolved: true } : r)));
      showToast('Signalement classé');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erreur modération');
    }
  };

  const handleRemoveReportedListing = async (report: ListingReport) => {
    if (!currentUser || currentUser.role !== 'admin') return;
    try {
      await updateListingStatus(report.listingId, 'retire');
      await resolveReportInSupabase(report.id, currentUser.id);
      setListings((prev) => prev.filter((l) => l.id !== report.listingId));
      setReports((prev) => prev.map((r) => (r.id === report.id ? { ...r, resolved: true } : r)));
      showToast('Annonce retirée');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erreur modération');
    }
  };

  const handleApproveSeller = async (sellerId: string) => {
    if (!currentUser || currentUser.role !== 'admin') return;
    try {
      await adminApproveSeller(sellerId);
      setSellers((prev) =>
        prev.map((s) => (s.id === sellerId ? { ...s, verified: true, verificationPending: false } : s))
      );
      setAdminProfiles((prev) =>
        prev.map((s) => (s.id === sellerId ? { ...s, verified: true, verificationPending: false } : s))
      );
      showToast('Vendeur vérifié');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erreur validation');
    }
  };

  const handleToggleSold = async (id: string) => {
    const item = listings.find((l) => l.id === id);
    if (!item) return;
    const nextStatus = item.status === 'vendu' ? 'active' : 'vendu';
    try {
      await updateListingStatus(id, nextStatus);
      setListings((prev) => prev.map((l) => (l.id === id ? { ...l, status: nextStatus } : l)));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erreur mise à jour');
    }
  };

  const handleDeleteListing = async (id: string) => {
    try {
      await deleteListingInSupabase(id);
      setListings((prev) => prev.filter((l) => l.id !== id));
      showToast('Annonce supprimée');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erreur suppression');
    }
  };

  const handleRequestVerification = async () => {
    if (!currentUser) return;
    try {
      await requestSellerVerification(currentUser.id);
      setCurrentUser({ ...currentUser, verificationPending: true });
      showToast('Demande envoyée à l’administrateur');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erreur demande');
    }
  };

  const handleRunMigration = async (): Promise<MigrationResult> => {
    if (!currentUser) {
      return {
        listingsMigrated: 0,
        listingsSkipped: 0,
        photosUploaded: 0,
        favoritesMigrated: 0,
        errors: ['Connectez-vous d’abord à votre compte Supabase.'],
      };
    }
    const res = await migrateLocalDataToSupabase(currentUser);
    await Promise.all([refreshPublicData(), refreshUserData(currentUser.id)]);
    return res;
  };

  const handleClearLegacyLocal = () => {
    clearLegacyLocalStorage();
    setLocalMigrationCount(0);
    showToast('Anciennes données locales nettoyées');
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await signOutSupabase();
    }
    setCurrentUser(null);
    setAdminProfiles([]);
    setFavorites([]);
    setConversations([]);
    setReports([]);
    setActiveConversationId(null);
    setView('explore');
    showToast('Déconnecté');
  };

  const selectedListing = useMemo(
    () => listings.find((l) => l.id === selectedListingId) ?? null,
    [listings, selectedListingId]
  );

  const selectedSeller = useMemo(
    () => (selectedListing ? sellers.find((s) => s.id === selectedListing.sellerId) : undefined),
    [selectedListing, sellers]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F5] text-[#14221A]">
      <OfflineBanner lang={lang} />

      {!isSupabaseConfigured && (
        <div className="bg-[#FEF9EC] border-b border-[#F2DFB3] px-4 py-2 text-xs text-[#4A3B12] flex items-center justify-center gap-2 text-center">
          <AlertCircle className="w-4 h-4 text-[#92400E] shrink-0" />
          <span>
            Mode aperçu lecture seule : configurez <code>VITE_SUPABASE_URL</code> et{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> dans les Secrets pour activer Supabase Auth, PostgreSQL et Storage.
          </span>
        </div>
      )}

      <Header
        lang={lang}
        view={view}
        favoriteCount={favorites.length}
        unreadCount={unreadCount}
        onNavigate={navigate}
      />

      <main className="flex-1 pb-20 md:pb-8">
        {loadingData ? (
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-16 text-center text-sm text-[#4A5D52]">
            Chargement des annonces…
          </div>
        ) : loadError ? (
          <div className="max-w-xl mx-auto px-4 py-12 text-center space-y-4">
            <p className="text-sm font-medium text-[#991B1B]">{loadError}</p>
            <button
              type="button"
              onClick={() => void refreshPublicData()}
              className="min-h-[44px] px-5 rounded-xl bg-[#146C43] text-white text-sm font-semibold cursor-pointer"
            >
              Réessayer
            </button>
          </div>
        ) : (
          <>
            {view === 'explore' && (
              <ExploreView
                listings={listings}
                sellers={sellers}
                lang={lang}
                onChangeLang={setLang}
                filters={filters}
                onChangeFilters={setFilters}
                onResetFilters={() => setFilters(DEFAULT_FILTERS)}
                favorites={favorites}
                onToggleFavorite={(id) => void handleToggleFavorite(id)}
                onOpenListing={handleOpenListing}
                onGoPublish={() => navigate('publish')}
                onGoRoadmap={() => navigate('roadmap')}
              />
            )}

            {view === 'detail' && selectedListing && (
              <ListingDetailView
                listing={selectedListing}
                seller={selectedSeller}
                allListings={listings}
                sellers={sellers}
                lang={lang}
                isFavorite={favorites.includes(selectedListing.id)}
                isOwner={currentUser?.id === selectedListing.sellerId}
                favorites={favorites}
                onBack={() => setView('explore')}
                onToggleFavorite={(id) => void handleToggleFavorite(id)}
                onStartMessage={(l) => void handleStartMessage(l)}
                onSubmitReport={(l, reason, details) => void handleSubmitReport(l, reason, details)}
                onOpenListing={handleOpenListing}
                onEditListing={(l) => {
                  setEditingListing(l);
                  setView('publish');
                }}
              />
            )}

            {view === 'favorites' && (
              <FavoritesView
                lang={lang}
                listings={listings}
                sellers={sellers}
                favorites={favorites}
                onToggleFavorite={(id) => void handleToggleFavorite(id)}
                onOpenListing={handleOpenListing}
                onExplore={() => navigate('explore')}
              />
            )}

            {view === 'auth' && (
              <AuthView
                lang={lang}
                initialMode={authInitialMode}
                onAuthenticated={(uid) => {
                  setAuthInitialMode('login');
                  void handleAuthenticated(uid);
                }}
                onPasswordUpdated={() => {
                  setAuthInitialMode('login');
                  setView(currentUser ? 'dashboard' : 'explore');
                  showToast('Mot de passe mis à jour');
                }}
                onCancel={() => {
                  setAuthInitialMode('login');
                  setPendingViewAfterAuth(null);
                  setPendingMessageListing(null);
                  setView('explore');
                }}
              />
            )}

            {view === 'publish' && currentUser && (
              <PublishListingView
                lang={lang}
                currentUser={currentUser}
                editingListing={editingListing}
                onCancel={() => {
                  setEditingListing(null);
                  setView(selectedListing ? 'detail' : 'explore');
                }}
                onSave={(data, eid) => void handleSaveListing(data, eid)}
              />
            )}

            {view === 'messages' && currentUser && (
              <MessagesView
                lang={lang}
                currentUser={currentUser}
                conversations={conversations}
                activeConversationId={activeConversationId}
                onSelectConversation={handleSelectConversation}
                onSendMessage={(cid, txt) => void handleSendMessage(cid, txt)}
                onOpenListing={handleOpenListing}
              />
            )}

            {view === 'dashboard' && currentUser && (
              <DashboardView
                lang={lang}
                currentUser={currentUser}
                allSellers={currentUser.role === 'admin' ? adminProfiles : sellers}
                listings={listings}
                conversations={conversations}
                favorites={favorites}
                reports={reports}
                isSupabaseMode={isSupabaseConfigured}
                localMigrationCount={localMigrationCount}
                onRunMigration={handleRunMigration}
                onClearLegacyLocal={handleClearLegacyLocal}
                onPublish={() => {
                  setEditingListing(null);
                  setView('publish');
                }}
                onEdit={(l) => {
                  setEditingListing(l);
                  setView('publish');
                }}
                onOpenListing={handleOpenListing}
                onToggleSold={(id) => void handleToggleSold(id)}
                onDelete={(id) => void handleDeleteListing(id)}
                onRequestVerification={() => void handleRequestVerification()}
                onApproveSeller={(sid) => void handleApproveSeller(sid)}
                onResolveReport={(rid) => void handleResolveReport(rid)}
                onRemoveReportedListing={(rep) => void handleRemoveReportedListing(rep)}
                onLogout={() => void handleLogout()}
                onGoRoadmap={() => navigate('roadmap')}
              />
            )}

            {view === 'roadmap' && (
              <RoadmapView lang={lang} onBack={() => setView('explore')} />
            )}
          </>
        )}
      </main>

      <footer className="hidden md:block border-t border-[#DDE4DD] bg-white">
        <div className="max-w-7xl mx-auto px-8 py-6 flex items-center justify-between gap-4 text-xs text-[#4A5D52]">
          <span>{t.safetyFooterNote}</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('roadmap')}
              className="hover:text-[#146C43] cursor-pointer"
            >
              {t.roadmapLink}
            </button>
            <button
              type="button"
              onClick={() => setLang(lang === 'fr' ? 'bm' : 'fr')}
              className="hover:text-[#146C43] font-medium cursor-pointer"
            >
              {lang === 'fr' ? 'Bamanankan (BM)' : 'Français (FR)'}
            </button>
          </div>
        </div>
      </footer>

      <BottomNav
        lang={lang}
        view={view}
        unreadCount={unreadCount}
        favoriteCount={favorites.length}
        onNavigate={navigate}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-xl bg-[#14221A] text-white text-sm font-medium shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
