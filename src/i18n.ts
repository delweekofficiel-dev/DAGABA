import { AnimalCategory, Language, ListingStatus, ReportReason, SexOption } from './types';

interface Translations {
  appName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPublishCta: string;
  heroBrowseCta: string;
  navExplore: string;
  navFavorites: string;
  navPublish: string;
  navMessages: string;
  navDashboard: string;
  navAccount: string;
  searchPlaceholder: string;
  allCategories: string;
  allRegions: string;
  allCities: string;
  regionLabel: string;
  filters: string;
  clearFilters: string;
  resultsCount: (n: number) => string;
  noResultsTitle: string;
  noResultsDesc: string;
  sortRecent: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  filterSex: string;
  filterBreed: string;
  filterAge: string;
  filterMinPrice: string;
  filterMaxPrice: string;
  filterVaccinated: string;
  sexAll: string;
  sexLabels: Record<SexOption, string>;
  categoryLabels: Record<AnimalCategory, string>;
  categoryExamples: Record<AnimalCategory, string>;
  unitPriceLabel: string;
  lotLabel: (qty: number) => string;
  perUnit: string;
  soldBadge: string;
  statusLabels: Record<ListingStatus, string>;
  verifiedSeller: string;
  verificationPending: string;
  vaccinated: string;
  vetCertificate: string;
  callSeller: string;
  whatsappSeller: string;
  messageSeller: string;
  saveFavorite: string;
  savedFavorite: string;
  reportListing: string;
  phase1NoticeTitle: string;
  phase1NoticeBody: string;
  description: string;
  details: string;
  breed: string;
  age: string;
  sex: string;
  weight: string;
  quantity: string;
  location: string;
  seller: string;
  memberSince: string;
  views: string;
  back: string;
  shareListing: string;
  copiedLink: string;
  favoritesTitle: string;
  favoritesEmpty: string;
  messagesTitle: string;
  messagesEmpty: string;
  writeMessagePlaceholder: string;
  send: string;
  publishTitle: string;
  editListingTitle: string;
  publishSubtitle: string;
  saveChanges: string;
  publishSubmit: string;
  saleModeUnit: string;
  saleModeLot: string;
  photosLabel: string;
  addPhoto: string;
  useSamplePhoto: string;
  videoLabel: string;
  legalConfirm: string;
  dashboardTitle: string;
  activeListings: string;
  totalViews: string;
  receivedMessages: string;
  totalFavorites: string;
  myListings: string;
  markSold: string;
  markActive: string;
  edit: string;
  remove: string;
  requestVerification: string;
  moderationTitle: string;
  noReports: string;
  resolveReport: string;
  removeReported: string;
  roadmapLink: string;
  roadmapTitle: string;
  authTitle: string;
  authSubtitle: string;
  phoneLabel: string;
  sendCode: string;
  codeLabel: string;
  codeHint: string;
  verifyAndContinue: string;
  nameLabel: string;
  farmNameLabel: string;
  cityLabel: string;
  logout: string;
  demoAuthNote: string;
  installApp: string;
  offlineNotice: string;
  reportReasons: Record<ReportReason, string>;
  citesWarningTitle: string;
  citesWarningBody: string;
  safetyFooterNote: string;
  similarListings: string;
  watchVideo: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  fr: {
    appName: 'Dagaba',
    tagline: 'Le marché des animaux au Mali',
    heroTitle: 'Achetez et vendez vos animaux en toute simplicité',
    heroSubtitle:
      'Chèvres, moutons, bœufs, poulets, lapins et autres animaux partout au Mali. Contactez directement le vendeur par appel ou WhatsApp.',
    heroPublishCta: 'Publier une annonce',
    heroBrowseCta: 'Voir les annonces',
    navExplore: 'Annonces',
    navFavorites: 'Favoris',
    navPublish: 'Publier',
    navMessages: 'Messages',
    navDashboard: 'Tableau de bord',
    navAccount: 'Compte',
    searchPlaceholder: 'Rechercher : Ladoum, chèvre, poulet, Ségou…',
    allCategories: 'Tout',
    allRegions: 'Toutes les régions',
    allCities: 'Toutes les villes',
    regionLabel: 'Région',
    filters: 'Filtres',
    clearFilters: 'Réinitialiser',
    resultsCount: (n) => (n <= 1 ? `${n} annonce` : `${n} annonces`),
    noResultsTitle: 'Aucune annonce trouvée',
    noResultsDesc: 'Essayez un autre mot-clé, une autre ville ou réinitialisez vos filtres.',
    sortRecent: 'Plus récentes',
    sortPriceAsc: 'Prix croissant',
    sortPriceDesc: 'Prix décroissant',
    filterSex: 'Sexe',
    filterBreed: 'Race',
    filterAge: 'Âge',
    filterMinPrice: 'Prix min (FCFA)',
    filterMaxPrice: 'Prix max (FCFA)',
    filterVaccinated: 'Vacciné uniquement',
    sexAll: 'Tous',
    sexLabels: {
      male: 'Mâle',
      femelle: 'Femelle',
      mixte: 'Mixte / Lot',
    },
    categoryLabels: {
      chevre: 'Chèvres',
      mouton: 'Moutons',
      boeuf: 'Bœufs',
      poulet: 'Poulets',
      lapin: 'Lapins',
      autre: 'Autres animaux',
    },
    categoryExamples: {
      chevre: 'Sahel, Rousse, locale',
      mouton: 'Ladoum, Bali-Bali, Djallonké',
      boeuf: 'Zébu Peul, Maure, N’Dama',
      poulet: 'Chair, coquelets, pondeuses',
      lapin: 'Reproducteurs, lots élevage',
      autre: 'Pintades, canards, dindons, chevaux, ânes (espèces protégées interdites)',
    },
    unitPriceLabel: 'Prix unitaire',
    lotLabel: (qty) => `Lot de ${qty}`,
    perUnit: 'par tête',
    soldBadge: 'Vendu',
    statusLabels: {
      en_attente: 'En attente',
      active: 'Disponible',
      vendu: 'Vendu',
      retire: 'Retirée',
    },
    verifiedSeller: 'Vendeur vérifié',
    verificationPending: 'Vérification en attente',
    vaccinated: 'Vacciné',
    vetCertificate: 'Certificat vétérinaire',
    callSeller: 'Appeler',
    whatsappSeller: 'WhatsApp',
    messageSeller: 'Message',
    saveFavorite: 'Favori',
    savedFavorite: 'Enregistré',
    reportListing: 'Signaler cette annonce',
    phase1NoticeTitle: 'Phase 1 · Contact direct sans paiement en ligne',
    phase1NoticeBody:
      'Sur cette première version de Dagaba, les échanges et le paiement se font directement entre acheteur et vendeur. Vérifiez toujours l’animal avant de payer. Le paiement sécurisé Orange Money et Moov Money arrive en Phase 2.',
    description: 'Description',
    details: 'Caractéristiques',
    breed: 'Race',
    age: 'Âge',
    sex: 'Sexe',
    weight: 'Poids',
    quantity: 'Quantité',
    location: 'Localisation',
    seller: 'Vendeur',
    memberSince: 'Membre depuis',
    views: 'vues',
    back: 'Retour',
    shareListing: 'Partager',
    copiedLink: 'Lien copié',
    favoritesTitle: 'Mes favoris',
    favoritesEmpty: 'Vous n’avez encore enregistré aucune annonce. Touchez le cœur sur une fiche pour la retrouver facilement.',
    messagesTitle: 'Messages',
    messagesEmpty: 'Aucune conversation pour le moment. Ouvrez une annonce et touchez « Message » pour écrire au vendeur.',
    writeMessagePlaceholder: 'Écrivez votre message…',
    send: 'Envoyer',
    publishTitle: 'Publier une annonce',
    editListingTitle: 'Modifier l’annonce',
    publishSubtitle: 'Remplissez l’essentiel en moins d’une minute. Vos photos sont compressées automatiquement pour les connexions lentes.',
    saveChanges: 'Enregistrer',
    publishSubmit: 'Publier maintenant',
    saleModeUnit: 'À l’unité',
    saleModeLot: 'Par lot',
    photosLabel: 'Photos',
    addPhoto: 'Ajouter une photo',
    useSamplePhoto: 'Utiliser la photo type',
    videoLabel: 'Lien vidéo courte (optionnel)',
    legalConfirm:
      'Je confirme que cet animal est élevé légalement, qu’il ne s’agit pas d’une espèce protégée (CITES / lois du Mali) et qu’il ne subit aucune maltraitance.',
    dashboardTitle: 'Tableau de bord vendeur',
    activeListings: 'Annonces actives',
    totalViews: 'Vues totales',
    receivedMessages: 'Messages reçus',
    totalFavorites: 'Favoris reçus',
    myListings: 'Mes annonces',
    markSold: 'Marquer vendu',
    markActive: 'Remettre en vente',
    edit: 'Modifier',
    remove: 'Supprimer',
    requestVerification: 'Demander le badge « Vendeur vérifié »',
    moderationTitle: 'Signalements (modération)',
    noReports: 'Aucun signalement en attente.',
    resolveReport: 'Classer',
    removeReported: 'Retirer l’annonce',
    roadmapLink: 'Règles & phases',
    roadmapTitle: 'Plan de lancement & sécurité légale',
    authTitle: 'Connexion vendeur (+223)',
    authSubtitle: 'Entrez votre numéro de téléphone au Mali pour publier des annonces, suivre vos vues et recevoir des messages.',
    phoneLabel: 'Numéro de téléphone (+223)',
    sendCode: 'Recevoir le code SMS',
    codeLabel: 'Code de vérification (4 chiffres)',
    codeHint: 'Authentification sécurisée Supabase Auth',
    verifyAndContinue: 'Valider et continuer',
    nameLabel: 'Votre nom complet',
    farmNameLabel: 'Nom de la ferme ou boutique (optionnel)',
    cityLabel: 'Ville principale',
    logout: 'Se déconnecter',
    demoAuthNote: 'Phase 1 locale : votre compte et vos annonces sont enregistrés directement sur cet appareil (aucun SMS facturé).',
    installApp: 'Installer',
    offlineNotice: 'Hors ligne · Données enregistrées affichées',
    reportReasons: {
      espece_protegee: 'Espèce protégée ou interdite (CITES / Mali)',
      maltraitance: 'Maltraitance animale',
      fausse_annonce: 'Fausse annonce ou photos trompeuses',
      arnaque: 'Tentative d’arnaque',
      autre: 'Autre problème',
    },
    citesWarningTitle: 'Espèces protégées strictement interdites',
    citesWarningBody:
      'La vente d’espèces sauvages protégées ou menacées (liste CITES et lois du Mali) est interdite. Les reptiles et animaux exotiques nécessiteront un permis et une validation manuelle après la Phase 2.',
    safetyFooterNote: 'Dagaba · Chèvres, moutons, bœufs, poulets, lapins et autres animaux au Mali.',
    similarListings: 'Annonces similaires',
    watchVideo: 'Ouvrir la vidéo',
  },
  bm: {
    appName: 'Dagaba',
    tagline: 'Bagan feere yɔrɔ Mali la',
    heroTitle: 'I ka baganw san ani ka u feere nɔgɔya la',
    heroSubtitle:
      'Baw, sagaw, misiw, shɛw ani sɔgɔninjɛw Mali yɔrɔ bɛɛ la. Kuma feerela fɛ telefɔni walima WhatsApp kan.',
    heroPublishCta: 'Bagan kura bila',
    heroBrowseCta: 'Anɔnsiw lajɛ',
    navExplore: 'Anɔnsiw',
    navFavorites: 'Nafamanw',
    navPublish: 'Bila',
    navMessages: 'Batakiw',
    navDashboard: 'Kɔntɔrɔli',
    navAccount: 'Kɔnti',
    searchPlaceholder: 'Ɲini: saga, ba, shɛ, Ségou…',
    allCategories: 'Bɛɛ',
    allRegions: 'Maraw bɛɛ',
    allCities: 'Duguw bɛɛ',
    regionLabel: 'Mara',
    filters: 'Tɔmɔli',
    clearFilters: 'Se kɔ',
    resultsCount: (n) => `Anɔnsi ${n}`,
    noResultsTitle: 'Anɔnsi ma sɔrɔ',
    noResultsDesc: 'Daɲɛ wɛrɛ ɲini walima dugu wɛrɛ sugandi.',
    sortRecent: 'Kuraw fɔlɔ',
    sortPriceAsc: 'Sɔngɔ dɔgɔman',
    sortPriceDesc: 'Sɔngɔ bon',
    filterSex: 'Cɛ walima muso',
    filterBreed: 'Siya',
    filterAge: 'Si',
    filterMinPrice: 'Sɔngɔ dɔgɔman (FCFA)',
    filterMaxPrice: 'Sɔngɔ bon (FCFA)',
    filterVaccinated: 'Piki kɛra dɔrɔn',
    sexAll: 'Bɛɛ',
    sexLabels: {
      male: 'Cɛ',
      femelle: 'Muso',
      mixte: 'Ɲagaminen / Kulu',
    },
    categoryLabels: {
      chevre: 'Baw',
      mouton: 'Sagaw',
      boeuf: 'Misiw',
      poulet: 'Shɛw',
      lapin: 'Sɔgɔninjɛw',
      autre: 'Bagan wɛrɛw',
    },
    categoryExamples: {
      chevre: 'Sahel, Rousse, dugukolo',
      mouton: 'Ladoum, Bali-Bali, Djallonké',
      boeuf: 'Zébu, N’Dama',
      poulet: 'Balo, shɛninw, fan cili',
      lapin: 'Balo ani den bɔ',
      autre: 'Kamiw, tonkonow, sow, faliw (bagan dagalenw tɛ)',
    },
    unitPriceLabel: 'Kelen sɔngɔ',
    lotLabel: (qty) => `Kulu: ${qty}`,
    perUnit: 'kelen',
    soldBadge: 'A feerera',
    statusLabels: {
      en_attente: 'A bɛ kɔnɔ',
      active: 'A bɛ yen',
      vendu: 'A feerera',
      retire: 'A bɔra yen',
    },
    verifiedSeller: 'Feerela sɛgɛsɛgɛlen',
    verificationPending: 'Sɛgɛsɛgɛli bɛ kɛra',
    vaccinated: 'Piki kɛra',
    vetCertificate: 'Dɔgɔtɔrɔ sɛbɛn',
    callSeller: 'Wele',
    whatsappSeller: 'WhatsApp',
    messageSeller: 'Bataki',
    saveFavorite: 'Mara',
    savedFavorite: 'Maralen',
    reportListing: 'Kojugu fɔ',
    phase1NoticeTitle: 'Sen 1 · Kuma ɲɔgɔn fɛ, sarali tɛ ɛntɛrinɛti kan',
    phase1NoticeBody:
      'Dagaba sen 1 in na, sanni ni feere bɛ kɛ san-na ni feerela cɛ. Bagan lajɛ ka ɲɛ sani i ka wari sara. Orange Money ni Moov Money bɛ na sen 2 la.',
    description: 'Ɲɛfɔli',
    details: 'Kibaruw',
    breed: 'Siya',
    age: 'Si',
    sex: 'Cɛ/Muso',
    weight: 'Girinya',
    quantity: 'Hakɛ',
    location: 'Yɔrɔ',
    seller: 'Feerela',
    memberSince: 'A donna kabini',
    views: 'yecogo',
    back: 'Segin',
    shareListing: 'A tila',
    copiedLink: 'Liyɛn kopiyera',
    favoritesTitle: 'N ka maralenw',
    favoritesEmpty: 'I ma fosi mara fɔlɔ. Dusukun digi bagan kan ka a mara.',
    messagesTitle: 'Batakiw',
    messagesEmpty: 'Bataki tɛ yen fɔlɔ. Anɔnsi dɔ dayɛlɛ ka « Bataki » digi.',
    writeMessagePlaceholder: 'I ka bataki sɛbɛn…',
    send: 'Ci',
    publishTitle: 'Bagan kura bila',
    editListingTitle: 'Anɔnsi yɛlɛma',
    publishSubtitle: 'Kibaruw sɛbɛn miniti kelen kɔnɔ. Foto bɛ dɔgɔya ka se ka taama nɔgɔya la.',
    saveChanges: 'A mara',
    publishSubmit: 'A bila sisan',
    saleModeUnit: 'Kelen kelen',
    saleModeLot: 'Kulu la',
    photosLabel: 'Fotow',
    addPhoto: 'Foto fara a kan',
    useSamplePhoto: 'Foto misali ta',
    videoLabel: 'Wideyo liyɛn (n’a b’i fɛ)',
    legalConfirm:
      'N b’a dɔn ko bagan in ma bɔ kungo la, a tɛ bagan dagalen (CITES) ye, ani tɔɔrɔ tɛ a kan.',
    dashboardTitle: 'Feerela ka kɔntɔrɔli',
    activeListings: 'Anɔnsi bɛ yen',
    totalViews: 'Yecogo bɛɛ',
    receivedMessages: 'Bataki sɔrɔlenw',
    totalFavorites: 'Maralenw',
    myListings: 'N ka anɔnsiw',
    markSold: 'A feerera',
    markActive: 'A segin feere la',
    edit: 'Yɛlɛma',
    remove: 'A bɔ yen',
    requestVerification: 'Feerela sɛgɛsɛgɛli ɲini',
    moderationTitle: 'Kojugu fɔliw',
    noReports: 'Kojugu fɔli tɛ yen.',
    resolveReport: 'A datugu',
    removeReported: 'Anɔnsi bɔ yen',
    roadmapLink: 'Sariyaw ani senw',
    roadmapTitle: 'Sariyaw ni Dagaba senw',
    authTitle: 'Don ni telefɔni (+223) ye',
    authSubtitle: 'I ka Mali telefɔni nimɔrɔ sɛbɛn ka baganw bila ani ka batakiw sɔrɔ.',
    phoneLabel: 'Telefɔni nimɔrɔ (+223)',
    sendCode: 'Kɔdi sɔrɔ SMS la',
    codeLabel: 'Sɛgɛsɛgɛli kɔdi (4)',
    codeHint: 'Supabase Auth sɛgɛsɛgɛli lakanalen',
    verifyAndContinue: 'A sɛgɛsɛgɛ ka taa',
    nameLabel: 'I tɔgɔ',
    farmNameLabel: 'I ka fɛrɛmi tɔgɔ (n’a b’i fɛ)',
    cityLabel: 'I ka dugu',
    logout: 'Bɔ yen',
    demoAuthNote: 'Sen 1 in bɛ mara i ka telefɔni walima ɔridinatɛri kan (SMS sara tɛ).',
    installApp: 'A sigi',
    offlineNotice: 'Ɛntɛrinɛti tɛ yen · Kibaru maralenw',
    reportReasons: {
      espece_protegee: 'Bagan dagalen / sariya kɔfɛ (CITES)',
      maltraitance: 'Bagan tɔɔrɔli',
      fausse_annonce: 'Anɔnsi nkalonma',
      arnaque: 'Wari tɔɲɔli',
      autre: 'Kojugu wɛrɛ',
    },
    citesWarningTitle: 'Bagan dagalenw feere dagalen tɛ',
    citesWarningBody:
      'Kungosɔgɔ minnu sariya bɛ u tanga (CITES ani Mali sariyaw), olu feere dagalen tɛ Dagaba kan.',
    safetyFooterNote: 'Dagaba · Baw, sagaw, misiw, shɛw, sɔgɔninjɛw ani bagan wɛrɛw Mali la.',
    similarListings: 'Bagan ɲɔgɔnmaw',
    watchVideo: 'Wideyo lajɛ',
  },
};
